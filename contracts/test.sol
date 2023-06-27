pragma solidity >=0.8.0;
import "./signVerification.sol";

contract spc {
  uint public totalChannels;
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
    uint lastNonce;
    uint established;
    uint fundingBlockNumber;
    uint withdrawalBlockNumber;
    address lastWithdrawer;
    uint isClosed;
  }

  Channel[] public channels;

  event channelInitiation(address a, address b, uint channelId);

  function initiateChannel(address b) public returns (uint) {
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

  function getBalance(
    uint channelId,
    address addr
  ) public view returns (uint) {
    Channel storage currChannel = channels[channelId];
    return currChannel.balance[addr];
  }

  function fundChannel(uint channelId, address signer) public payable {
    Channel storage currChannel = channels[channelId];
    require(currChannel.isClosed == 0);
    require(block.number <= currChannel.fundingBlockNumber + FUNDING_TIME);
    address a = currChannel.a;
    address b = currChannel.b;
    require(a != address(0) && currChannel.established < 2);
    require(msg.sender == a || msg.sender == b);
    require(signer != address(0));
    if (msg.sender == b) {
      currChannel.b_signer = signer;
    }
    if (msg.sender == a) {
      currChannel.a_signer = signer;
    }
    require(currChannel.balance[msg.sender] == 0);
    currChannel.established++;
    currChannel.balance[msg.sender] = msg.value;
  }

  event withdrawal(uint channelId);

  function initiateChannelWithdraw(
    uint channelId,
    uint bal_a,
    uint bal_b,
    uint nonce,
    bytes memory signature
  ) public {
    Channel storage currChannel = channels[channelId];
    address a = currChannel.a;
    address b = currChannel.b;
    require(msg.sender == a || msg.sender == b, "invalid sender");
    require(currChannel.isClosed == 0, "channel is already closed");
    require(
      currChannel.withdrawalBlockNumber == 0,
      "withdrawal has not been already initiated"
    );
    emit withdrawal(channelId);
    if (currChannel.established == 0) {
      currChannel.isClosed = 1;
    } else {
      if (currChannel.established == 1)
        require(
          block.number >
            currChannel.fundingBlockNumber + FUNDING_TIME,
          "funding period has not ended yet"
        );
      require(
        bal_a + bal_b ==
          currChannel.balance[a] + currChannel.balance[b],
        "invalid balance"
      );
      currChannel.withdrawalBlockNumber = block.number;
      if (bal_a == currChannel.balance[a] && nonce == 0) {
        address payable a_pay = payable(a);
        address payable b_pay = payable(b);
        a_pay.transfer(currChannel.balance[a]);
        b_pay.transfer(currChannel.balance[b]);
        currChannel.lastNonce = nonce;
        currChannel.lastWithdrawer = msg.sender;
        return;
      }
      address signer;
      if (a == msg.sender) signer = currChannel.b_signer;
      else signer = currChannel.a_signer;
      if (
        proofVerifier.verify(
          signer,
          channelId,
          bal_a,
          bal_b,
          nonce,
          signature
        )
      ) {
        currChannel.balance[a] = bal_a;
        currChannel.balance[b] = bal_b;
        currChannel.lastNonce = nonce;
        currChannel.lastWithdrawer = msg.sender;
      } else {
        revert("signature invalid");
      }
    }
  }

  function updateWithdraw(
    uint channelId,
    uint bal_a,
    uint bal_b,
    uint nonce,
    bytes memory signature
  ) public {
    Channel storage currChannel = channels[channelId];
    address a = currChannel.a;
    address b = currChannel.b;
    require(msg.sender == a || msg.sender == b);
    require(msg.sender != currChannel.lastWithdrawer);
    require(currChannel.established > 0);
    require(currChannel.isClosed == 0);
    address signer;
    if (a == msg.sender) signer = currChannel.b_signer;
    else signer = currChannel.a_signer;
    if (
      proofVerifier.verify(
        signer,
        channelId,
        bal_a,
        bal_b,
        nonce,
        signature
      )
    ) {
      if (nonce > currChannel.lastNonce) {
        require(
          bal_a + bal_b ==
            currChannel.balance[a] + currChannel.balance[b]
        );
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

  function closeChannel(uint channelId) public {
    Channel storage currChannel = channels[channelId];
    address a = currChannel.a;
    address b = currChannel.b;
    require(msg.sender == currChannel.lastWithdrawer);
    require(currChannel.established > 0);
    require(currChannel.isClosed == 0);
    require(
      block.number >
        currChannel.withdrawalBlockNumber + WITHDRAWAL_WAIT_TIME
    );
    address payable a_pay = payable(a);
    address payable b_pay = payable(b);
    a_pay.transfer(currChannel.balance[a]);
    b_pay.transfer(currChannel.balance[b]);
    currChannel.isClosed = 1;
  }
}
