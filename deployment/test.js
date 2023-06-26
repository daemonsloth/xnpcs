const { nodes } = require('./connect_nodes');
const chalk  = require('chalk');
const { createRLPHeader, createRLPTransaction } = require('../relaynode/utils');
const storedAddresses = require("./contract_addresses.json");
const Trie = require('merkle-patricia-tree').BaseTrie;
const RLP = require('rlp');
const { arrToBufArr } = require('ethereumjs-util');
const { setTimeout } = require('node:timers/promises');
const log = console.log;

const xpcAbi = require('./abi/xpc.json');
const ethrelayAbi = require('./abi/ethrelay.json');
const spcAbi = require('./abi/spc.json');

const spcAddress = storedAddresses.spc;
const xpcAddress = storedAddresses.xpc;
const ethrelayAddress = storedAddresses.ethrelay;

const FUND_VALUE = "1100000000000000"; // amount of wei to fund

async function getSpcPartners(nodes) {
  const partners = [];
  const accounts = await nodes[0].eth.getAccounts();
  partners.push(accounts[0]);
  partners.push(accounts[1]);
  return partners;
}

async function playSpcChannel() {
  log(chalk.bgGrey.white.bold(" TESTING SPC "));
  const stime = performance.now();
  const acc = await getSpcPartners(nodes);
  const a = acc[0];
  const b = acc[1];

  const spc = new nodes[0].eth.Contract(spcAbi, spcAddress[0]);

  console.log("initiating channel...");
  const chInit = await spc.methods.initiateChannel(b).send({
    from: a,
    gasLimit: 400000,
    gasPrice: 20000000000,
  });
  const init_time = performance.now();
  console.log("channel initiated");

  const chId = chInit.events.channelInitiation.returnValues.channelId;

  console.log("user 1 funding..");
  const fund1 = spc.methods.fundChannel(chId, a).send({
    from: a,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: FUND_VALUE,
  });

  console.log("user 2 funding..");
  const fund2 = spc.methods.fundChannel(chId, b).send({
    from: b,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: FUND_VALUE,
  });

  await fund1;
  await fund2;
  const fund_time = performance.now();
  
  const init_duration = (init_time - stime) / 1000;
  const fund_duration = (fund_time - init_time) / 1000;
  const total_duration = (fund_time - stime) / 1000;
  log(chalk.green(`spc init time: ${init_duration} seconds`));
  log(chalk.green(`spc self funding time: ${fund_duration} seconds`));
  log(chalk.greenBright(`spc final funding time: ${total_duration} seconds`));
}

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
    const path = Buffer.from((RLP.encode(txIndex)));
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

async function getXpcPartners(nodes) {
  const partners = [[], []];
  const accounts1 = await nodes[0].eth.getAccounts();
  const accounts2 = await nodes[1].eth.getAccounts();

  partners[0] = [accounts1[0], accounts2[1]]; // a1, a2
  partners[1] = [accounts1[1], accounts2[0]]; // b1, b2
  return partners;
}

async function waitForBlockHeaderAndVerify(verifier, partner, chId, ethrelay, xpc, proof) {
  let numWaitSecs = 0;
  let blockNumber = 0;
  while(blockNumber == 0) {
    // console.log("Waiting for the header to arrive..");
    if(numWaitSecs > 60) {
      log(chalk.red("Remote block not available in the ethrelay even after waiting for 1 minute.."));
      return;
    }
    const data = await ethrelay.methods.getHeader(proof.blockHash).call();
    blockNumber = data.blockNumber;
    if(blockNumber != 0) console.log('found:', blockNumber);
    if(blockNumber == 0) await setTimeout(1000); // wait for 1 second before polling again
    numWaitSecs++;
  }

  console.log("user verifying..");
  const fundveri = xpc.methods.verifyFunding(
    chId, partner, FUND_VALUE, 2, proof.rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes
  ).send({
    from: verifier,
    value: 2,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  })

  return fundveri;
}

