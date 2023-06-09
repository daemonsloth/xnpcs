// SPDX-License-Identifier: GPL-3.0
pragma solidity >=0.7.0;

/**
 * @title Storage
 * @dev Store & retrieve value in a variable
 */
contract xpc {

    uint public totalChannels;
    address ethrelay;

    constructor(address ethrelay_address) {
        totalChannels = 0;
        ethrelay = ethrelay_address;
    }

    struct Channel {
        uint id;
        address a1; // A1 & B1 belong to first chain
        address b1;
        address a2; // A2 & B2 belong to second chain
        address b2;
        mapping(address => uint256) balance;
        uint fundingBlockNumber;
        uint verified;
    }

    mapping(uint => Channel) channels;

    function initiateChannel(address a1, address b1, address a2, address b2) public {
        uint channelId = totalChannels;
        channels[channelId].balance[a1] = 0;
        channels[channelId].balance[b1] = 0;
        channels[channelId].balance[a2] = 0;
        channels[channelId].balance[b2] = 0;
        channels[channelId].a1 = a1;
        channels[channelId].b1 = b1;
        channels[channelId].a2 = a2;
        channels[channelId].b2 = b2;
        channels[channelId].fundingBlockNumber = block.number;
        channels[channelId].verified = 0;
        totalChannels++;
    }

    function fundChannel(uint channelId) external payable {
        uint verified = channels[channelId].verified;
        uint id = channels[channelId].id;
        address a1 = channels[channelId].a1;
        address b1 = channels[channelId].b1;
        require(msg.sender == a1 || msg.sender == b1); // to make sure it is paid by only respective owners
        require(id != 0 && verified < 4); // to make sure that channel exists and has not been verified yet
        channels[channelId].balance[msg.sender] = msg.value;
    }

    function setFund(uint channelId, address Acc, bytes memory rlpHeader, bytes memory rlpParent) public {

    }

    // /**
    //  * @dev Store value in variable
    //  * @param num value to store
    //  */
    // function store(uint256 num) public {
    //     number = num;
    // }

    // /**
    //  * @dev Return value 
    //  * @return value of 'number'
    //  */
    // function retrieve() public view returns (uint256){
    //     return number;
    // }
}