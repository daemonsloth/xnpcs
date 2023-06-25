const { nodes } = require('./connect_nodes');
const chalk  = require('chalk');
const { compileContract, deployContract, getDeployers, saveAddressesToFile } = require('./common');
const storedAddresses = require("./contract_addresses.json");
const log = console.log;

async function deploySpc() {
  log(chalk.white.bgGray.bold(' SPC Deployment Script Running '));
  log(chalk.yellow('Compiling spc contract..'));
  compileContract('../contracts/signVerification.sol', 'signVerification'); // just compiling, because we need it's abi
  const spcCompiled = compileContract('../contracts/spc.sol', 'spc');

  const deployers = await getDeployers(nodes);

  const spcAddresses = [];

  spcAddresses[0] = await deployContract(nodes[0], deployers[0], spcCompiled);
  log(chalk.yellow.bold('SPC Deployed on Network-0: ') + chalk.greenBright(spcAddresses[0]));
  
  spcAddresses[1] = await deployContract(nodes[1], deployers[1], spcCompiled);
  log(chalk.yellow.bold('SPC Deployed on Network-1: ') + chalk.greenBright(spcAddresses[1]));

  const spc = [];
  spc[0] = new nodes[0].eth.Contract(spcCompiled.abi, spcAddresses[0]);
  spc[1] = new nodes[1].eth.Contract(spcCompiled.abi, spcAddresses[1]);

  const sigveriAddresses = [];

  sigveriAddresses[0] = await spc[0].methods.proofVerifier().call();
  sigveriAddresses[1] = await spc[1].methods.proofVerifier().call();

  storedAddresses.sigveri = sigveriAddresses;
  storedAddresses.spc = spcAddresses;
  saveAddressesToFile(storedAddresses);
  log(chalk.yellow('-----------------------------------------------------------------'));
  log(chalk.greenBright(' SPC Deployment Script Successfully Completed! '));
  log(chalk.yellow('-----------------------------------------------------------------'));
}

deploySpc();