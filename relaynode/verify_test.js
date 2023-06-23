const Web3 = require('web3');
const { createRLPHeader, createRLPTransaction } = require('./utils');
const RLP = require('rlp');
const { arrToBufArr, toBuffer } = require('ethereumjs-util');

const Trie = require('merkle-patricia-tree').BaseTrie;

const ETH_RELAY_ABI = require("../deployment/abi/ethrelay.json");
const XPC_ABI = require("../deployment/abi/xpc.json");
const addresses = require('../deployment/contract_addresses.json');

const NODE_URL = [];

NODE_URL[0] = "http://127.0.0.1:7545";
NODE_URL[1] = "http://127.0.0.1:6545";

const node = [];

async function connectNodes() {
  for(let i=0; i<=1; i++) {
    node[i] = new Web3(NODE_URL[i]);
  }
}

const ethRelayAddress = addresses.ethrelay;
const xpcAddresses = addresses.xpc;

const ethrelay = [];
const xpc = [];

async function loadAddresses() {
  ethrelay[0] = new node[0].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[0]);
  ethrelay[1] = new node[1].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[1]);

  xpc[0] = new node[0].eth.Contract(XPC_ABI, xpcAddresses[0]);
  xpc[1] = new node[1].eth.Contract(XPC_ABI, xpcAddresses[1]);
}

async function buildProof(txHash, web3) {
  // console.log('proving for: ' + txHash);
  const tx = await web3.eth.getTransaction(txHash);
  const block = await web3.eth.getBlock(tx.blockNumber);

  var trie = new Trie();
  const txns = block.transactions; // all transaction hashes in this block
  for(let i=0; i<txns.length; i++) {
    const currTxn = await web3.eth.getTransaction(txns[i]);
    const rlpEncodedTxn = createRLPTransaction(currTxn);
    const txReceipt = await web3.eth.getTransactionReceipt(txns[i]);
    const txIndex = txReceipt.transactionIndex;
    const path = toBuffer((RLP.encode(i)));
    await trie.put(path, rlpEncodedTxn);
  }
  console.log('root in block:',trie.root.toString('hex'));
  console.log('calculated root:', trie.root.toString('hex'));

  const txReceipt = await web3.eth.getTransactionReceipt(txHash);

  const rlpHeader = createRLPHeader(block);
  
  let rlpTxn = createRLPTransaction(tx);
  let path = toBuffer((RLP.encode(txReceipt.transactionIndex)));
  let nodes = await Trie.createProof(trie, toBuffer(RLP.encode(txReceipt.transactionIndex)));
  nodes = arrToBufArr(RLP.encode(nodes));

  // console.log('------------');

  // console.log(rlpHeader);

  rlpTxn = "0x" + rlpTxn.toString('hex'); // value
  path = "0x" + path.toString('hex'); // value
  nodes = "0x" + nodes.toString('hex'); // value


  return {
    rlpTxn,
    path,
    nodes
  };
}

async function verifyTransaction(txHash, node, proof, ethrelay, verifier) {
  const tx = await node.eth.getTransaction(txHash);
  const block = await node.eth.getBlock(tx.blockNumber);
  const rlpHeader = createRLPHeader(block);
  // let estimatedGas;
  // estimatedGas = await ethrelay.methods.verifyTransaction(2, rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes)
  //                     .estimateGas({ from: verifier, gasPrice:20000000000, value: 2 });
  // console.log(estimatedGas);
  
  const txnOptions = {
    from: verifier,
    gas: 1000000,
    gasPrice: 20000000000,
    value: 2
  };

  const rcpt = await ethrelay.methods.verifyTransaction(2, rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes).send(txnOptions);
  console.log(rcpt);
  console.log(rcpt.events.VerifyTransaction.returnValues);
  return rcpt.events.VerifyTransaction;
}

async function testRlpOnContract(rlpTxn, xpc) {
  const res = await xpc.methods.checkTxnContent(rlpTxn).call();
  console.log(res);

}

// uint channelId,
// address partnerAddress,
// uint amount,
// uint feeInWei,
// bytes memory rlpHeader,
// uint8 noOfConfirmations,
// bytes memory rlpEncodedTx,
// bytes memory path,
// bytes memory rlpEncodedNodes
async function verifyFundingTest(cid, padr, val, header, proof, xpc, verifier) {
  const txnOptions = {
    from: verifier,
    gasLimit: 4000000,
    gasPrice: 20000000000,
    value: 2,
  };
  const rcpt = await xpc.methods.verifyFunding(cid, padr, val, 2, header, 0, proof.rlpTxn, proof.path, proof.nodes)
  .send(txnOptions).on("error", err => {
    console.log(err);
  });
  console.log(rcpt);
}


async function main() {
  await connectNodes();
  await loadAddresses();

  const verifier = "0x02811706838559212843E0EA3832dAd364120524";
  let txHash = "0x0e414dc466aaf78c5c4fb86a9bafbf5927a4a9e778793fbd19c97d0718329039";
  proof = await buildProof(txHash, node[1]);
  console.log(proof);
  verifyTransaction(txHash, node[1], proof, ethrelay[0], verifier);

  // const value = "1900000000000000";
  // const header = "0xf901f8a03f666994d28500455288f7425996b0df02390ed2b07d3e0fd77887b4ebb37caba01dcc4de8dec75d7aab85b567b6ccd41ad312451b948a7413f0a142fd40d49347940000000000000000000000000000000000000000a02d642ed9f40a366776e078e9e3bdcb17d31e58c9531de82426258c4e893fc273a04f412dfd46e0bd9aa1784c329eaeb9aa67adb3495663751ef974417edd6024d6a025b46ba12d6525b563b05d3eed25cfbf868eaa9c586ffdd679171ebf4154aa32b90100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000182014c836691b782bbd7846495681880a00000000000000000000000000000000000000000000000000000000000000000880000000000000000";
  // const channelId = 0;
  // const partnerAddress = "0xd21dff17854b3396712c4d82f98d64d33ea4fd3a";
  // const blockHash = "0x7c2a5fa163dfae6c1ddf8adcd097a55180d94d610a8045d2d8943af12d3c21ac";
  // const proof = {
  //   "rlpTxn": "0xf891078504a817c80082bbd794c967a030fbc5b5cfd97edbbd2147f936dc5d5e018706c00a3912c000a4e2d002d90000000000000000000000000000000000000000000000000000000000000000820a95a0cd5723dda1c7d4e2df4089500a4eff36625ca676be224fd7b0bb3f5291067660a01908d3b49891dd2c00cd28ea4ba254803f08c2722c9629e95a6b6abf7e537f93",
  //   "path": "0x80",
  //   "nodes": "0xf89cb89af898822080b893f891078504a817c80082bbd794c967a030fbc5b5cfd97edbbd2147f936dc5d5e018706c00a3912c000a4e2d002d90000000000000000000000000000000000000000000000000000000000000000820a95a0cd5723dda1c7d4e2df4089500a4eff36625ca676be224fd7b0bb3f5291067660a01908d3b49891dd2c00cd28ea4ba254803f08c2722c9629e95a6b6abf7e537f93"
  // };
  // const verifier = "0x850931c653f36ae58cd6a8543797ae95e04d5333";

  // verifyFundingTest(channelId, partnerAddress, value, header, proof, xpc[1], verifier);

}

main().then(data => {

});
