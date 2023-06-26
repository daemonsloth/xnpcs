const { nodes } = require('./connect_nodes');
const chalk  = require('chalk');
const config = require("./config.json");
const { createRLPHeader } = require('../relaynode/utils');
const fs = require('fs');
const storedAddresses = require("./contract_addresses.json");
const { compileContract, deployContract, getDeployers, saveAddressesToFile } = require('./common');

const log = console.log;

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

async function deployXpc() {
  if(Object.keys(storedAddresses).length == 0) {
    log(chalk.redBright('No stored addresses found. Exiting!')); 
    return;
  }
  log(chalk.white.bgGray.bold(' XPC Only Deployment Script Running '));
  log(chalk.yellow('Compiling xpc contract..'));
  const xpcCompiled = compileContract('../contracts/xpc.sol', 'xpc');

  const deployers = await getDeployers(nodes);

  const ethrelayAddress = storedAddresses.ethrelay;

  const xpcAddress = [];
  xpcAddress[0] = deployContract(nodes[0], deployers[0], xpcCompiled, [ethrelayAddress[0]]);
  
  xpcAddress[1] = deployContract(nodes[1], deployers[1], xpcCompiled, [ethrelayAddress[1]]);

  xpcAddress[0] = await xpcAddress[0];
  xpcAddress[1] = await xpcAddress[1];
  log(chalk.yellow.bold('XPC Deployed on Network-0: ') + chalk.greenBright(xpcAddress[0]));
  log(chalk.yellow.bold('XPC Deployed on Network-1: ') + chalk.greenBright(xpcAddress[1]));

  const xpc = [];
  xpc[0] = new nodes[0].eth.Contract(xpcCompiled.abi, xpcAddress[0]);
  xpc[1] = new nodes[1].eth.Contract(xpcCompiled.abi, xpcAddress[1]);

  let estimatedGas = await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1])
                          .estimateGas({ from: deployers[0], gasPrice:20000000000 });
  let txnOptions = {
    from: deployers[0],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  const initxpc0 = xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1]).send(txnOptions);
  
  estimatedGas = await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0])
                          .estimateGas({ from: deployers[1], gasPrice:20000000000 });
  txnOptions = {
    from: deployers[1],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  const initxpc1 = xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0]).send(txnOptions);

  await initxpc0;
  await initxpc1;
  log(chalk.white.bold('XPC Contract initialized on Network-0'));
  log(chalk.white.bold('XPC Contract initialized on Network-1'));
  
  
  
  
  storedAddresses.xpc = xpcAddress;
  saveAddressesToFile(storedAddresses);
  log(chalk.yellow('-----------------------------------------------------------------'));
  log(chalk.greenBright(' XPC-Only Deployment Script Successfully Completed! '));
  log(chalk.yellow('-----------------------------------------------------------------'));
}

async function deployAll() {
  log(chalk.white.bgGray.bold(' XPC Full Deployment Script Running '));
  const contracts = compileAllContracts();

  const deployers = await getDeployers(nodes);
  
  const ethashAddress = [];
  ethashAddress[0] = await deployContract(nodes[0], deployers[0], contracts.ethash);
  log(chalk.cyan('Ethash Deployed on Network-0: ') + chalk.greenBright(ethashAddress[0]));
  ethashAddress[1] = await deployContract(nodes[1], deployers[1], contracts.ethash);
  log(chalk.cyan('Ethash Deployed on Network-1: ') + chalk.greenBright(ethashAddress[1]));

  // USING HIGHEST BLOCK NUMBER AS GENESIS INSTEAD OF ANY PRECONFIGURED VIRTUAL GENESIS
  const virtualGenesis = [];
  virtualGenesis[0] = await nodes[0].eth.getBlockNumber();
  virtualGenesis[1] = await nodes[1].eth.getBlockNumber();

  const genesis = [];
  genesis[0] = await nodes[0].eth.getBlock(virtualGenesis[0]);
  genesis[1] = await nodes[1].eth.getBlock(virtualGenesis[1]);

  log("Virtual Genesis-0:"+chalk.cyan.bold(virtualGenesis[0]));
  log("Virtual Genesis-1:"+chalk.cyan.bold(virtualGenesis[1]));

  const ethrelayAddress = [];

  let args = [createRLPHeader(genesis[1]), genesis[1].totalDifficulty, ethashAddress[0]];
  ethrelayAddress[0] = await deployContract(nodes[0], deployers[0], contracts.ethrelay, args);
  log(chalk.magenta.bold('Ethrelay Deployed on Network-0: ') + chalk.greenBright(ethrelayAddress[0]));

  args = [createRLPHeader(genesis[0]), genesis[0].totalDifficulty, ethashAddress[1]];
  ethrelayAddress[1] = await deployContract(nodes[1], deployers[1], contracts.ethrelay, args);
  log(chalk.magenta.bold('Ethrelay Deployed on Network-1: ') + chalk.greenBright(ethrelayAddress[1]));

  const xpcAddress = [];
  xpcAddress[0] = await deployContract(nodes[0], deployers[0], contracts.xpc, [ethrelayAddress[0]]);
  log(chalk.yellow.bold('XPC Deployed on Network-0: ') + chalk.greenBright(xpcAddress[0]));
  
  xpcAddress[1] = await deployContract(nodes[1], deployers[1], contracts.xpc, [ethrelayAddress[1]]);
  log(chalk.yellow.bold('XPC Deployed on Network-1: ') + chalk.greenBright(xpcAddress[1]));

  log(chalk.yellow('-----------------------------------------------------------------'));

  const xpc = [];
  xpc[0] = new nodes[0].eth.Contract(contracts.xpc.abi, xpcAddress[0]);
  xpc[1] = new nodes[1].eth.Contract(contracts.xpc.abi, xpcAddress[1]);

  let estimatedGas = await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1])
                          .estimateGas({ from: deployers[0], gasPrice:20000000000 });
  let txnOptions = {
    from: deployers[0],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[0].methods.setOtherXpcContractAddress(xpcAddress[1]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-0'));
  
  estimatedGas = await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0])
                          .estimateGas({ from: deployers[1], gasPrice:20000000000 });
  txnOptions = {
    from: deployers[1],
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  await xpc[1].methods.setOtherXpcContractAddress(xpcAddress[0]).send(txnOptions);
  log(chalk.white.bold('XPC Contract initialized on Network-1'));

  log(chalk.yellow('-----------------------------------------------------------------'));
  log(chalk.greenBright(' XPC Deployment Script Successfully Completed! '));
  log(chalk.yellow('-----------------------------------------------------------------'));

  storedAddresses.ethash = ethashAddress;
  storedAddresses.ethrelay = ethrelayAddress;
  storedAddresses.xpc = xpcAddress;

  saveAddressesToFile(storedAddresses);
}

const args = process.argv;

if(args[2] != "xpc") {
  deployAll();
} else {
  deployXpc(); // takes ethrelay address stored in "contract_address.json"
}