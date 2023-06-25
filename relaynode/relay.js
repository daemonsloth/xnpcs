const Web3 = require('web3');
const RLP = require('rlp');
const { setTimeout } = require('node:timers/promises');
const { createRLPHeader } = require('./utils');
const { bufArrToArr, arrToBufArr } = require('ethereumjs-util');
const config = require('../deployment/config.json');
const contractAddresses = require('../deployment/contract_addresses.json');
const ETH_RELAY_ABI = require("../deployment/abi/ethrelay.json");
const chalk  = require('chalk');
const log = console.log;

const NODE_URL = config.addresses;

const node = [];
for(let i=0; i<=1; i++) {
  node[i] = new Web3(NODE_URL[i]);
  console.log(`Connected to Node-${i}: ` + NODE_URL[i]);
}


const ethRelayAddress = contractAddresses.ethrelay;

let relayerAddress = [];

async function getRelayerAddresses() { // picks last unlocked account at the node
  const relayers = [];
  accounts = await node[0].eth.getAccounts();
  relayers[0] = accounts[accounts.length-1];
  accounts = await node[1].eth.getAccounts();
  relayers[1] = accounts[accounts.length-1];
  return relayers;
}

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
  // console.log(`Checking for new blocks on Network-${nodeIndex}.....`);
  const blockNumFetched = await node[nodeIndex].eth.getBlockNumber();
  const latestBlockNumber = parseInt(BigInt(blockNumFetched).toString());
  const lastBlockItHas = lastBlockSentOf[nodeIndex];

  if(lastBlockItHas < latestBlockNumber) {
    console.log("---------------------------------------------------");
    log(chalk.yellow(`Found new block from Network-${nodeIndex} lastKnown:`+lastBlockItHas + ", but actualLast:"+latestBlockNumber));
    log(chalk.cyan('relaying..'));
    const newBlocks = [];
    const lastBlockNumberToAdd = Math.min(latestBlockNumber, lastBlockItHas+10);
    for(let i=lastBlockItHas+1; i<=lastBlockNumberToAdd; i++) {
      const newBlock = await node[nodeIndex].eth.getBlock(i);
      newBlocks.push(createRLPHeader(newBlock));
    }

    const txnOptions = {
      from: relayerAddress[targetIndex],
      gasLimit: 2996839,
      gasPrice: 20000000000
    };
    ethrelay[targetIndex].methods.submitBlockBatch(arrToBufArr(RLP.encode(bufArrToArr(newBlocks)))).send(txnOptions).on("error", err => {
      console.log(err);
    });
    lastBlockSentOf[nodeIndex] = lastBlockNumberToAdd;
  } else {
    // log(chalk.cyan(`This network is up to date. Last header sent to Network-${targetIndex}: ${lastBlockItHas}`));
  }
}

// This configuration is tested and working for blocktime of 15 seconds
// with each chain's remote header stays only 1 block behind at best
async function main() {
  relayerAddress = await getRelayerAddresses()
  console.log(relayerAddress);
  await depositStake();
  await fetchChainStatus();
  while(true) {
    // console.log("---------------------------------------------------");
    await relayBlocks(1, 0);
    await setTimeout(500);
    // console.log("---------------------------------------------------");
    await relayBlocks(0, 1);
    await setTimeout(500);
  }
}

main();