async function playXpcChannel() {
  log(chalk.bgGrey.white.bold(" TESTING XPC "));
  const stime = performance.now();
  const acc = await getXpcPartners(nodes);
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
  let init1 = xpc[0].methods.initiateChannel(
    a1, a2, b1, b2, a2, b1, chId
  ).send({
    from: a1,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  console.log(`user 2 initiating channel:${chId}..`);
  let init2 = xpc[1].methods.initiateChannel(
    a1, a2, b1, b2, a2, b1, chId
  ).send({
    from: b2,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  }).on("error", (error, rcpt) => {
    console.log(error);
  });

  init1 = await init1;
  console.log("user 1 initiated");
  const initGasUsed1 = init1.gasUsed;

  init2 = await init2;
  console.log("user 2 initiated");
  const initGasUsed2 = init2.gasUsed;

  const init_time = performance.now(); // time at which init completed for both chain

  const fundHash = [];

  console.log("user 1 funding..");
  let fund1 = xpc[0].methods.fundChannel(chId).send({
    from: a1,
    value: FUND_VALUE,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  console.log("user 2 funding..");
  let fund2 = xpc[1].methods.fundChannel(chId).send({
    from: b2,
    value: FUND_VALUE,
    gasLimit: 1000000,
    gasPrice: 20000000000,
  });

  fund1 = await fund1;
  const fundhash1 = fund1.transactionHash;
  console.log('user 1 funded on his chain : '+ fundhash1);
  const fundGasUsed1 = fund1.gasUsed;

  fund2 = await fund2;
  const fundhash2 = fund2.transactionHash;
  console.log('user 2 funded on his chain : '+ fundhash2);
  const fundGasUsed2 = fund2.gasUsed;

  const fund_time = performance.now(); // time at which funding completed for both chain

  const fundproof1 = await buildProof(fundhash1, nodes[0]);
  const fundproof2 = await buildProof(fundhash2, nodes[1]);

  console.log("user 1 Waiting for fundhash2 header..");
  let fundveri1 = waitForBlockHeaderAndVerify(a1, b2, chId, ethrelay[0], xpc[0], fundproof2);

  console.log("user 2 waiting for fundhash1 header..");
  let fundveri2 = waitForBlockHeaderAndVerify(b2, a1, chId, ethrelay[1], xpc[1], fundproof1);

  fundveri1 = await fundveri1;
  console.log("status from network-0:", fundveri1.events.fundingVerification.returnValues);
  fundveri2 = await fundveri2;
  console.log("status from network-1:", fundveri2.events.fundingVerification.returnValues);
  const verify_time = performance.now(); // time at which verification compconsted for both chain

  const veriGasUsed1 = fundveri1.gasUsed;
  const veriGasUsed2 = fundveri2.gasUsed;

  log(chalk.green(`ccpc init gas: ${initGasUsed1}, ${initGasUsed2}`));
  log(chalk.green(`ccpc fund gas: ${fundGasUsed1}, ${fundGasUsed2}`));
  log(chalk.green(`ccpc verification gas: ${veriGasUsed1}, ${veriGasUsed2}`));
  const totalGas1 = initGasUsed1 + fundGasUsed1 + veriGasUsed1;
  const totalGas2 = initGasUsed2 + fundGasUsed2 + veriGasUsed2;
  log(chalk.greenBright(`ccpc total gas for setup: ${totalGas1}, ${totalGas2}`));
  log(chalk.green(`-----------------------------`));

  const init_duration = (init_time - stime) / 1000;
  const fund_duration = (fund_time - init_time) / 1000;
  const verify_duration = (verify_time - fund_time) / 1000;
  const total_duration = (verify_time - stime) / 1000;
  log(chalk.green(`ccpc init time: ${init_duration} seconds`));
  log(chalk.green(`ccpc self funding time: ${fund_duration} seconds`));
  log(chalk.green(`ccpc verification time: ${verify_duration} seconds`));
  log(chalk.greenBright(`ccpc final funding time: ${total_duration} seconds`));
}

async function playSigVeri() {
  
}

async function main() {
  
  await playXpcChannel();
  // await playSpcChannel();
}


main().then(() => {
  console.log("script complete!");
});