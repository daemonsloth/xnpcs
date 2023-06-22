const { instantiateContract } = require('./contract_compiler');
const { node } = require('./connect_nodes');
const chalk  = require('chalk');
const config = require("./init_config.json");
const { createRLPHeader } = require('../relaynode/utils');
const fs = require('fs');
const storedAddresses = require("./contract_address.json");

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
  });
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

function compileAllContracts() {
  log(chalk.yellow('Compiling all contracts..'));

  const ethash = compileContract('../contracts/ethrelay/Ethash.sol', 'Ethash');
  const ethrelay = compileContract('../contracts/ethrelay/Ethrelay.sol', 'Ethrelay');
  const xpc = compileContract('../contracts/xpc.sol', 'xpc');
  
  log(chalk.yellow('-----------------------------------------------------------------'));
  
  return {
    ethash,
    ethrelay,
    xpc
  };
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

async function deployXpc() {
  log(chalk.white.bgGray.bold(' XPC Only Deployment Script Running '));
  log(chalk.yellow('Compiling xpc contract..'));
  const xpcCompiled = compileContract('../contracts/xpc.sol', 'xpc');

  let accounts;
  const deployer = [];
  accounts = await node[0].eth.getAccounts();
  deployer[0] = accounts[accounts.length-1];
  accounts = await node[1].eth.getAccounts();
  deployer[1] = accounts[accounts.length-1];

  const ethrelayAddress = storedAddresses.ethrelay;

  const xpcAddress = [];
  xpcAddress[0] = await deployContract(node[0], deployer[0], xpcCompiled, [ethrelayAddress[0]]);
  log(chalk.yellow.bold('XPC Deployed on Network-0: ') + chalk.greenBright(xpcAddress[0]));
  
  xpcAddress[1] = await deployContract(node[1], deployer[1], xpcCompiled, [ethrelayAddress[1]]);
  log(chalk.yellow.bold('XPC Deployed on Network-1: ') + chalk.greenBright(xpcAddress[1]));

  const xpc = [];
  xpc[0] = new node[0].eth.Contract(xpcCompiled.abi, xpcAddress[0]);
  xpc[1] = new node[1].eth.Contract(xpcCompiled.abi, xpcAddress[1]);

  let estimatedGas = await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1])
                          .estimateGas({ from: deployer[0], gasPrice:20000000000 });
  let txnOptions = {
    from: deployer[0],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-0'));
  
  estimatedGas = await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0])
                          .estimateGas({ from: deployer[1], gasPrice:20000000000 });
  txnOptions = {
    from: deployer[1],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-1'));
  storedAddresses.xpc = xpcAddress;
  saveAddressesToFile(storedAddresses);
}

function saveAddressesToFile(addresses) {
  fs.writeFile(`contract_address.json`, JSON.stringify(addresses, null, 2), (err) => {
    if (err) throw err;
  });
}

async function deployAll() {
  log(chalk.white.bgGray.bold(' XPC Full Deployment Script Running '));
  const contracts = compileAllContracts();

  // console.log(contracts);
  let accounts;
  const deployer = [];
  accounts = await node[0].eth.getAccounts();
  deployer[0] = accounts[accounts.length-1];
  accounts = await node[1].eth.getAccounts();
  deployer[1] = accounts[accounts.length-1];
  
  const ethashAddress = [];
  ethashAddress[0] = await deployContract(node[0], deployer[0], contracts.ethash);
  log(chalk.cyan('Ethash Deployed on Network-0: ') + chalk.greenBright(ethashAddress[0]));
  ethashAddress[1] = await deployContract(node[1], deployer[1], contracts.ethash);
  log(chalk.cyan('Ethash Deployed on Network-1: ') + chalk.greenBright(ethashAddress[1]));

  const genesis = [];
  genesis[0] = await node[0].eth.getBlock(config.virtualGenesis[0]);
  genesis[1] = await node[1].eth.getBlock(config.virtualGenesis[1]);

  const ethrelayAddress = [];

  let args = [createRLPHeader(genesis[1]), genesis[1].totalDifficulty, ethashAddress[0]];
  ethrelayAddress[0] = await deployContract(node[0], deployer[0], contracts.ethrelay, args);
  log(chalk.magenta.bold('Ethrelay Deployed on Network-0: ') + chalk.greenBright(ethrelayAddress[0]));

  args = [createRLPHeader(genesis[0]), genesis[0].totalDifficulty, ethashAddress[1]];
  ethrelayAddress[1] = await deployContract(node[1], deployer[1], contracts.ethrelay, args);
  log(chalk.magenta.bold('Ethrelay Deployed on Network-1: ') + chalk.greenBright(ethrelayAddress[1]));

  const xpcAddress = [];
  xpcAddress[0] = await deployContract(node[0], deployer[0], contracts.xpc, [ethrelayAddress[0]]);
  log(chalk.yellow.bold('XPC Deployed on Network-0: ') + chalk.greenBright(xpcAddress[0]));
  
  xpcAddress[1] = await deployContract(node[1], deployer[1], contracts.xpc, [ethrelayAddress[1]]);
  log(chalk.yellow.bold('XPC Deployed on Network-1: ') + chalk.greenBright(xpcAddress[1]));

  log(chalk.yellow('-----------------------------------------------------------------'));

  const xpc = [];
  xpc[0] = new node[0].eth.Contract(contracts.xpc.abi, xpcAddress[0]);
  xpc[1] = new node[1].eth.Contract(contracts.xpc.abi, xpcAddress[1]);

  let estimatedGas = await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1])
                          .estimateGas({ from: deployer[0], gasPrice:20000000000 });
  let txnOptions = {
    from: deployer[0],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-0'));
  
  estimatedGas = await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0])
                          .estimateGas({ from: deployer[1], gasPrice:20000000000 });
  txnOptions = {
    from: deployer[1],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-1'));

  log(chalk.yellow('-----------------------------------------------------------------'));
  log(chalk.greenBright(' XPC Deployment Script Successfully Completed! '));
  log(chalk.yellow('-----------------------------------------------------------------'));

  const addresses = {
    ethash : ethashAddress,
    ethrelay : ethrelayAddress,
    xpc : xpcAddress
  }
  saveAddressesToFile(addresses);
}

const args = process.argv;

if(args[2] != "xpc") {
  deployAll();
} else {
  deployXpc(); // takes ethrelay address stored in "contract_address.json"
}