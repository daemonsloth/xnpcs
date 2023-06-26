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
const sigveriAbi = require('./abi/signverification.json');

const spcAddress = storedAddresses.spc;
const xpcAddress = storedAddresses.xpc;
const ethrelayAddress = storedAddresses.ethrelay;
const sigveriAddress = storedAddresses.sigveri;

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
  
  const initGasUsed = chInit.gasUsed;
  const chId = chInit.events.channelInitiation.returnValues.channelId;
  
  const sk1 = nodes[0].eth.accounts.create();
  const sk2 = nodes[1].eth.accounts.create();

  console.log("user 1 funding..");
  let fund1 = spc.methods.fundChannel(chId, sk1.address).send({
    from: a,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: FUND_VALUE,
  });

  console.log("user 2 funding..");
  let fund2 = spc.methods.fundChannel(chId, sk2.address).send({
    from: b,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: FUND_VALUE,
  });

  fund1 = await fund1;
  fund2 = await fund2;
  const fund_time = performance.now();
  const fund1gasUsed = fund1.gasUsed;
  const fund2gasUsed = fund2.gasUsed;
  
  console.log("users performing offchain transactions..");
  const a_bal = FUND_VALUE;
  const b_bal = FUND_VALUE;
  const nonce = 20;

  const sigveri = new nodes[0].eth.Contract(sigveriAbi, sigveriAddress[0]);

  const bpHash = await sigveri.methods
    .getMessageHash(chId, a_bal, b_bal, nonce)
    .call();

  const signature = [];
  signature[0] = nodes[0].eth.accounts.sign(bpHash, sk1.privateKey).signature;
  signature[1] = nodes[1].eth.accounts.sign(bpHash, sk2.privateKey).signature;

  await setTimeout(Math.random()*20000); // to simulate any random time during off-chain transactions

  const withdraw_start = performance.now();

  console.log("user 1 initiating withdrawal..");
  const initWithdrawRcpt = await spc.methods
    .initiateChannelWithdraw(chId, a_bal, b_bal, nonce, signature[1])
    .send({
      from: a,
      gasLimit: 1000000,
      gasPrice: 20000000000
    });

  const init_withdraw_time = performance.now();
  const initWithdrawGasUsed = initWithdrawRcpt.gasUsed;

  console.log("withdrawal initiated, user 2 approving withdrawal");

  const updateWithdrawRcpt = await spc.methods
    .updateWithdraw(chId, a_bal, b_bal, nonce, signature[0])
    .send({
      from: b,
      gasLimit: 1000000,
      gasPrice: 20000000000
    });
  
  const validate_withdraw_time = performance.now();
  const validateWithdrawGasUsed = updateWithdrawRcpt.gasUsed;

  log(chalk.green(`----------CHANNEL CREATION GAS---------`));

  log(chalk.green(`spc init gas: ${initGasUsed}`));
  log(chalk.green(`spc fund gas: ${fund1gasUsed}, ${fund2gasUsed} =avg ${(fund1gasUsed + fund2gasUsed)/2}`));
  const totalFundingGas1 = initGasUsed + fund1gasUsed;
  const totalFundingGas2 = initGasUsed + fund2gasUsed;
  log(chalk.greenBright(`spc total gas for setup: ${totalFundingGas1}, ${totalFundingGas2} =avg ${(totalFundingGas1 + totalFundingGas2)/2}`));
  
  log(chalk.green(`----------CHANNEL CREATION TIME---------`));

  const init_duration = (init_time - stime) / 1000;
  const fund_duration = (fund_time - init_time) / 1000;
  const total_duration = (fund_time - stime) / 1000;
  log(chalk.green(`spc init time: ${init_duration} seconds`));
  log(chalk.green(`spc self funding time: ${fund_duration} seconds`));
  log(chalk.greenBright(`spc total funding time: ${total_duration} seconds`));

  log(chalk.yellow(`----------CHANNEL CLOSING GAS-----------`));
  
  log(chalk.yellow(`spc propose gas: ${initWithdrawGasUsed}`));
  log(chalk.yellow(`spc validate gas: ${validateWithdrawGasUsed}`));
  const totalWithdrawGas = initWithdrawGasUsed + validateWithdrawGasUsed;
  log(chalk.yellowBright(`spc total gas for closing: ${totalWithdrawGas}`));
  
  log(chalk.yellow(`-----------CHANNEL CLOSING TIME------------`));

  const propose_duration = (init_withdraw_time - withdraw_start) / 1000;
  const validate_duration = (validate_withdraw_time - init_withdraw_time) / 1000;
  const total_withdraw_duration = (validate_withdraw_time - withdraw_start) / 1000;
  log(chalk.yellow(`spc propose time: ${propose_duration} seconds`));
  log(chalk.yellow(`spc validate time: ${validate_duration} seconds`));
  log(chalk.yellowBright(`spc total withdrawal time: ${total_withdraw_duration} seconds`));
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

  const signer_keypair1 = nodes[0].eth.accounts.create();
  const signer_keypair2 = nodes[1].eth.accounts.create();

  partners[0] = [accounts1[0], signer_keypair1.address]; // a1, a2
  partners[1] = [signer_keypair2.address, accounts2[0]]; // b1, b2
  return {
    partners: partners,
    signerKeys : [
      signer_keypair1.privateKey,
      signer_keypair2.privateKey
    ]
  };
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

  console.log("user verifying funding..");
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

