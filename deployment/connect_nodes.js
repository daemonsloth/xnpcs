const Web3 = require('web3');
const config = require("./init_config.json");
const chalk  = require('chalk');

const node = [];

for(let i=0; i<=1; i++) {
  node[i] = new Web3(config.address[i]);
  console.log(`Connected to Node-${i}: ` + chalk.green(config.address[i]));
}

exports.node = node;