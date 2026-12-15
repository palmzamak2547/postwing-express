// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @notice A receipt signs facts checked by the game server. Anyone can pay
/// testnet gas to submit it. Possessing a receipt alone grants no ownership.
contract Postwing is ERC721, EIP712 {
    using Strings for uint256;

    error InvalidClaim();
    error InvalidSigner();
    error StaleAnchor();
    error AlreadyStamped();
    error TestnetOnly();

    struct Mint {
        bytes32 player;
        address recipient;
        bytes32 spec;
        uint8 form;
        uint64 blockNumber;
        bytes32 blockHash;
        bytes32 nonce;
    }

    struct Result {
        bytes32 player;
        bytes32 season;
        bytes32 matchId;
        uint32 score;
        bool won;
        uint64 time;
        bytes32 replay;
        bytes32[] uses;
        uint64 blockNumber;
        bytes32 blockHash;
        bytes32 nonce;
    }

    struct Usage {
        bytes32 player;
        bytes32 matchId;
        bytes32[] uses;
        uint64 blockNumber;
        bytes32 blockHash;
        bytes32 nonce;
    }

    struct Courier {
        bytes32 creator;
        bytes32 spec;
        address firstOwner;
        uint32 uses;
        uint8 form;
    }

    struct Standing {
        uint64 time;
        uint32 score;
        uint32 wins;
        uint32 losses;
        bytes32 lastMatch;
    }

    bytes32 private constant MINT_HASH = keccak256(
        "Mint(bytes32 player,address recipient,bytes32 spec,uint8 form,uint64 blockNumber,bytes32 blockHash,bytes32 nonce)"
    );
    bytes32 private constant RESULT_HASH = keccak256(
        "Result(bytes32 player,bytes32 season,bytes32 matchId,uint32 score,bool won,uint64 time,bytes32 replay,bytes32[] uses,uint64 blockNumber,bytes32 blockHash,bytes32 nonce)"
    );
    bytes32 private constant USAGE_HASH = keccak256(
        "Usage(bytes32 player,bytes32 matchId,bytes32[] uses,uint64 blockNumber,bytes32 blockHash,bytes32 nonce)"
    );

    address public immutable signer;
    mapping(bytes32 nonce => uint64 blockNumber) public stamped;
    mapping(bytes32 tokenId => Courier) public couriers;
    mapping(bytes32 creator => uint256 count) public creatorCredits;
    mapping(bytes32 matchId => mapping(bytes32 token => bool)) public credited;
    mapping(bytes32 season => mapping(bytes32 player => Standing)) public standings;
    mapping(bytes32 season => bytes32[]) public players;
    uint256 public supply;

    event Stamped(bytes32 indexed nonce, bytes32 indexed digest);
    event Postmarked(bytes32 indexed token, bytes32 indexed creator, address indexed firstOwner, bytes32 spec, uint8 form);
    event OutOnLoan(bytes32 indexed token, bytes32 indexed creator, bytes32 indexed matchId, bytes32 player);
    event Rated(bytes32 indexed season, bytes32 indexed player, bytes32 indexed matchId, bytes32 replay, uint32 score, bool won, uint64 time);

    constructor(address verifier) ERC721("POSTWING", "WING") EIP712("POSTWING", "1") {
        if (block.chainid != 25925) revert TestnetOnly();
        if (verifier == address(0)) revert InvalidSigner();
        signer = verifier;
    }

    function tokenFor(bytes32 player, bytes32 spec, uint8 form) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(player, spec, form));
    }

    function mint(Mint calldata m, bytes calldata signature) external {
        if (m.player == 0 || m.recipient == address(0) || m.recipient == address(this) ||
            m.spec == 0 || m.form > 1 || m.nonce != tokenFor(m.player, m.spec, m.form)) revert InvalidClaim();
        bytes32 structHash = keccak256(abi.encode(MINT_HASH, m));
        _stamp(m.nonce, m.blockNumber, m.blockHash, structHash, signature);
        couriers[m.nonce] = Courier(m.player, m.spec, m.recipient, 0, m.form);
        supply++;
        emit Postmarked(m.nonce, m.player, m.recipient, m.spec, m.form);
        _safeMint(m.recipient, uint256(m.nonce));
    }

    function record(Result calldata r, bytes calldata signature) external {
        if (r.player == 0 || r.matchId == 0 || r.season == 0 || r.replay == 0 || r.time == 0 ||
            r.uses.length > 16 || r.nonce != keccak256(abi.encodePacked("result", r.matchId))) revert InvalidClaim();
        bytes32 structHash = keccak256(abi.encode(
            RESULT_HASH, r.player, r.season, r.matchId, r.score, r.won, r.time, r.replay,
            keccak256(abi.encodePacked(r.uses)), r.blockNumber, r.blockHash, r.nonce
        ));
        _stamp(r.nonce, r.blockNumber, r.blockHash, structHash, signature);
        _credit(r.player, r.matchId, r.uses);
        Standing storage row = standings[r.season][r.player];
        if (row.time == 0) players[r.season].push(r.player);
        if (r.won) row.wins++;
        else row.losses++;
        // A delayed submission still contributes its win or loss. It cannot
        // replace a rating computed later by the authoritative server.
        if (r.time > row.time || (r.time == row.time && r.matchId > row.lastMatch)) {
            row.time = r.time;
            row.lastMatch = r.matchId;
            row.score = r.score;
        }
        emit Rated(r.season, r.player, r.matchId, r.replay, r.score, r.won, r.time);
    }

    function credit(Usage calldata u, bytes calldata signature) external {
        if (u.player == 0 || u.matchId == 0 || u.uses.length == 0 || u.uses.length > 16 ||
            u.nonce != keccak256(abi.encodePacked("usage", u.matchId))) revert InvalidClaim();
        bytes32 structHash = keccak256(abi.encode(
            USAGE_HASH, u.player, u.matchId, keccak256(abi.encodePacked(u.uses)), u.blockNumber, u.blockHash, u.nonce
        ));
        _stamp(u.nonce, u.blockNumber, u.blockHash, structHash, signature);
        _credit(u.player, u.matchId, u.uses);
    }

    function _credit(bytes32 player, bytes32 matchId, bytes32[] calldata tokens) private {
        for (uint256 i; i < tokens.length; ++i) {
            bytes32 token = tokens[i];
            Courier storage c = couriers[token];
            if (c.creator == 0 || c.creator == player || credited[matchId][token]) continue;
            credited[matchId][token] = true;
            c.uses++;
            creatorCredits[c.creator]++;
            emit OutOnLoan(token, c.creator, matchId, player);
        }
    }

    function _stamp(bytes32 nonce, uint64 anchor, bytes32 header, bytes32 structHash, bytes calldata sig) private {
        if (stamped[nonce] != 0) revert AlreadyStamped();
        if ((anchor == 0) != (header == 0) || anchor >= block.number) revert StaleAnchor();
        // The EVM exposes only the most recent 256 block hashes. The signer
        // attests older daily headers, independently readable through KUB RPC.
        if (anchor > 0 && block.number - anchor <= 256 && blockhash(anchor) != header) revert StaleAnchor();
        bytes32 digest = _hashTypedDataV4(structHash);
        if (ECDSA.recover(digest, sig) != signer) revert InvalidSigner();
        stamped[nonce] = uint64(block.number);
        emit Stamped(nonce, digest);
    }

    /// @notice For exact rank, sum 'ahead' at one block over pages of 256 and
    /// add one. Equal scores sort by opaque player commitment, ascending.
    function rankPage(bytes32 season, bytes32 player, uint256 offset)
        external view returns (uint256 ahead, uint256 next, uint256 total)
    {
        Standing storage me = standings[season][player];
        total = players[season].length;
        if (me.time == 0 || offset >= total) revert InvalidClaim();
        next = offset + 256 < total ? offset + 256 : total;
        for (uint256 i = offset; i < next; i++) {
            bytes32 other = players[season][i];
            uint32 score = standings[season][other].score;
            if (score > me.score || (score == me.score && other < player)) ahead++;
        }
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Courier storage c = couriers[bytes32(tokenId)];
        string memory flight = c.form == 1 ? "Evolved" : "First flight";
        string memory stamp = (tokenId & 0xffffffff).toHexString(4);
        bytes memory svg = abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 560">',
            '<rect width="480" height="560" rx="48" fill="#123551"/>',
            '<rect x="24" y="24" width="432" height="512" rx="32" fill="#fff5da"/>',
            '<rect x="37" y="37" width="406" height="486" rx="24" fill="none" stroke="#d97d58" stroke-width="8" stroke-dasharray="8 11"/>',
            '<g text-anchor="middle" font-family="sans-serif" font-weight="bold" fill="#123551">',
            '<text x="240" y="104" font-size="39" letter-spacing="5">POSTWING</text>',
            '<circle cx="240" cy="260" r="128" fill="', c.form == 1 ? '#e67043' : '#188b95', '"/>',
            '<path d="M75 185h112v90Q101 269 75 185M405 185H293v90Q379 269 405 185" fill="#fff5da" stroke="#123551" stroke-width="10"/>',
            '<rect x="141" y="195" width="198" height="127" rx="18" fill="#ffcd64" stroke="#123551" stroke-width="10"/>',
            '<path d="M149 206l91 65 91-65" stroke="#123551" stroke-width="11" fill="#fff5da"/>',
            '<circle cx="240" cy="264" r="21" fill="#d95147" stroke="#123551" stroke-width="7"/>',
            '<text x="240" y="430" font-size="25">', flight, ' / ', uint256(c.uses).toString(), ' relays</text>',
            '<text x="240" y="474" font-size="23" letter-spacing="3">', stamp, '</text></g></svg>'
        );
        bytes memory meta = abi.encodePacked(
            '{"name":"POSTWING ', stamp, '","description":"KUB Testnet courier certificate",',
            '"image":"data:image/svg+xml;base64,', Base64.encode(svg), '",',
            '"creator":"', Strings.toHexString(c.firstOwner), '","spec":"', uint256(c.spec).toHexString(32), '",',
            '"attributes":[{"trait_type":"Form","value":"', flight, '"},',
            '{"trait_type":"Relays","value":', uint256(c.uses).toString(), '}]}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(meta));
    }
}