async function waitForProposeWithdrawBlockAndPartialConfirm(sender, chId, ethrelay, xpc, proof) {
  let numWaitSecs = 0;
  let blockNumber = 0;
  while(blockNumber == 0) {
    if(numWaitSecs > 120) {
      log(chalk.red("Remote block not available in the ethrelay even after waiting for 2 minutes.."));
      return;
    }
    const data = await ethrelay.methods.getHeader(proof.blockHash).call();
    blockNumber = data.blockNumber;
    if(blockNumber != 0) console.log('found:', blockNumber);
    if(blockNumber == 0) await setTimeout(1000); // wait for 1 second before polling again
    numWaitSecs++;
  }

  console.log("user verifying propose withdraw..");
  const partialConfirmRcpt = await xpc.methods
  .partialConfirmWithdraw(chId, 2, proof.rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes)
  .send({
    from: sender,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: 2
  });
  return partialConfirmRcpt;
}

async function waitForProposeWithdrawBlockAndFinalConfirm(sender, chId, ethrelay, xpc, proof) {
  let numWaitSecs = 0;
  let blockNumber = 0;
  while(blockNumber == 0) {
    if(numWaitSecs > 120) {
      log(chalk.red("Remote block not available in the ethrelay even after waiting for 2 minutes.."));
      return;
    }
    const data = await ethrelay.methods.getHeader(proof.blockHash).call();
    blockNumber = data.blockNumber;
    if(blockNumber != 0) console.log('found:', blockNumber);
    if(blockNumber == 0) await setTimeout(1000); // wait for 1 second before polling again
    numWaitSecs++;
  }

  console.log("user verifying partial confirm..");
  const confirmRcpt = await xpc.methods
  .confirmWithdraw(2, proof.rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes, chId)
  .send({
    from: sender,
    gasLimit: 1000000,
    gasPrice: 20000000000,
    value: 2
  });
  return confirmRcpt;
}

