const { nodes } = require('./connect_nodes');
const chalk  = require('chalk');
const { createRLPHeader, createRLPTransaction } = require('../relaynode/utils');
const storedAddresses = require("./contract_addresses.json");
const Trie = require('merkle-patricia-tree').BaseTrie;
const RLP = require('rlp');
const { arrToBufArr } = require('ethereumjs-util');
const { setTimeout } = require('node:timers/promises');

const xpcAbi = require('./abi/xpc.json');
const ethrelayAbi = require('./abi/ethrelay.json');

const xpcAddress = storedAddresses.xpc;
const ethrelayAddress = storedAddresses.ethrelay;

async function buildProof(txHash, web3) {
  const tx = await web3.eth.getTransaction(txHash);
  const block = await web3.eth.getBlock(tx.blockNumber);
  var trie = new Trie();
  const txns = block.transactions; // all transaction hashes in this block
  for(let i=0; i<txns.length; i++) {
    const currTxn = await web3.eth.getTransaction(txns[i]);
    const rlpEncodedTxn = createRLPTransaction(currTxn);
    const txReceipt = await web3.eth.getTransactionReceipt(txns[i]);
    const txIndex = txReceipt.transactionIndex;
    const path = Buffer.from((RLP.encode(i)));
    await trie.put(path, rlpEncodedTxn);
  }
  const rlpHeader = createRLPHeader(block);
  const txReceipt = await web3.eth.getTransactionReceipt(txHash);
  let rlpTxn = createRLPTransaction(tx);
  let path = Buffer.from((RLP.encode(txReceipt.transactionIndex)));
  let nodes = await Trie.createProof(trie, path);
  nodes = arrToBufArr(RLP.encode(nodes));
  rlpTxn = "0x" + rlpTxn.toString('hex'); // value
  path = "0x" + path.toString('hex'); // value
  nodes = "0x" + nodes.toString('hex'); // value
  return {
    rlpTxn,
    path,
    nodes,
    rlpHeader,
    blockHash: block.hash
  };
}

async function getPartners(nodes) {
  const partners = [[], []];
  const accounts1 = await nodes[0].eth.getAccounts();
  const accounts2 = await nodes[1].eth.getAccounts();

  partners[0] = [accounts1[0], accounts2[1]]; // a1, a2
  partners[1] = [accounts1[1], accounts2[0]]; // b1, b2
  return partners;
}

async function playXpcChannel() {

  const acc = await getPartners(nodes);
  const a1 = acc[0][0];
  const a2 = acc[0][1];
  const b1 = acc[1][0];
  const b2 = acc[1][1];

  const ethrelay = [];
  ethrelay[0] = new nodes[0].eth.Contract(ethrelayAbi, ethrelayAddress[0]);
  ethrelay[1] = new nodes[1].eth.Contract(ethrelayAbi, ethrelayAddress[1]);

  const xpc = [];
  xpc[0] = new nodes[0].eth.Contract(xpcAbi, xpcAddress[0]);
  xpc[1] = new nodes[1].eth.Contract(xpcAbi, xpcAddress[1]);

  const chId = await xpc[0].methods.totalChannels().call();

  console.log(`user 1 initiating channel:${chId}..`);
  const init1 = xpc[0].methods.initiateChannel(
    a1, a2, b1, b2, a2, b1, chId
  ).send({
    from: a1,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  console.log(`user 2 initiating channel:${chId}..`);
  const init2 = xpc[1].methods.initiateChannel(
    a1, a2, b1, b2, a2, b1, chId
  ).send({
    from: b2,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  await init1;
  console.log("user 1 initiated");

  await init2;
  console.log("user 2 initiated");

  const fundHash = [];

  const fundValue = "1900000000000000";

  console.log("user 1 funding..");
  const fund1 = xpc[0].methods.fundChannel(chId).send({
    from: a1,
    value: fundValue,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  console.log("user 2 funding..");
  const fund2 = xpc[1].methods.fundChannel(chId).send({
    from: b2,
    value: fundValue,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  const fundhash1 = (await fund1).transactionHash;
  console.log('user 1 funded on his chain : '+ fundhash1);

  const fundhash2 = (await fund2).transactionHash;
  console.log('user 2 funded on his chain : '+ fundhash2);

  const fundproof1 = await buildProof(fundhash1, nodes[0]);
  const fundproof2 = await buildProof(fundhash2, nodes[1]);

  console.log("user 1 waiting for fundhash2 header..");
  let numWaitSecs = 0;
  let blockNumber = 0;
  while(blockNumber == 0) {
    if(numWaitSecs > 60) {
      console.log("Remote block not available in the ethrelay..");
      return;
    }
    const data = await ethrelay[0].methods.getHeader(fundproof2.blockHash).call();
    blockNumber = data.blockNumber;
    console.log(blockNumber);
    await setTimeout(1000);
    numWaitSecs++;
    console.log("Waiting for the header to arrive..");
  }

  // console.log("verifying on ethrelay directly..");
  // await setTimeout(2000);
  // const tempveri = await ethrelay[0].methods.verifyTransaction(
  //   2, fundproof2.rlpHeader, 0, fundproof2.rlpTxn, fundproof2.path, fundproof2.nodes
  // ).send({
  //   from: a1,
  //   value: 2,
  //   gasLimit: 1000000,
  //   gasPrice: 20000000000,
  // });
  // console.log(tempveri.events.VerifyTransaction);

  console.log("user 1 verifying..");
  const fundveri1 = await xpc[0].methods.verifyFunding(
    chId, b2, fundValue, 2, fundproof2.rlpHeader, 0, fundproof2.rlpTxn, fundproof2.path, fundproof2.nodes
  ).send({
    from: a1,
    value: 2,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  })
  console.log(fundveri1.events);
}

playXpcChannel().then(() => {

});