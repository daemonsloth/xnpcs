const Web3 = require('web3');
const RLP = require('rlp');
const { setTimeout } = require('node:timers/promises');
// const delay = require('delay');
const { createRLPHeader } = require('./utils');
const { bufArrToArr, arrToBufArr } = require('ethereumjs-util');

const NODE_URL = [];

NODE_URL[0] = "http://127.0.0.1:7545";
NODE_URL[1] = "http://127.0.0.1:6545";

const ETH_RELAY_ABI = require("./abi/ethrelay.json");

const node = [];


for(let i=0; i<=1; i++) {
  node[i] = new Web3(NODE_URL[i]);
  console.log(`Connected to Node-${i}: ` + NODE_URL[i]);
}

const genesis = [];

genesis[0] = 10; // genesis block considered for first blockchain
genesis[1] = 5; // genesis block considered for second blockchain

const ethRelayAddress = [];

ethRelayAddress[0] = "0x712395F1b9AA46a8096F46b64F989F3F21AC827c"; // one with port 7545 (considers genesis[1] as remote genesis) 
ethRelayAddress[1] = "0xe5aa80dBCd9Fc181e1795e859AD471A686aee3D6"; // one with port 6545 (considers genesis[0] as remote genesis)

const relayerAddress = [];

relayerAddress[0] = "0x93B726d74464A872e0a18872c6867820CFe1538b"; // relayer's account in first network
relayerAddress[1] = "0x92CC1179F131b083D39B30D6d120aA8694214643"; // relayer's account in second network

const ethrelay = [];

ethrelay[0] = new node[0].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[0]);
ethrelay[1] = new node[1].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[1]);

/**
 * Deposits stake of 1 ether only if existing stake is 0 wei
 */
async function depositStake() {
  const stakeDepositValue = Web3.utils.toWei("1", 'ether');
  for(let i=0; i<=1; i++) {
    const stakeVal = await ethrelay[i].methods.clientStake(relayerAddress[i]).call();
    if(stakeVal == 0n) { // if no stake
      console.log(`No stake in Network-${i}, attempting to stake..`);
      const txnOptions = {
        from: relayerAddress[i],
        gas: 100000,
        gasPrice: 20000000000,
        value: stakeDepositValue
      };
      const rcpt = await ethrelay[i].methods.depositStake(stakeDepositValue).send(txnOptions);
      console.log(`Stake deposited in Network-${i}`);
    } else {
      console.log(stakeVal + ` Wei Stake in Network-${i}`);
    }
  }
}

/**
 * LocalState Description:
 * lastBlockSentOf[0] means, from network 0, relayer has sent lastBlockSentOf[0]'th block to network 1
 * lastBlockSentOf[1] means, from network 1, relayer has sent lastBlockSentOf[1]'th block to network 0
 */
// const lastBlockSentOf = new LocalStorage('./lastBlockSentOf_local');
const lastBlockSentOf = [];

async function fetchChainStatus() {
  for(let i=0; i<=1; i++) {
    const lastBlockHash = await ethrelay[i].methods.getLongestChainEndpoint().call(); // this is of network[1-i]
    const block = await node[1-i].eth.getBlock(lastBlockHash);
    const blockNumber = BigInt(block.number).toString();
    console.log(`Network-${1-i}'s last block sent to Network-${i}: ` + blockNumber);
    // lastBlockSentOf.setItem(1-i, blockNumber);
    lastBlockSentOf[1-i] = parseInt(blockNumber);
  }
  console.log("Longest chain data updated.");
}

/**
 * This function relays next blocks (max 10) from network[nodeIndex] to network[targetIndex]
 * @param {int} nodeIndex  from node where you are fetching block header
 * @param {int} contractIndex to contract where you are pushing this block header
 */
async function relayBlocks(nodeIndex, targetIndex) {
  console.log(`Checking for new blocks on Network-${nodeIndex}.....`);
  const blockNumFetched = await node[nodeIndex].eth.getBlockNumber();
  const latestBlockNumber = parseInt(BigInt(blockNumFetched).toString());
  const lastBlockItHas = lastBlockSentOf[nodeIndex];
  console.log(`for Network-${targetIndex} lastKnown:`+lastBlockItHas + ", but actualLast:"+latestBlockNumber);

  if(lastBlockItHas < latestBlockNumber) {
    const newBlocks = [];
    const lastBlockNumberToAdd = Math.min(latestBlockNumber, lastBlockItHas+10);
    for(let i=lastBlockItHas+1; i<=lastBlockNumberToAdd; i++) {
      const newBlock = await node[nodeIndex].eth.getBlock(i);
      newBlocks.push(createRLPHeader(newBlock));
    }
    let estimatedGas;
    try {
      estimatedGas = await ethrelay[targetIndex].methods.submitBlockBatch(arrToBufArr(RLP.encode(bufArrToArr(newBlocks))))
      .estimateGas({ from: relayerAddress[targetIndex], gasPrice:20000000000 });
    } catch(error) {
      console.log(error);
      return;
    }
    // estimatedGas = Math.floor(1.5 * estimatedGas);
    // console.log(estimatedGas);
    const txnOptions = {
      from: relayerAddress[targetIndex],
      gasLimit: estimatedGas,
      gasPrice: 20000000000
    };
    const receipt = await ethrelay[targetIndex].methods.submitBlockBatch(arrToBufArr(RLP.encode(bufArrToArr(newBlocks)))).send(txnOptions);
    lastBlockSentOf[nodeIndex] = lastBlockNumberToAdd;
  }
}

// This configuration is tested and working for blocktime of 15 seconds
// with each chain's remote header stays only 1 block behind at best
async function main() {
  await depositStake();
  await fetchChainStatus();
  while(true) {
    console.log("---------------------------------------------------");
    // await relayBlocks(1, 0);
    // await setTimeout(1000);
    await relayBlocks(0, 1);
    await setTimeout(1000);
  }
}

main();