async function playXpcChannel() {
  log(chalk.bgGrey.white.bold(" TESTING XPC "));
  const stime = performance.now();
  const accObj = await getXpcPartners(nodes);
  const acc = accObj.partners;
  const a1 = acc[0][0];
  const a2 = acc[0][1];
  const b1 = acc[1][0];
  const b2 = acc[1][1];
  const sk = accObj.signerKeys;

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

  // channel is now funded.. can move to withdrawal
  console.log("users performing offchain transactions..");
  const a1b = FUND_VALUE;
  const a2b = 0;
  const b1b = 0;
  const b2b = FUND_VALUE;
  const nonce = 20;

  const sigveri = new nodes[0].eth.Contract(sigveriAbi, sigveriAddress[0]); // this is common for both

  const bpHash = await sigveri.methods
    .getMessageHashXpc(chId, a1b, a2b, b1b, b2b, nonce)
    .call();

  const signature = [];
  signature[0] = nodes[0].eth.accounts.sign(bpHash, sk[0]).signature;
  signature[1] = nodes[1].eth.accounts.sign(bpHash, sk[1]).signature;

  await setTimeout(Math.random()*20000); // to simulate any random time during off-chain transactions

  const withdraw_start = performance.now();
  
  console.log("user 1 proposes withdrawal..");
  let proposeWithdraw1Rcpt = xpc[0].methods
    .proposeWithdraw(chId, a1b, a2b, b1b, b2b, nonce, signature[1])
    .send({
      from: a1,
      gasLimit: 1000000,
      gasPrice: 20000000000,
    });

  console.log("user 2 proposes withdrawal..");
  let proposeWithdraw2Rcpt = xpc[1].methods
    .proposeWithdraw(chId, a1b, a2b, b1b, b2b, nonce, signature[0])
    .send({
      from: b2,
      gasLimit: 1000000,
      gasPrice: 20000000000,
    });
  
  proposeWithdraw1Rcpt = await proposeWithdraw1Rcpt;
  console.log("propose withdraw complete for user1");
  proposeWithdraw2Rcpt = await proposeWithdraw2Rcpt;
  console.log("propose withdraw complete for user2");
  
  const propose_time = performance.now();
  const proposeGasUsed1 = proposeWithdraw1Rcpt.gasUsed;
  const proposeGasUsed2 = proposeWithdraw2Rcpt.gasUsed;

  const proposeProof1 = await buildProof(proposeWithdraw1Rcpt.transactionHash, nodes[0]);
  let partialConf2Rcpt = waitForProposeWithdrawBlockAndPartialConfirm(b2, chId, ethrelay[1], xpc[1], proposeProof1);
  
  const proposeProof2 = await buildProof(proposeWithdraw2Rcpt.transactionHash, nodes[1]);
  let partialConf1Rcpt = waitForProposeWithdrawBlockAndPartialConfirm(a1, chId, ethrelay[0], xpc[0], proposeProof2);

  partialConf1Rcpt = await partialConf1Rcpt;
  console.log("partial confirm complete for user1");
  partialConf2Rcpt = await partialConf2Rcpt;
  console.log("partial confirm complete for user1");

  const partial_confirm_time = performance.now();
  const partialConfrimGasUsed1 = partialConf1Rcpt.gasUsed;
  const partialConfrimGasUsed2 = partialConf2Rcpt.gasUsed;

  console.log("user 2 starting final confirm");
  const partialConfProof1 = await buildProof(partialConf1Rcpt.transactionHash, nodes[0]);
  let finalConf2Rcpt = waitForProposeWithdrawBlockAndFinalConfirm(b2, chId, ethrelay[1], xpc[1], partialConfProof1);
  
  console.log("user 1 starting final confirm");
  const partialConfProof2 = await buildProof(partialConf2Rcpt.transactionHash, nodes[1]);
  let finalConf1Rcpt = waitForProposeWithdrawBlockAndFinalConfirm(a1, chId, ethrelay[0], xpc[0], partialConfProof2);

  finalConf1Rcpt = await finalConf1Rcpt;
  console.log("withdrawal complete for user 1!");

  finalConf2Rcpt = await finalConf2Rcpt;
  console.log("withdrawal complete for user 2!");
    
  const confirm_time = performance.now();
  const confrimGasUsed1 = finalConf1Rcpt.gasUsed;
  const confrimGasUsed2 = finalConf2Rcpt.gasUsed;

  log(chalk.green(`-----------CHANNEL CREATION GAS-----------`));

  log(chalk.green(`ccpc init gas: ${initGasUsed1}, ${initGasUsed2} =avg ${(initGasUsed1 + initGasUsed2)/2}`));
  log(chalk.green(`ccpc fund gas: ${fundGasUsed1}, ${fundGasUsed2} =avg ${(fundGasUsed1 + fundGasUsed2)/2}`));
  log(chalk.green(`ccpc verification gas: ${veriGasUsed1}, ${veriGasUsed2} =avg ${(veriGasUsed1 + veriGasUsed2)/2}`));
  const totalFundingGas1 = initGasUsed1 + fundGasUsed1 + veriGasUsed1;
  const totalFundingGas2 = initGasUsed2 + fundGasUsed2 + veriGasUsed2;
  log(chalk.greenBright(`ccpc total gas for setup: ${totalFundingGas1}, ${totalFundingGas2} =avg ${(totalFundingGas1 + totalFundingGas2)/2}`));
  
  log(chalk.green(`-----------CHANNEL CREATION TIME-----------`));

  const init_duration = (init_time - stime) / 1000;
  const fund_duration = (fund_time - init_time) / 1000;
  const verify_duration = (verify_time - fund_time) / 1000;
  const total_funding_duration = (verify_time - stime) / 1000;
  log(chalk.green(`ccpc init time: ${init_duration} seconds`));
  log(chalk.green(`ccpc self funding time: ${fund_duration} seconds`));
  log(chalk.green(`ccpc verification time: ${verify_duration} seconds`));
  log(chalk.greenBright(`ccpc total funding time: ${total_funding_duration} seconds`));

  log(chalk.yellow(`-----------CHANNEL CLOSING GAS------------`));

  log(chalk.yellow(`ccpc propose withdraw gas: ${proposeGasUsed1}, ${proposeGasUsed2} =avg ${(proposeGasUsed1 + proposeGasUsed2)/2}`));
  log(chalk.yellow(`ccpc partial confirm gas: ${partialConfrimGasUsed1}, ${partialConfrimGasUsed2} =avg ${(partialConfrimGasUsed1 + partialConfrimGasUsed2)/2}`));
  log(chalk.yellow(`ccpc final confirm gas: ${confrimGasUsed1}, ${confrimGasUsed2} =avg ${(confrimGasUsed1 + confrimGasUsed2)/2}`));
  const totalWithdrawGas1 = proposeGasUsed1 + partialConfrimGasUsed1 + confrimGasUsed1;
  const totalWithdrawGas2 = proposeGasUsed2 + partialConfrimGasUsed2 + confrimGasUsed2;
  log(chalk.yellowBright(`ccpc total gas for closing: ${totalWithdrawGas1}, ${totalWithdrawGas2} =avg ${(totalWithdrawGas1 + totalWithdrawGas2)/2}`));
  
  log(chalk.yellow(`-----------CHANNEL CLOSING TIME----------`));

  const propose_duration = (propose_time - withdraw_start) / 1000;
  const partial_cnf_duration = (partial_confirm_time - propose_time) / 1000;
  const cnf_duration = (confirm_time - partial_confirm_time) / 1000;
  const total_withdraw_duration = (confirm_time - withdraw_start) / 1000;
  log(chalk.yellow(`ccpc propose withdraw time: ${propose_duration} seconds`));
  log(chalk.yellow(`ccpc partial confirm time: ${partial_cnf_duration} seconds`));
  log(chalk.yellow(`ccpc final confirm time: ${cnf_duration} seconds`));
  log(chalk.yellowBright(`ccpc total withdraw time: ${total_withdraw_duration} seconds`));
}

async function main() {
  const args = process.argv;
  if(args[2] == "xpc") await playXpcChannel();
  else if(args[2] == "spc") await playSpcChannel();
  else await playXpcChannel();
}


main().then(() => {
  console.log("script complete!");
});