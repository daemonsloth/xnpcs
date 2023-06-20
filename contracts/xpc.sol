// SPDX-License-Identifier: No-License
pragma solidity >=0.8.0;

import "./signVerification.sol";

abstract contract EthrelayInterface {
    function verifyTransaction(
        uint feeInWei,
        bytes memory rlpHeader,
        uint8 noOfConfirmations,
        bytes memory rlpEncodedTx,
        bytes memory path,
        bytes memory rlpEncodedNodes
    ) virtual public payable returns (uint8);
}

contract xpc {
    uint public totalChannels;

    signVerification public signVerifier;
    EthrelayInterface public relayVerifier;

    uint FUNDING_TIME = 10;
    uint WITHDRAWAL_WAIT_TIME = 20;

    constructor(address ethRelayAddress) {
        totalChannels = 0;
        signVerifier = new signVerification();
        relayVerifier = EthrelayInterface(ethRelayAddress);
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
        address initiatorAlternate;
        mapping(address => uint256) balance; // currency of balances may be different
        uint lastNonce; // last known nonce used during withdrawal
        uint fundingBlockNumber;
        uint withdrawalBlockNumber;
        uint state;
        address lastWithdrawer;
        uint isClosed; // if set to, the channel is considered deleted (soft delete)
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
    mapping(uint => Channel) channels;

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
        require(newChannel.state < 3 || newChannel.state == 6); // to make sure that requested channelID is not already in use
        require(msg.sender == a1 || msg.sender == b2);
        newChannel.id = channelId;
        newChannel.a1 = a1;
        newChannel.a2 = a2;
        newChannel.b1 = b1;
        newChannel.b2 = b2;
        require(a_signer != address(0));
        require(b_signer != address(0));
        newChannel.a_signer = a_signer;
        newChannel.b_signer = b_signer;
        newChannel.initiator = msg.sender;
        if (msg.sender == a1) {
            newChannel.initiatorAlternate = a2;
        } else {
            newChannel.initiatorAlternate = b1;
        }
        newChannel.fundingBlockNumber = block.number;
        emit channelInitiation(channelId);
        newChannel.state = 1;
        totalChannels++;
        return channelId;
    }

    function getChannelState(uint channelId) public view returns(uint) {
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

    function fundChannel(
        uint channelId
    ) public payable {
        Channel storage currChannel = channels[channelId];
        require(currChannel.state == 1); // to make sure it is just created
        require(block.number <= currChannel.fundingBlockNumber + FUNDING_TIME); // it is within funding time
        require(msg.sender == currChannel.initiator); // the one who initiates only gets to fund this channel directly
        require(currChannel.balance[msg.sender] == 0); // to ensure it is not funded twice
        currChannel.balance[msg.sender] = msg.value;
        currChannel.state = 2;
    }

    // user must send verification fee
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
    ) public payable {
        Channel storage currChannel = channels[channelId];
        require(msg.sender == currChannel.initiator);
        address a1 = currChannel.a1;
        address a2 = currChannel.a2;
        address b1 = currChannel.b1;
        address b2 = currChannel.b2;
        require(
            partnerAddress != currChannel.initiator &&
                partnerAddress != currChannel.initiatorAlternate
        );
        if (currChannel.initiator == a1) {
            require(partnerAddress == b2);
        } else {
            require(partnerAddress == a1);
        }
        //
        // validate contents of transaction here..
        //
        uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
            feeInWei,
            rlpHeader,
            noOfConfirmations,
            rlpEncodedTx,
            path,
            rlpEncodedNodes
        );
        if (proofResult == 0) revert();
        currChannel.balance[partnerAddress] = amount;
        currChannel.state = 3;
        totalChannels++; // this is the point where this particular channelId gets confirmed
    }

    // function proposeWithdraw(
    //     uint channelId,
    //     uint a1b,
    //     uint a2b,
    //     uint b1b,
    //     uint b2b,
    //     uint nonce,
    //     bytes memory signature
    // ) public {
    //     Channel storage currChannel = channels[channelId];
    //     require(msg.sender == currChannel.initiator);
    //     require(block.number > currChannel.fundingBlockNumber + FUNDING_TIME);
    //     require(currChannel.state == 3); // it is in funding completed stage
    //     uint bal_a1 = currChannel.balance[a1];
    //     uint bal_a2 = currChannel.balance[a2];
    //     uint bal_b1 = currChannel.balance[b1];
    //     uint bal_b2 = currChannel.balance[b2];
    //     require(a1b + a2b + b1b + b2b == bal_a1 + bal_a2 + bal_b1 + bal_b2); // total balance should be consistent
    //     if (
    //         signVerifier.verify(
    //             signer,
    //             channelId,
    //             bal_a,
    //             bal_b,
    //             nonce,
    //             signature
    //         )
    //     ) {
    //         currChannel.balance[a1] = a1b;
    //         currChannel.balance[a2] = a2b;
    //         currChannel.balance[b1] = b1b;
    //         currChannel.balance[b2] = b2b;
    //         currChannel.lastNonce = nonce;
    //         currChannel.state = 4;
    //         currChannel.withdrawalBlockNumber = block.number;
    //     } else {
    //         revert();
    //     }
    // }

    // function partialConfirmWithdraw(
    //     uint channelId,
    //     uint feeInWei,
    //     bytes memory rlpHeader,
    //     uint8 noOfConfirmations,
    //     bytes memory rlpEncodedTx,
    //     bytes memory path,
    //     bytes memory rlpEncodedNodes
    // ) public payable {
    //     Channel storage currChannel = channels[channelId];
    //     require(currChannel.state == 4); // to make sure withdrawal is proposed
    //     uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
    //         feeInWei,
    //         rlpHeader,
    //         noOfConfirmations,
    //         rlpEncodedTx,
    //         path,
    //         rlpEncodedNodes
    //     );
    //     if (proofResult == 0) revert();
    //     currChannel.state = 5;
    // }

    // function confirmWithdraw(
    //     uint channelId,
    //     uint feeInWei,
    //     bytes memory rlpHeader,
    //     uint8 noOfConfirmations,
    //     bytes memory rlpEncodedTx,
    //     bytes memory path,
    //     bytes memory rlpEncodedNodes
    // ) {
    //     Channel storage currChannel = channels[channelId];
    //     require(currChannel.state == 5); // to make sure it is just created
    //     uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
    //         feeInWei,
    //         rlpHeader,
    //         noOfConfirmations,
    //         rlpEncodedTx,
    //         path,
    //         rlpEncodedNodes
    //     );
    //     if (proofResult == 0) revert();
    //     if (currChannel.initiator == currChannel.a1) {
    //         address payable a_pay = payable(a1);
    //         address payable b_pay = payable(b1);
    //         a_pay.transfer(currChannel.balance[a1]);
    //         b_pay.transfer(currChannel.balance[b1]);
    //     } else {
    //         address payable a_pay = payable(a2);
    //         address payable b_pay = payable(b2);
    //         a_pay.transfer(currChannel.balance[a2]);
    //         b_pay.transfer(currChannel.balance[b2]);
    //     }
    //     currChannel.state = 6;
    // }

    function deleteAllChannels() public {
        for(uint i=0; i<totalChannels; i++) {
            Channel storage currChannel = channels[i];
            delete channels[i].balance[currChannel.a1];
            delete channels[i].balance[currChannel.a2];
            delete channels[i].balance[currChannel.b1];
            delete channels[i].balance[currChannel.b2];
            delete channels[i];
        }
        totalChannels = 0;
    }
}
