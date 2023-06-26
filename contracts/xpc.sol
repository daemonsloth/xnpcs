// SPDX-License-Identifier: No-License
pragma solidity >=0.8.0;

import "./signVerification.sol";
import "./ethrelay/RLPReader.sol";

abstract contract EthrelayInterface {
    function verifyTransaction(
        uint feeInWei,
        bytes memory rlpHeader,
        uint8 noOfConfirmations,
        bytes memory rlpEncodedTx,
        bytes memory path,
        bytes memory rlpEncodedNodes
    ) public payable virtual returns (uint8);
}

contract xpc {
    uint public totalChannels;

    using RLPReader for *;

    signVerification public signVerifier;
    EthrelayInterface public relayVerifier;
    address public otherXpcAddress; // xpc contract address on other chain
    bool public isOtherXpcAddressSet = false;

    uint FUNDING_TIME = 10;
    uint WITHDRAWAL_WAIT_TIME = 40; // time for challenge

    constructor(address _ethRelayAddress) {
        totalChannels = 0;
        signVerifier = new signVerification();
        relayVerifier = EthrelayInterface(_ethRelayAddress);
    }

    // This function ensures that it is executed only once
    function setOtherXpcContractAddress(address _otherXpcAddress) public {
        require(isOtherXpcAddressSet == false);
        require(_otherXpcAddress != address(0));
        otherXpcAddress = _otherXpcAddress;
        isOtherXpcAddressSet = true;
    }

    struct Channel {
        uint id;
        address a1; // addresss of alpha in first blockchain
        address a2; // addresss in alpha in second blockchain
        address b1; // addresss of beta in first blockchain
        address b2; // addresss of beta in second blockchain
        address a_signer;
        address b_signer;
        address initiator;
        mapping(address => uint256) balance; // currency of balances may be different
        uint nonce; // last known nonce used during withdrawal
        uint fundingBlockNumber;
        uint withdrawalBlockNumber;
        uint state;
        address lastWithdrawer;
    }
    /** state
    0 - channel does not exist
    1 - channel newly created
    2 - partially funded
    3 - funded by both
    4 - withdrawal initiated
    5 - withdrawal partially confirmed
    6 - withdrawal confirmed, channel closed
    */

    // Channel[] public channels;
    mapping(uint => Channel) public channels;

    event channelInitiation(uint channelId);

    /**
    Here public has to decide their own channelId,
    As in cross-chain case, this contract cannot simply increment and assign and new channelID
   */
    function initiateChannel(
        address a1,
        address a2,
        address b1,
        address b2,
        address a_signer,
        address b_signer,
        uint requestedChannelId
    ) public returns (uint) {
        uint channelId = requestedChannelId;
        Channel storage newChannel = channels[channelId];
        require(newChannel.state == 0, "channel state is not 0"); // to make sure that requested channelID has never been used before
        require(msg.sender == a1 || msg.sender == b2, "invalid initiator");
        newChannel.id = channelId;
        newChannel.a1 = a1;
        newChannel.a2 = a2;
        newChannel.b1 = b1;
        newChannel.b2 = b2;
        require(a_signer != address(0), "a_signer not valid");
        require(b_signer != address(0), "b_signer not valid");
        newChannel.a_signer = a_signer;
        newChannel.b_signer = b_signer;
        newChannel.initiator = msg.sender;
        newChannel.fundingBlockNumber = block.number;
        emit channelInitiation(channelId);
        newChannel.state = 1;
        totalChannels++;
        return channelId;
    }

    function getChannelState(uint channelId) public view returns (uint) {
        Channel storage currChannel = channels[channelId];
        return currChannel.state;
    }

    function getBalance(
        uint channelId,
        address addr
    ) public view returns (uint) {
        Channel storage currChannel = channels[channelId];
        return currChannel.balance[addr];
    }

    function fundChannel(uint channelId) public payable {
        Channel storage currChannel = channels[channelId];
        require(
            currChannel.state <= 2 && currChannel.state > 0,
            "invalid state for funding"
        ); // to make sure it is just created
        require(
            block.number <= currChannel.fundingBlockNumber + FUNDING_TIME,
            "funding time expired"
        ); // it is within funding time
        require(msg.sender == currChannel.initiator, "invalid initiator"); // the one who initiates only gets to fund this channel directly
        require(msg.value > 0, "funding amount should be non-zero");
        require(currChannel.balance[msg.sender] == 0, "already funded"); // to ensure it is not funded twice
        currChannel.balance[msg.sender] = msg.value;
        currChannel.state++;
    }

    // should be renamed to remote funding
    event fundingVerification(uint channelId, uint proofResult);

    function verifyFunding(
        uint channelId,
        address partnerAddress,
        uint amount,
        uint feeInWei,
        bytes memory rlpHeader,
        uint8 noOfConfirmations,
        bytes memory rlpEncodedTx,
        bytes memory path,
        bytes memory rlpEncodedNodes
    ) public payable returns (uint) {
        Channel storage currChannel = channels[channelId];
        require(
            currChannel.state <= 2 && currChannel.state > 0,
            "invalid state for remote funding"
        );
        require(msg.sender == currChannel.initiator, "invalid sender");
        if (currChannel.initiator == currChannel.a1) {
            require(
                partnerAddress == currChannel.b2,
                "partner address is not correct"
            );
        } else {
            require(
                partnerAddress == currChannel.a1,
                "partner address ain't correct"
            );
        }

        if (validateFundingTxnContent(channelId, amount, rlpEncodedTx) == false)
            revert("content validation failed");

        uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
            feeInWei,
            rlpHeader,
            noOfConfirmations,
            rlpEncodedTx,
            path,
            rlpEncodedNodes
        );
        if (proofResult != 0) revert("proof failed");
        currChannel.balance[partnerAddress] = amount;
        currChannel.state++;
        emit fundingVerification(channelId, proofResult);
        return proofResult;
    }

    function validateFundingTxnContent(
        uint channelId,
        uint amount,
        bytes memory rlpTxn
    ) private view returns (bool) {
        uint idx;
        uint nonce;
        address to;
        uint value;
        bytes memory input;
        RLPReader.Iterator memory it = rlpTxn.toRlpItem().iterator();

        while (it.hasNext()) {
            if (idx == 0) nonce = it.next().toUint();
            else if (idx == 3) to = it.next().toAddress();
            else if (idx == 4) value = it.next().toUint();
            else if (idx == 5) input = it.next().toBytes();
            else it.next();
            idx++;
        }
        uint idInTxn = this._decodeFundingTransactionInput(input);
        if (amount == value && idInTxn == channelId && to == otherXpcAddress)
            return true;
        else return false; // mentioned values are false, remote funding should be stopped
    }

    function _decodeFundingTransactionInput(
        bytes calldata input
    ) public pure returns (uint) {
        uint channelId = abi.decode(input[4:], (uint256));
        return channelId;
    }

    function deleteAllChannels() public {
        for (uint i = 0; i < totalChannels; i++) {
            Channel storage currChannel = channels[i];
            delete channels[i].balance[currChannel.a1];
            delete channels[i].balance[currChannel.a2];
            delete channels[i].balance[currChannel.b1];
            delete channels[i].balance[currChannel.b2];
            channels[i].state = 0;
            delete channels[i];
        }
        totalChannels = 0;
    }

    function proposeWithdraw(
        uint channelId,
        uint a1b,
        uint a2b,
        uint b1b,
        uint b2b,
        uint nonce,
        bytes memory signature
    ) public {
        Channel storage currChannel = channels[channelId];
        require(msg.sender == currChannel.initiator, "invalid sender");
        require(
            block.number > currChannel.fundingBlockNumber + FUNDING_TIME,
            "funding phase is not over yet"
        );
        if (currChannel.state == 2) {
            // it was partially funded, can't do much should give it back
            require(
                currChannel.balance[currChannel.initiator] != 0,
                "no funds to withdraw"
            );
            address payable initiator = payable(currChannel.initiator);
            initiator.transfer(currChannel.balance[currChannel.initiator]);
        } else if (currChannel.state == 3) {
            uint totalBalanceOnChannel = currChannel.balance[currChannel.a1];
            totalBalanceOnChannel += currChannel.balance[currChannel.a2];
            totalBalanceOnChannel += currChannel.balance[currChannel.b1];
            totalBalanceOnChannel += currChannel.balance[currChannel.b2];
            require(
                a1b + a2b + b1b + b2b == totalBalanceOnChannel,
                "invalid input balance"
            );
            address signer;
            if (currChannel.initiator == currChannel.a1) signer = currChannel.b_signer;
            else signer = currChannel.a_signer;
            if (
                signVerifier.verifyXpc(
                    signer,
                    channelId,
                    a1b,
                    a2b,
                    b1b,
                    b2b,
                    nonce,
                    signature
                )
            ) {
                currChannel.balance[currChannel.a1] = a1b;
                currChannel.balance[currChannel.a2] = a2b;
                currChannel.balance[currChannel.b1] = b1b;
                currChannel.balance[currChannel.b2] = b2b;
                currChannel.nonce = nonce;
                currChannel.state = 4;
                currChannel.withdrawalBlockNumber = block.number;
            } else {
                revert("signature verification failed");
            }
        } else {
            revert("invalid channel state");
        }
    }

    // makes sure that proposeWithdraw was executed on the other chain for this channelId
    function partialConfirmWithdraw(
        uint channelId,
        uint feeInWei,
        bytes memory rlpHeader,
        uint8 noOfConfirmations,
        bytes memory rlpEncodedTx,
        bytes memory path,
        bytes memory rlpEncodedNodes
    ) public payable {
        Channel storage currChannel = channels[channelId];
        require(currChannel.state == 4);
        if (validateProposeWithdrawTxnContent(channelId, rlpEncodedTx) == false)
            revert();
        uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
            feeInWei,
            rlpHeader,
            noOfConfirmations,
            rlpEncodedTx,
            path,
            rlpEncodedNodes
        );
        if (proofResult != 0) revert();
        currChannel.state = 5;
    }

    // IMP: a specific function call from transaction input data is verified with the help of unique function signature
    function validateProposeWithdrawTxnContent(
        uint channelId,
        bytes memory rlpTxn
    ) private view returns (bool) {
        uint idx;
        address to;
        bytes memory input;
        RLPReader.Iterator memory it = rlpTxn.toRlpItem().iterator();

        while (it.hasNext()) {
            if (idx == 3) to = it.next().toAddress();
            else if (idx == 5) input = it.next().toBytes();
            else it.next();
            idx++;
        }
        uint a1b;
        uint a2b;
        uint b1b;
        uint b2b;
        uint chId;
        uint nonce;
        (chId, a1b, a2b, b1b, b2b, nonce) = this._decodeProposeWithdrawTxnInput(
            input
        );
        Channel storage currChannel = channels[channelId];
        if (a1b != currChannel.balance[currChannel.a1]) return false;
        if (a2b != currChannel.balance[currChannel.a2]) return false;
        if (b1b != currChannel.balance[currChannel.b1]) return false;
        if (b2b != currChannel.balance[currChannel.b2]) return false;
        if (nonce != currChannel.nonce) return false;
        if (chId != channelId) return false;
        if (to != otherXpcAddress) return false;
        return true;
    }

    function _decodeProposeWithdrawTxnInput(
        bytes calldata input
    ) public pure returns (uint, uint, uint, uint, uint, uint) {
        uint a1b;
        uint a2b;
        uint b1b;
        uint b2b;
        uint chId;
        uint nonce;
        bytes memory signature;
        (chId, a1b, a2b, b1b, b2b, nonce, signature) = abi.decode(
            input[4:],
            (uint, uint, uint, uint, uint, uint, bytes)
        );
        return (chId, a1b, a2b, b1b, b2b, nonce);
    }

    // needs to make sure partial confirmation was achieved on the other chain
    function confirmWithdraw(
        uint feeInWei,
        bytes memory rlpHeader,
        uint8 noOfConfirmations,
        bytes memory rlpEncodedTx,
        bytes memory path,
        bytes memory rlpEncodedNodes,
        uint channelId
    ) public payable {
        Channel storage currChannel = channels[channelId];
        require(currChannel.state == 5, "channel state is not 5");

        // validate transaction contents
        if (validatePartialConfirmTxnContent(channelId, rlpEncodedTx) == false)
            revert("content validation failed");

        uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
            feeInWei,
            rlpHeader,
            noOfConfirmations,
            rlpEncodedTx,
            path,
            rlpEncodedNodes
        );
        if (proofResult != 0) revert("merkle proof invalid");
        if (currChannel.initiator == currChannel.a1) {
            address payable a_pay = payable(currChannel.a1);
            address payable b_pay = payable(currChannel.b1);
            a_pay.transfer(currChannel.balance[currChannel.a1]);
            b_pay.transfer(currChannel.balance[currChannel.b1]);
        } else {
            address payable a_pay = payable(currChannel.a2);
            address payable b_pay = payable(currChannel.b2);
            a_pay.transfer(currChannel.balance[currChannel.a2]);
            b_pay.transfer(currChannel.balance[currChannel.b2]);
        }
        currChannel.state = 6;
    }

    function validatePartialConfirmTxnContent(
        uint channelId,
        bytes memory rlpTxn
    ) private view returns (bool) {
        uint idx;
        uint nonce;
        address to;
        uint value;
        bytes memory input;
        RLPReader.Iterator memory it = rlpTxn.toRlpItem().iterator();

        while (it.hasNext()) {
            if (idx == 0) nonce = it.next().toUint();
            else if (idx == 3) to = it.next().toAddress();
            else if (idx == 4) value = it.next().toUint();
            else if (idx == 5) input = it.next().toBytes();
            else it.next();
            idx++;
        }
        uint chId = this._decodePartialConfirmTransactionInput(input);

        if (chId == channelId && to == otherXpcAddress) return true;
        else return false; // mentioned values are false, remote funding should be stopped
    }

    function _decodePartialConfirmTransactionInput(
        bytes calldata input
    ) public pure returns (uint) {
        uint chId;
        uint fee;
        bytes memory header;
        uint8 confs;
        bytes memory txn;
        bytes memory path;
        bytes memory nodes;
        (chId, fee, header, confs, txn, path, nodes) = abi.decode(
            input[4:],
            (uint, uint, bytes, uint8, bytes, bytes, bytes)
        );
        return (chId);
    }
}
