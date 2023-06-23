const { instantiateContract } = require('./contract_compiler');
const fs = require('fs');
const chalk  = require('chalk');
const log = console.log;

function saveContractToFile(contract, name) {
  let abi = JSON.stringify(contract.abi, null, 2);
  if (!fs.existsSync('./abi')) {
    fs.mkdirSync('./abi', { recursive: true});
  }
  if (!fs.existsSync('./bytecode')) {
    fs.mkdirSync('./bytecode', { recursive: true});
  }
  fs.writeFile(`./abi/${name}.json`, abi, (err) => {
    if (err) throw err;
  }); // write to this directory
  fs.writeFile(`../client/abi/${name}.json`, abi, (err) => {
    if (err) throw err;
  }); // write to another directory for xpc client
  fs.writeFile(`./bytecode/${name}`, contract.bytecode, (err) => {
    if (err) throw err;
  });
}

function compileContract(path, baseName) {
  const compiledContract = instantiateContract(path, baseName);
  saveContractToFile(compiledContract, baseName.toLowerCase());
  log(chalk.cyan(`${baseName} contract compiled.`));
  return compiledContract;
}

async function deployContract(node, deployer, compiled, args) {
  const contract = new node.eth.Contract(compiled.abi);
  const deploymentData = {
    data: compiled.bytecode
  };
  if(args) deploymentData.arguments = args;
  let estimatedGas = await contract.deploy(deploymentData).estimateGas({ from: deployer, gasPrice:20000000000 });
  estimatedGas = parseInt(estimatedGas);
  const rcpt = await contract.deploy(deploymentData).send({from: deployer, gas: estimatedGas, gasPrice:20000000000}).on('error', (err) => {
    log(err);
  });
  return rcpt._address;
}

function saveAddressesToFile(addresses) {
  fs.writeFile(`contract_addresses.json`, JSON.stringify(addresses, null, 2), (err) => {
    if (err) throw err;
  });
  fs.writeFile(`../client/contract_addresses.json`, JSON.stringify(addresses, null, 2), (err) => {
    if (err) throw err;
  });
}

async function getDeployers(nodes) {
  let accounts;
  const deployers = [];
  accounts = await nodes[0].eth.getAccounts();
  deployers[0] = accounts[accounts.length-1];
  accounts = await nodes[1].eth.getAccounts();
  deployers[1] = accounts[accounts.length-1];
  return deployers;
}

module.exports = {
  saveContractToFile,
  compileContract,
  deployContract,
  getDeployers,
  saveAddressesToFile
};