// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// A collectible stamp for each server-attested courier merge on KUB Mainnet.
/// Transfers change ownership of the stamp only. The game history is permanent.
contract FamilyBook is ERC721 {
    address public constant SIGNER = 0x20234853898b0d33489d2F1b9a8B40985D4E897c;
    bytes32 private constant GENESIS = 0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071;
    bytes32 private constant TYPEHASH = keccak256(
        "Family(bytes32 left,bytes32 right,bytes32 child,bytes32 recipe,uint8 variant,uint8 share,bytes32 discoverer,address recipient)"
    );

    struct Lineage {
        bytes32 left;
        bytes32 right;
        bytes32 recipe;
        uint8 variant;
        uint8 share;
        address recipient;
        bytes32 discoverer;
    }
    mapping(bytes32 child => Lineage) private _entries;
    mapping(bytes32 recipe => mapping(uint8 variant => bytes32 discoverer)) public first;

    event Registered(bytes32 indexed child, bytes32 indexed recipe, uint8 indexed variant,
        bytes32 left, bytes32 right, uint8 share, bytes32 discoverer, bytes32 firstDiscoverer, address recipient);

    constructor() ERC721("POSTWING Family Stamps", "PWFS") {
        require(block.chainid == 96);
    }

    /// Return both addresses in one snapshot. Both are zero for an unissued stamp.
    function entries(bytes32 child) external view returns (Lineage memory lineage, address owner) {
        return (_entries[child], _ownerOf(uint256(child)));
    }

    function register(bytes32 left, bytes32 right, bytes32 child, bytes32 recipe,
        uint8 variant, uint8 share, bytes32 discoverer, address recipient, bytes calldata signature) external {
        require(block.chainid == 96 && recipient != address(0) && msg.sender == recipient);
        require(left != 0 && right != 0 && child != 0 && recipe != 0 && discoverer != 0);
        require(left != right && child != left && child != right && _entries[child].discoverer == 0);
        require(variant >= 1 && variant <= 5 && share >= 30 && share <= 70);

        bytes32 domain = keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract,bytes32 salt)"),
            keccak256("POSTWING FamilyBook"), keccak256("2"), block.chainid, address(this), GENESIS
        ));
        bytes32 message = keccak256(abi.encode(TYPEHASH, left, right, child, recipe, variant, share, discoverer, recipient));
        require(ECDSA.recover(keccak256(abi.encodePacked(hex"1901", domain, message)), signature) == SIGNER);

        bytes32 founder = first[recipe][variant];
        if (founder == 0) first[recipe][variant] = discoverer;
        else require(founder == discoverer);
        _entries[child] = Lineage(left, right, recipe, variant, share, recipient, discoverer);

        // Only the signed recipient can mint to itself. This works for smart
        // accounts without a receiver hook. Safe transfers retain ERC721's hook.
        _mint(recipient, uint256(child));
        emit Registered(child, recipe, variant, left, right, share, discoverer, discoverer, recipient);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Lineage memory entry = _entries[bytes32(tokenId)];
        string memory serial = _short(bytes32(tokenId));
        string memory variant = Strings.toString(entry.variant);
        string memory left = Strings.toString(entry.share);
        string memory right = Strings.toString(100 - entry.share);
        string memory image = _stamp(entry, serial, variant, left, right);
        return string.concat("data:application/json;base64,", Base64.encode(abi.encodePacked(
            '{"name":"POSTWING #', serial, '","description":"A family stamp for a merged POSTWING courier on KUB. ',
            'Transferring the stamp leaves the in-game courier and discovery credit unchanged.",',
            '"image":"data:image/svg+xml;base64,', Base64.encode(bytes(image)), '","attributes":[',
            '{"trait_type":"Type","value":', variant, '},',
            '{"trait_type":"Left share (%)","value":', left, '},',
            '{"trait_type":"Right share (%)","value":', right, '},',
            _trait("Left parent", entry.left), ',', _trait("Right parent", entry.right), ',',
            _trait("Child", bytes32(tokenId)), ',', _trait("Recipe", entry.recipe), ',',
            _trait("First discoverer", entry.discoverer), ']}'
        )));
    }

    function _trait(string memory label, bytes32 value) private pure returns (string memory) {
        return string.concat('{"trait_type":"', label, '","value":"', Strings.toHexString(uint256(value), 32), '"}');
    }

    function _short(bytes32 value) private pure returns (string memory) {
        return Strings.toHexString(uint32(bytes4(value)), 4);
    }

    function _stamp(Lineage memory entry, string memory serial, string memory variant,
        string memory left, string memory right) private pure returns (string memory) {
        string[5] memory inks = ["#74E5C9", "#FFAA7D", "#FFDA63", "#CAAAFF", "#85D3FF"];
        string memory ink = inks[entry.variant - 1];
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" fill="#172842" font-family="monospace">',
            '<rect width="480" height="480"/>',
            '<rect x="16" y="16" width="448" height="448" fill="#FFF3D9" stroke="#172842" stroke-width="13" stroke-dasharray="1 15" stroke-linecap="round"/>',
            '<text x="40" y="72" font-size="35" font-weight="bold" letter-spacing="3">POSTWING</text>',
            '<rect x="332" y="41" width="108" height="36" rx="18" fill="', ink, '"/>',
            '<text x="386" y="66" font-size="20" font-weight="bold" text-anchor="middle">TYPE 0', variant, '</text>',
            '<rect x="40" y="93" width="400" height="240" rx="12"/>',
            '<circle cx="240" cy="212" r="91" fill="', ink, '"/>',
            '<g fill="#FFF3D9"><path d="M94 120l4 13 13 4-13 4-4 13-4-13-13-4 13-4zm276 139 5 17 17 5-17 5-5 17-5-17-17-5 17-5z"/>',
            '<circle cx="388" cy="152" r="5"/><circle cx="75" cy="266" r="4"/><circle cx="136" cy="286" r="6"/>',
            '<g stroke="#172842" stroke-width="6" stroke-linejoin="round" transform="rotate(-9 240 212)">',
            '<path d="M170 187L63 161Q64 186 91 199L78 197Q90 228 126 233L112 234Q124 259 170 254Z',
            'M310 187L417 161Q416 186 389 199L402 197Q390 228 354 233L368 234Q356 259 310 254Z"/>',
            '<rect x="164" y="165" width="152" height="100" rx="12"/>',
            '<path d="M168 260L240 204 312 260M168 171L240 226 312 171"/>',
            '<circle cx="240" cy="219" r="23" fill="#FF715E"/>',
            '<path d="M240 204l4 11 12 1-10 7 3 11-9-7-10 7 4-11-10-7 12-1z" stroke="none"/></g></g>',
            '<g font-size="17"><text x="40" y="362">', _short(entry.left), ' ', left, '%</text>',
            '<text x="440" y="362" text-anchor="end">', right, '% ', _short(entry.right), '</text></g>',
            '<path stroke="#172842" stroke-width="12" d="M40 382h400"/>',
            '<path stroke="', ink, '" stroke-width="12" d="M40 382h', Strings.toString(4 * uint256(entry.share)), '"/>',
            '<text x="40" y="429" font-size="20" letter-spacing="2">KUB / 96</text>',
            '<text x="440" y="429" text-anchor="end" font-size="26" font-weight="bold">', serial, '</text></svg>'
        );
    }
}
