const Web3 = require('web3');
const { createRLPHeader, createRLPTransaction } = require('./utils');
const RLP = require('rlp');
const { arrToBufArr, toBuffer } = require('ethereumjs-util');

const Trie = require('merkle-patricia-tree').BaseTrie;

const ETH_RELAY_ABI = require("./abi/ethrelay.json");


const NODE_URL = [];

NODE_URL[0] = "http://127.0.0.1:7545";
NODE_URL[1] = "http://127.0.0.1:6545";

const node = [];

for(let i=0; i<=1; i++) {
  node[i] = new Web3(NODE_URL[i]);
  // console.log(`Connected to Node-${i}: ` + NODE_URL[i]);
}

// trying to fetch a transaction from Block 400 from Ganache One
// and achieve verification on Ganache Two

const ethRelayAddress = [];

ethRelayAddress[0] = "0x2753Ae741E5dd612Ebe17F890bCf3B931667978B"; // one with port 7545 (considers genesis[1] as remote genesis) 
ethRelayAddress[1] = "0xe5aa80dBCd9Fc181e1795e859AD471A686aee3D6"; // one with port 6545 (considers genesis[0] as remote genesis)

const ethrelay = [];

ethrelay[0] = new node[0].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[0]);
ethrelay[1] = new node[1].eth.Contract(ETH_RELAY_ABI, ethRelayAddress[1]);

// transaction which we want to verify


async function buildProof(txHash, node) {
  // console.log('proving for: ' + txHash);
  const tx = await node.eth.getTransaction(txHash);
  const block = await node.eth.getBlock(tx.blockNumber);

  var trie = new Trie();
  const txns = block.transactions; // all transaction hashes in this block
  for(let i=0; i<txns.length; i++) {
    const currTxn = await node.eth.getTransaction(txns[i]);
    const rlpEncodedTxn = createRLPTransaction(currTxn);
    const txReceipt = await node.eth.getTransactionReceipt(txns[i]);
    const txIndex = txReceipt.transactionIndex;
    const path = toBuffer((RLP.encode(txIndex)));
    await trie.put(path, rlpEncodedTxn);
  }
  // console.log(txns); // list of RLPEncoded transactions
  // console.log('root in block:',trie.root.toString('hex'));
  // console.log('calculated root:', trie.root.toString('hex'));

  const txReceipt = await node.eth.getTransactionReceipt(txHash);

  const rlpHeader = createRLPHeader(block);
  
  let rlpTxn = createRLPTransaction(tx);
  let path = toBuffer((RLP.encode(txReceipt.transactionIndex)));
  let nodes = await Trie.createProof(trie, toBuffer(RLP.encode(0)));
  nodes = arrToBufArr(RLP.encode(nodes));

  // console.log('------------');

  // console.log(rlpHeader);

  rlpTxn = "0x" + rlpTxn.toString('hex'); // value
  path = "0x" + path.toString('hex'); // value
  nodes = "0x" + nodes.toString('hex'); // value

  // console.log(rlpTxn);
  // console.log(path);
  // console.log(nodes);

  return {
    rlpTxn,
    path,
    nodes
  };
}

async function verifyTransaction(txHash, node, proof, ethrelay, verifier) {
  const tx = await node.eth.getTransaction(txHash);
  // if(!tx) return false;
  const block = await node.eth.getBlock(tx.blockNumber);
  const rlpHeader = createRLPHeader(block);

  let estimatedGas;
  estimatedGas = await ethrelay.methods.verifyTransaction(2, rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes)
                      .estimateGas({ from: verifier, gasPrice:20000000000, value: 2 });

  console.log(estimatedGas);
  
  const txnOptions = {
    from: verifier,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
    value: 2
  };

  const rcpt = await ethrelay.methods.verifyTransaction(2, rlpHeader, 0, proof.rlpTxn, proof.path, proof.nodes).send(txnOptions);
  console.log(rcpt.events.VerifyTransaction.returnValues);
  return rcpt.events.VerifyTransaction;
}

const txHash = "0xcabb91e09d0181dc1abb82e65d761bc5d94539c6e04b93f56b7f32687b9dcaff";
const verifier = "0x92CC1179F131b083D39B30D6d120aA8694214643"; // the account that wants to verify

const rlpTxn = "0xf8920d8504a817c80082bd6794ee169dbf6ed74ff28fc517c9c90d8b3e534c420c880de0b6b3a7640000a4e2d002d90000000000000000000000000000000000000000000000000000000000000000820a96a038207d9be2b56a10969fd9f1f2f52b18a09fbbcdfe50c1384cf2686bde8ef22aa0135d122e0b092704b7d0f3111c0b87dfd7af022aec0adf349c1718bd01f60b4d";

async function testRlpOnContract(rlpTxn, ethrelay) {
  const res = await ethrelay.methods.checkTxnContent(rlpTxn).call();
  console.log(res);


}

async function main() {
  // await testRlpOnContract(rlpTxn, ethrelay[0]);
}

main().then(data => {
  console.log("\n");
});

const inputd = "0xe2d002d90000000000000000000000000000000000000000000000000000000000000000";

const myabi = ["uint"];
const decoded = node[0].eth.abi.decodeParameters(myabi, inputd.slice(10)); // Or (11), not sure
console.log(decoded);