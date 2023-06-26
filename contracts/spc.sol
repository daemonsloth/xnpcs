// SPDX-License-Identifier: No-License
pragma solidity >=0.8.0;

import "./signVerification.sol";

/**
 * @title Simple Payment Channel
 * @dev Establishes payment channels between users on a single blockchain
 */
contract spc {

    uint public totalChannels; // stores total number of channels

    signVerification public proofVerifier;

    uint FUNDING_TIME = 10;
    uint WITHDRAWAL_WAIT_TIME = 20;

    constructor() {
        totalChannels = 0;
        proofVerifier = new signVerification();
    }

    struct Channel {
        uint id;
        address a;
        address b;
        address a_signer;
        address b_signer;
        mapping(address => uint256) balance;
        uint lastNonce; // last known nonce used during withdrawal
        uint established; // to verify if both participant has completed funding operation
        uint fundingBlockNumber;
        uint withdrawalBlockNumber;
        address lastWithdrawer;
        uint isClosed; // if set to, the channel is considered deleted (soft delete)
    }
    /**
     established:
      0 : none has completed funding
      1 : exactly one of them has completed funding
      2 : both of them has completed funding (funding phase is complete)
     */

    Channel[] public channels;

    event channelInitiation(address a, address b, uint channelId);

    function initiateChannel(address b) public returns(uint) {
        uint channelId = totalChannels;
        Channel storage newChannel = channels.push();
        newChannel.id = channelId;
        newChannel.a = msg.sender;
        newChannel.b = b;
        newChannel.fundingBlockNumber = block.number;
        totalChannels++;
        emit channelInitiation(msg.sender, b, channelId);
        return channelId;
    }

    function getBalance(uint channelId, address addr) public view returns(uint) {
        Channel storage currChannel = channels[channelId];
        return currChannel.balance[addr];
    }

    function fundChannel(uint channelId, address signer) public payable {
        Channel storage currChannel = channels[channelId];
        require(currChannel.isClosed == 0); // to make sure it is not closed
        require(block.number <= currChannel.fundingBlockNumber + FUNDING_TIME); // it is within funding time
        address a = currChannel.a;
        address b = currChannel.b;
        require(a != address(0) && currChannel.established < 2); // to make sure that channel exists and is not funded yet
        require(msg.sender == a || msg.sender == b); // to make sure it is paid by only respective owners
        require(signer != address(0));
        if(msg.sender == b) {
            currChannel.b_signer = signer;
        }
        if(msg.sender == a) {
            currChannel.a_signer = signer;
        }
        require(currChannel.balance[msg.sender] == 0); // to make sure that same participant does not fund it twice to manipulate channel state (this may be allowed in future)
        currChannel.established++;
        currChannel.balance[msg.sender] = msg.value;
    }


    event withdrawal(uint channelId);

    function initiateChannelWithdraw(uint channelId, uint bal_a, uint bal_b, uint nonce, bytes memory signature) public {
        Channel storage currChannel = channels[channelId];
        address a = currChannel.a;
        address b = currChannel.b;
        require(msg.sender == a || msg.sender == b, "invalid sender"); // must be initiated by only either one of participants
        require(currChannel.isClosed == 0, "channel is already closed"); // to make sure it is not already closed
        require(currChannel.withdrawalBlockNumber == 0, "withdrawal has not been already initiated"); // to make both parties do no not attempt to initiate simultaneously
        emit withdrawal(channelId);
        if(currChannel.established == 0) { // no one funded the channel, close it immediately
            currChannel.isClosed = 1;
        } else { // wait for timeout or confirmation from both
            if(currChannel.established == 1) // other wise, no need for funding phase to be over
                require(block.number > currChannel.fundingBlockNumber + FUNDING_TIME, "funding period has not ended yet"); // to make sure that funding phase is over
            require(bal_a + bal_b == currChannel.balance[a] + currChannel.balance[b], "invalid balance"); // sum of balance must be consistent
            currChannel.withdrawalBlockNumber = block.number;
            if(bal_a == currChannel.balance[a] && nonce == 0) { // if one is wanting to close the channel on initial state
                address payable a_pay = payable(a);
                address payable b_pay = payable(b);
                a_pay.transfer(currChannel.balance[a]);
                b_pay.transfer(currChannel.balance[b]);
                currChannel.lastNonce = nonce;
                currChannel.lastWithdrawer = msg.sender;
                return;
            }
            address signer;
            if(a == msg.sender) signer = currChannel.b_signer;
            else signer = currChannel.a_signer;
            if(proofVerifier.verify(signer, channelId, bal_a, bal_b, nonce, signature)) {
                currChannel.balance[a] = bal_a;
                currChannel.balance[b] = bal_b;
                currChannel.lastNonce = nonce;
                currChannel.lastWithdrawer = msg.sender;
            } else {
                revert("signature invalid");
            }
        }
    }

    function updateWithdraw(uint channelId, uint bal_a, uint bal_b, uint nonce, bytes memory signature) public {
        Channel storage currChannel = channels[channelId];
        address a = currChannel.a;
        address b = currChannel.b;
        require(msg.sender == a || msg.sender == b);
        require(msg.sender != currChannel.lastWithdrawer);
        require(currChannel.established > 0); // to make sure this channel is atleast partially formed
        require(currChannel.isClosed == 0); // to make sure it is not already closed
        address signer;
        if(a == msg.sender) signer = currChannel.b_signer;
        else signer = currChannel.a_signer;
        if(proofVerifier.verify(signer, channelId, bal_a, bal_b, nonce, signature)) {
            if(nonce > currChannel.lastNonce) { // consider latest balance proof and perform withdrawal immediately
                require(bal_a + bal_b == currChannel.balance[a] + currChannel.balance[b]); // sum of balance must be consistent
                currChannel.balance[a] = bal_a;
                currChannel.balance[b] = bal_b;
                currChannel.lastNonce = nonce;
            } else {
                require(currChannel.balance[a] == bal_a);
                require(currChannel.balance[b] == bal_b);
                require(currChannel.lastNonce == nonce);
                currChannel.lastWithdrawer = msg.sender;
            }
            address payable a_pay = payable(a);
            address payable b_pay = payable(b);
            a_pay.transfer(currChannel.balance[a]);
            b_pay.transfer(currChannel.balance[b]);
            currChannel.isClosed = 1;
        } else {
            revert();
        }
    }

    // Used to call if the other participant did not call updateWithdraw() and withdrawal timeout is complete
    function closeChannel(uint channelId) public {
        Channel storage currChannel = channels[channelId];
        address a = currChannel.a;
        address b = currChannel.b;
        require(msg.sender == currChannel.lastWithdrawer);
        require(currChannel.established > 0); // to make sure this channel is atleast partially formed
        require(currChannel.isClosed == 0); // to make sure it is not already closed
        require(block.number > currChannel.withdrawalBlockNumber + WITHDRAWAL_WAIT_TIME); // to make sure that waiting time is over
        address payable a_pay = payable(a);
        address payable b_pay = payable(b);
        a_pay.transfer(currChannel.balance[a]);
        b_pay.transfer(currChannel.balance[b]);
        currChannel.isClosed = 1;
    }

}