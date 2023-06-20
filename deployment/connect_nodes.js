const { Web3 } = require('web3');
const networkConfig = require("./networkConfig.json");

const node = [];

for(let i=0; i<=1; i++) {
  node[i] = new Web3(networkConfig.address[i]);
  console.log(`Connected to Node-${i}: ` + networkConfig.address[i]);
}

exports.node = node;