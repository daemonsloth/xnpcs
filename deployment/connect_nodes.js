const Web3 = require('web3');
const config = require("./config.json");
const chalk  = require('chalk');

const nodes = [];

for(let i=0; i<=1; i++) {
  nodes[i] = new Web3(config.addresses[i]);
  console.log(`Connected to Node-${i}: ` + chalk.green(config.addresses[i]));
}

exports.nodes = nodes;