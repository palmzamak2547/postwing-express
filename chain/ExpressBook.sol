// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// Public registry of POSTWING MainSeal v1 flights on KUB Mainnet.
/// Anyone may relay a public receipt. The submitter is not the player's identity.
contract ExpressBook {
    address public constant SIGNER = 0x20234853898b0d33489d2F1b9a8B40985D4E897c;
    address public constant USDT = 0x21CdC3706B8C7B1836Df0E533Dd884069521350B;
    bytes32 private constant GENESIS = 0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071;
    bytes32 private constant DOMAIN = keccak256(abi.encode(
        keccak256("EIP712Domain(string name,string version,uint256 chainId,bytes32 salt)"),
        keccak256("POSTWING Mainnet"), keccak256("1"), uint256(96), GENESIS
    ));
    bytes32 private constant TYPEHASH = keccak256(
        "MainSeal(string runId,uint64 blockNumber,bytes32 blockHash,uint64 solSlot,string solBlockhash,bytes32 usdtEvent,bytes32 replay,bytes32 manifest)"
    );

    struct Flight {
        string runId;
        uint64 blockNumber;
        bytes32 blockHash;
        uint64 solSlot;
        string solBlockhash;
        bytes32 usdtEvent;
        bytes32 manifest;
    }
    struct Entry {
        address submitter;
        uint32 score;
        bool holder;
    }
    mapping(bytes32 digest => Entry) public entries;
    mapping(bytes32 runHash => bool) public used;
    event Registered(bytes32 indexed digest, address indexed submitter, bytes32 indexed runHash,
        uint32 score, bool holder, bytes32 replay, uint64 blockNumber, uint64 solSlot, bytes32 usdtEvent);

    constructor() {
        require(block.chainid == 96);
    }

    function register(Flight calldata f, bytes calldata replay, uint32 offset, bytes calldata signature) external {
        require(block.chainid == 96 && signature.length == 65);
        bytes32 runHash = keccak256(bytes(f.runId));
        require(!used[runHash]);
        bytes32 replayHash = keccak256(abi.encodePacked("POSTWING/1/main/replay/", replay));
        bytes32 message = keccak256(abi.encode(TYPEHASH, runHash, f.blockNumber, f.blockHash,
            f.solSlot, keccak256(bytes(f.solBlockhash)), f.usdtEvent, replayHash, f.manifest));
        bytes32 digest = keccak256(abi.encodePacked(hex"1901", DOMAIN, message));
        bytes32 r = bytes32(signature[:32]);
        bytes32 s = bytes32(signature[32:64]);
        require(uint256(s) <= 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0);
        require(ecrecover(digest, uint8(signature[64]), r, s) == SIGNER);
        uint32 score = scoreOf(replay, offset);
        used[runHash] = true;
        // Only a cosmetic snapshot. A missing token, revert or empty wallet is fine.
        (bool ok, bytes memory out) = USDT.staticcall{gas: 40000}(
            abi.encodeWithSelector(bytes4(0x70a08231), msg.sender)
        );
        bool holder = ok && out.length == 32 && abi.decode(out, (uint256)) > 0;
        entries[digest] = Entry(msg.sender, score, holder);
        emit Registered(digest, msg.sender, runHash, score, holder, replayHash,
            f.blockNumber, f.solSlot, f.usdtEvent);
    }

    // The signed canonical v1 replay has exactly one score, between rivalHeld and seal.
    // The caller only points at its first digit, never supplies a separate score.
    function scoreOf(bytes calldata replay, uint256 i) private pure returns (uint32 score) {
        require(bytes13(replay[replay.length-13:]) == bytes13(',"version":1}'));
        require(bytes9(replay[i-9:i]) == bytes9(',"score":'));
        while (i < replay.length && replay[i] >= "0" && replay[i] <= "9") {
            score = score * 10 + uint8(replay[i]) - 48;
            ++i;
        }
        require(score != 0 && bytes8(replay[i:i+8]) == bytes8(',"seal":'));
    }
}
