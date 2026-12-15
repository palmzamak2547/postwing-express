// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// A public history of server-attested courier merges on KUB Mainnet.
/// A relay can pay gas, but cannot change the discovering game profile.
contract FamilyBook {
    address public constant SIGNER = 0x20234853898b0d33489d2F1b9a8B40985D4E897c;
    bytes32 private constant GENESIS = 0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071;
    bytes32 private constant TYPEHASH = keccak256(
        "Family(bytes32 left,bytes32 right,bytes32 child,bytes32 recipe,uint8 variant,uint8 share,bytes32 discoverer)"
    );

    struct Lineage {
        bytes32 left;
        bytes32 right;
        bytes32 recipe;
        uint8 variant;
        uint8 share;
        bytes32 discoverer;
    }
    mapping(bytes32 child => Lineage) public entries;
    mapping(bytes32 recipe => mapping(uint8 variant => bytes32 discoverer)) public first;

    event Registered(bytes32 indexed child, bytes32 indexed recipe, uint8 indexed variant,
        bytes32 left, bytes32 right, uint8 share, bytes32 discoverer, bytes32 firstDiscoverer);

    constructor() {
        require(block.chainid == 96);
    }

    function register(bytes32 left, bytes32 right, bytes32 child, bytes32 recipe,
        uint8 variant, uint8 share, bytes32 discoverer, bytes calldata signature) external {
        require(block.chainid == 96 && signature.length == 65);
        require(left != 0 && right != 0 && child != 0 && recipe != 0 && discoverer != 0);
        require(left != right && child != left && child != right && entries[child].discoverer == 0);
        require(variant >= 1 && variant <= 5 && share >= 30 && share <= 70);

        bytes32 domain = keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract,bytes32 salt)"),
            keccak256("POSTWING FamilyBook"), keccak256("1"), block.chainid, address(this), GENESIS
        ));
        bytes32 message = keccak256(abi.encode(TYPEHASH, left, right, child, recipe, variant, share, discoverer));
        bytes32 digest = keccak256(abi.encodePacked(hex"1901", domain, message));
        bytes32 r = bytes32(signature[:32]);
        bytes32 s = bytes32(signature[32:64]);
        require(uint256(s) <= 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0);
        require(ecrecover(digest, uint8(signature[64]), r, s) == SIGNER);

        entries[child] = Lineage(left, right, recipe, variant, share, discoverer);
        bytes32 founder = first[recipe][variant];
        if (founder == 0) {
            founder = discoverer;
            first[recipe][variant] = founder;
        } else require(founder == discoverer);
        emit Registered(child, recipe, variant, left, right, share, discoverer, founder);
    }
}
