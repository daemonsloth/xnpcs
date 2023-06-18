const Web3 = require('web3');

const NODE1_URL = "http://127.0.0.1:7545";
const NODE2_URL = "http://127.0.0.1:6425";

const node1 = new Web3(NODE1_URL);
const node2 = new Web3(NODE2_URL);

const ethRelayAddressOne = "0xE44ae2e8eaf5228712b198E698E4580E5Be8a431";