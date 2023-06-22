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
  address public otherXpcAddress;
  bool public isOtherXpcAddressSet = false;

  uint FUNDING_TIME = 10;
  uint WITHDRAWAL_WAIT_TIME = 20;

  constructor(address _otherXpcAddress) {
    totalChannels = 0;
    signVerifier = new signVerification();
    otherXpcAddress = _otherXpcAddress;
    relayVerifier = EthrelayInterface(otherXpcAddress);
  }

  function setOtherXpcContractAddress(address _otherXpcAddress) public {
    require(isOtherXpcAddressSet == false);
    require(_otherXpcAddress != address(0));
    otherXpcAddress = _otherXpcAddress;
    isOtherXpcAddressSet = true;
  }

  struct Channel {
    uint id;
    address a1;
    address a2;
    address b1;
    address b2;
    address a_signer;
    address b_signer;
    address initiator;
    mapping(address => uint256) balance;
    uint lastNonce;
    uint fundingBlockNumber;
    uint withdrawalBlockNumber;
    uint state;
    address lastWithdrawer;
  }

  mapping(uint => Channel) channels;

  event channelInitiation(uint channelId);

  function initiateChannel(
    address a1,
    address a2,
    address b1,
    address b2,
    address a_signer,
    address b_signer,
    uint requestedChannelId
  ) public {
    uint channelId = requestedChannelId;
    Channel storage newChannel = channels[channelId];
    require(newChannel.state == 0);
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
    newChannel.fundingBlockNumber = block.number;
    emit channelInitiation(channelId);
    newChannel.state = 1;
    totalChannels++;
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
    require(currChannel.state == 1);
    require(block.number <= currChannel.fundingBlockNumber + FUNDING_TIME);
    require(msg.sender == currChannel.initiator);
    require(currChannel.balance[msg.sender] == 0);
    currChannel.balance[msg.sender] = msg.value;
    currChannel.state = 2;
  }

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
    require(partnerAddress != currChannel.initiator);
    if (currChannel.initiator == currChannel.a1) {
      require(partnerAddress == currChannel.b2);
    } else {
      require(partnerAddress == currChannel.a1);
    }

    if (validateFundingTxnContent(channelId, amount, rlpEncodedTx) == false)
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
    currChannel.balance[partnerAddress] = amount;
    currChannel.state = 3;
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
    if (to != otherXpcAddress) revert();
    uint idInTxn = this._decodeFundingTransactionInput(input);
    if (amount == value && idInTxn == channelId) return true;
    else return false;
  }

  function _decodeFundingTransactionInput(
    bytes calldata input
  ) public pure returns (uint) {
    uint channelId = abi.decode(input[4:], (uint256));
    return channelId;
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
    require(msg.sender == currChannel.initiator);
    require(block.number > currChannel.fundingBlockNumber + FUNDING_TIME);
    require(currChannel.state == 3);
    uint totalBalanceOnChannel = currChannel.balance[currChannel.a1];
    totalBalanceOnChannel += currChannel.balance[currChannel.a2];
    totalBalanceOnChannel += currChannel.balance[currChannel.b1];
    totalBalanceOnChannel += currChannel.balance[currChannel.b2];
    require(a1b + a2b + b1b + b2b == totalBalanceOnChannel);
    address signer;
    if (msg.sender == currChannel.a1) signer == currChannel.b_signer;
    else signer = currChannel.a_signer;
    if (
      signVerifier.verify(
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
      currChannel.lastNonce = nonce;
      currChannel.state = 4;
      currChannel.withdrawalBlockNumber = block.number;
    } else {
      revert();
    }
  }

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
    uint chId; // derived from
    bytes memory signature;
    (chId, a1b, a2b, b1b, b2b) = this._decodeProposeWithdrawFundingTxnInput(
      input
    );
    Channel storage currChannel = channels[chId];
    if (a1b == currChannel.balance[currChannel.a1]) return false;
    if (a2b == currChannel.balance[currChannel.a2]) return false;
    if (b1b == currChannel.balance[currChannel.b1]) return false;
    if (b2b == currChannel.balance[currChannel.b2]) return false;
    return true;
  }

  function _decodeProposeWithdrawFundingTxnInput(
    bytes calldata input
  ) public pure returns (uint, uint, uint, uint, uint) {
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
    return (chId, a1b, a2b, b1b, b2b);
  }

  function confirmWithdraw(
    uint channelId,
    uint feeInWei,
    bytes memory rlpHeader,
    uint8 noOfConfirmations,
    bytes memory rlpEncodedTx,
    bytes memory path,
    bytes memory rlpEncodedNodes
  ) public {
    Channel storage currChannel = channels[channelId];
    require(currChannel.state == 5);
    uint proofResult = relayVerifier.verifyTransaction{value: msg.value}(
      feeInWei,
      rlpHeader,
      noOfConfirmations,
      rlpEncodedTx,
      path,
      rlpEncodedNodes
    );
    if (proofResult == 0) revert();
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
}
