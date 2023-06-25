// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Modification of Code : https://solidity-by-example.org/signature/
contract signVerification {

    // 
    function getMessageHash(uint channelId, uint bal_a, uint bal_b, uint _nonce) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(channelId, bal_a, bal_b, _nonce));
    }

    function getMessageHashXpc(uint channelId, uint a1, uint a2, uint b1, uint b2, uint _nonce) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(channelId, a1, a2, b1, b2, _nonce));
    }

    function getEthSignedMessageHash(bytes32 _messageHash) public pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", _messageHash));
    }

    function verify(address _signer, uint channelId, uint bal_a, uint bal_b, uint _nonce, bytes memory signature) public pure returns (bool) {
        bytes32 messageHash = getMessageHash(channelId, bal_a, bal_b, _nonce);
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);

        return recoverSigner(ethSignedMessageHash, signature) == _signer;
    }

    function verifyXpc(address _signer, uint channelId, uint a1, uint a2, uint b1, uint b2, uint _nonce, bytes memory signature) public pure returns (bool) {
        bytes32 messageHash = getMessageHashXpc(channelId, a1, a2, b1, b2, _nonce);
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);

        return recoverSigner(ethSignedMessageHash, signature) == _signer;
    }

    function recoverSigner(bytes32 _ethSignedMessageHash, bytes memory _signature) public pure returns (address) {
        (bytes32 r, bytes32 s, uint8 v) = splitSignature(_signature);
        return ecrecover(_ethSignedMessageHash, v, r, s);
    }

    function splitSignature(bytes memory sig) public pure returns (bytes32 r, bytes32 s, uint8 v) {
        require(sig.length == 65, "invalid signature length");

        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
    }
}
