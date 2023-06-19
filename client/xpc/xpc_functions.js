const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
let XPC_CONTRACT_ADDRESS = "0x92C5783aC99b73F4619db59442304426ade4cfDf"; // by default connects to ganache one
let currentPort = window.location.host;
currentPort = currentPort.slice(-4);
if(currentPort == "8080") {
  XPC_CONTRACT_ADDRESS = "0xeE169dBF6Ed74FF28Fc517C9C90d8b3E534c420C"; // ganache one
} else if(currentPort == "8181") {
  XPC_CONTRACT_ADDRESS = "0x1E365040c43a8Ff8f647C393Fb56F2934B31F543"; // ganache two
}
const XPC_CONTRACT_ABI = [
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "ethRelayAddress",
				"type": "address"
			}
		],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "channelId",
				"type": "uint256"
			}
		],
		"name": "channelInitiation",
		"type": "event"
	},
	{
		"inputs": [],
		"name": "deleteAllChannels",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "channelId",
				"type": "uint256"
			}
		],
		"name": "fundChannel",
		"outputs": [],
		"stateMutability": "payable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "a1",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "a2",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "b1",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "b2",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "a_signer",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "b_signer",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "requestedChannelId",
				"type": "uint256"
			}
		],
		"name": "initiateChannel",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "channelId",
				"type": "uint256"
			},
			{
				"internalType": "address",
				"name": "addr",
				"type": "address"
			}
		],
		"name": "getBalance",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "channelId",
				"type": "uint256"
			}
		],
		"name": "getChannelState",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "relayVerifier",
		"outputs": [
			{
				"internalType": "contract EthrelayInterface",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "signVerifier",
		"outputs": [
			{
				"internalType": "contract signVerification",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "totalChannels",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];
const SIGVERI_CONTRACT_ADDRESS = "0x330E6c29060ECFa369370D7153865BbFb8e33564";
const SIGVERI_CONTRACT_ABI = [
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "_messageHash",
        "type": "bytes32"
      }
    ],
    "name": "getEthSignedMessageHash",
    "outputs": [
      {
        "internalType": "bytes32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "channelId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "bal_a",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "bal_b",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_nonce",
        "type": "uint256"
      }
    ],
    "name": "getMessageHash",
    "outputs": [
      {
        "internalType": "bytes32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "_ethSignedMessageHash",
        "type": "bytes32"
      },
      {
        "internalType": "bytes",
        "name": "_signature",
        "type": "bytes"
      }
    ],
    "name": "recoverSigner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes",
        "name": "sig",
        "type": "bytes"
      }
    ],
    "name": "splitSignature",
    "outputs": [
      {
        "internalType": "bytes32",
        "name": "r",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "s",
        "type": "bytes32"
      },
      {
        "internalType": "uint8",
        "name": "v",
        "type": "uint8"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_signer",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "channelId",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "bal_a",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "bal_b",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "_nonce",
        "type": "uint256"
      },
      {
        "internalType": "bytes",
        "name": "signature",
        "type": "bytes"
      }
    ],
    "name": "verify",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "pure",
    "type": "function"
  }
];
let xpc, sigveri;

function connectWallet() {
  ethereum.enable()
  .then(async () => {
    if (window.ethereum) {
      await window.ethereum.request({method: 'eth_requestAccounts'});
      window.web3 = new Web3(window.ethereum);
      web3.eth.transactionConfirmationBlocks = 1;
      activeAccount = ethereum._state.accounts[0].toLowerCase();
      const connectButton = document.querySelector("#conwall");
      connectButton.innerHTML = "Connected to Wallet";
      connectButton.disabled = true;
      updateUIforAccountStatus();
      getContracts();
      if(localStorage[activeAccount + "xpc"]) refreshChannels();
    } else return false;
  })
  .then(() => true)
  .catch(err => {
    console.log(err)
  });
}

function getContracts() {
  xpc = new web3.eth.Contract(XPC_CONTRACT_ABI, XPC_CONTRACT_ADDRESS);
  sigveri = new web3.eth.Contract(SIGVERI_CONTRACT_ABI, SIGVERI_CONTRACT_ADDRESS);
}

function isWalletConnected() {
  if(activeAccount == NULL_ACC) {
    alert("You must be connected to wallet");
    return false;
  } return true;
}

function addChannelToLocalStorage(myAddr, channelId, signer_keypair, new_keypair, me) { // adds new channelId for given address (for xpc)
  const mySigner = signer_keypair.address;
  const mySignerKey = signer_keypair.privateKey;
  const myOtherAddress = new_keypair.address;
  const myOtherAddressKey = new_keypair.privateKey;
  myAddr = myAddr.toLowerCase() + "xpc"; // To differentiate from SPC channels
  const newObj = {
    id: channelId,
    nonce: 0,
    a1_bal: '0',
    a2_bal: '0',
    b1_bal: '0',
    b2_bal: '0',
    mySigner: mySigner,
    mySignerKey: mySignerKey,
    myOtherAddressKey: myOtherAddressKey
  };
  if(me == "a1") {
    newObj.a1 = activeAccount;
    newObj.a2 = myOtherAddress;
    newObj.me = me;
  } else if(me == "b2") {
    newObj.b1 = myOtherAddress;
    newObj.b2 = activeAccount;
    newObj.me = me;
  }
  if(localStorage[myAddr]) { // cross-chain channels already exists for this address
    const channelMap = JSON.parse(localStorage[myAddr]);
    channelMap[channelId] = newObj;
    localStorage.setItem(myAddr, JSON.stringify(channelMap));
  } else { // first channel being added
    const newMap = { [channelId] : newObj };
    localStorage.setItem(myAddr, JSON.stringify(newMap));
  }
}

function sendToPeer(friend, message) {
  connections[friend].conn.dc.send(JSON.stringify(message));
}

async function requestInitiation(friend) {
  if(!isWalletConnected()) return;
  const nextAvailableChannelId = await xpc.methods.totalChannels().call();
  console.log(friend);
  console.log(nextAvailableChannelId);
  if(friend == "No Peers Connected") {
    addAlert("danger", "No Peer Found!", "Connect with a peer first");
    return;
  }
  const signer_keypair = web3.eth.accounts.create(); // for signing offchain balance proof
  const new_keypair = web3.eth.accounts.create(); // for owning an address on other chain
  addChannelToLocalStorage(activeAccount, nextAvailableChannelId, signer_keypair, new_keypair, "a1");
  const newObj = {
    id: nextAvailableChannelId,
    mySigner: signer_keypair.address,
    a1: activeAccount, 
    a2: new_keypair.address,
  };
  const message = {
    type: "wantToInit",
    data: newObj
  };
  sendToPeer(friend, message);
  addAlert("info", `Initiation requested to ${friend}`, "Please wait for response...");
}


function updateLocalBalance(address, channelId, a1_bal, a2_bal, b1_bal, b2_bal, nonce) {
  address = address.toLowerCase() + "xpc";
  const channelMap = JSON.parse(localStorage[address.toLowerCase()]);
  channelMap[channelId].a1_bal = a1_bal;
  channelMap[channelId].a2_bal = a2_bal;
  channelMap[channelId].b1_bal = b1_bal;
  channelMap[channelId].b2_bal = b2_bal;
  channelMap[channelId].nonce = nonce;
  localStorage.setItem(address.toLowerCase(), JSON.stringify(channelMap));
}

function getMyCurrency() {
  currentPort = currentPort.slice(-4);
  if(currentPort == "8080") {
    return "ETH";
  } else if(currentPort == "8181") {
    return "CTH";
  }
}

function getTheirCurrency() {
  currentPort = currentPort.slice(-4);
  if(currentPort == "8080") {
    return "CTH";
  } else if(currentPort == "8181") {
    return "ETH";
  }
}

async function refreshChannels() {
  const table = document.querySelector("#channelTableBody");
  table.innerHTML = "";
  let rowIndex = 0;
  if(!isWalletConnected()) return;
  if(!localStorage[activeAccount+"xpc"]) {
    addAlert("warning", "No channels found!", "Wait or try to create a new channel");
    return;
  }
  const channelMap = JSON.parse(localStorage[activeAccount+"xpc"]);
  if(channelMap.length == 0) {
    alert("No channels have been added.")
    return;
  }
  
  const chList_1 = document.querySelector("#chlist_1");
  chList_1.innerHTML = "";
  
  const chList_2 = document.querySelector("#chlist_2");
  chList_2.innerHTML = "";

  const chList_3 = document.querySelector("#chlist_3");
  chList_3.innerHTML = "";

  const toDelete = [];

  for(const channelId in channelMap) { // 'channel' has locally (offchain) known state of itself
    if(channelMap.hasOwnProperty(channelId)) {
      const onChainChannelState = await xpc.methods.getChannelState(channelId).call(); // on chain channel data fetched from the smart contract's storage
      if(onChainChannelState.isClosed == 6) {
        toDelete.push(channelId);
        continue;
      }

      const offChainChannelData = channelMap[channelId];
      
      const option1 = document.createElement("option"); // updating selection lists
      option1.text = channelId;
      chList_1.add(option1);

      const option2 = document.createElement("option"); // updating selection lists
      option2.text = channelId;
      chList_2.add(option2);

      const option3 = document.createElement("option"); // updating selection lists
      option3.text = channelId;
      chList_3.add(option3);
      
      let myAddr = activeAccount;
      let partnerThere, myThere, partnerHere;

      // const offChainChannelData = getLocalStorage()[activeAccount]

      const {a1, a2, b1, b2} = offChainChannelData;

      if(getLocalStorageKeyValue(activeAccount, channelId, "me") == "a1") {
        partnerThere = offChainChannelData.b2;
        myThere = offChainChannelData.a1;
        partnerHere = offChainChannelData.b1;
      } else {
        partnerThere = offChainChannelData.a1;
        partnerHere = offChainChannelData.a2;
        myThere = offChainChannelData.b1;
      }
      let myBalHere, myBalThere, partnerBalHere, partnerBalThere;
      let a1_bal, a2_bal, b1_bal, b2_bal;
      if(offChainChannelData.nonce == 0) {
        myBalHere = await xpc.methods.getBalance(channelId, myAddr).call();
        myBalThere = await xpc.methods.getBalance(channelId, myThere).call();
        partnerBalHere = await xpc.methods.getBalance(channelId, partnerHere).call();
        partnerBalThere = await xpc.methods.getBalance(channelId, partnerThere).call();
        a1_bal = await xpc.methods.getBalance(channelId, a1).call();
        a2_bal = await xpc.methods.getBalance(channelId, a2).call();
        b1_bal = await xpc.methods.getBalance(channelId, b1).call();
        b2_bal = await xpc.methods.getBalance(channelId, b2).call();
        
        // Update this state in localStorage
        updateLocalBalance(activeAccount, channelId, a1_bal, a2_bal, b1_bal, b2_bal, 0);
      } else {
        if(offChainChannelData.me == "a1") {
          myBalHere = offChainChannelData.a1_bal;
          myBalThere = offChainChannelData.a2_bal;
          partnerBalHere = offChainChannelData.b1_bal;
          partnerBalThere = offChainChannelData.b2_bal;
        } else {
          myBalHere = offChainChannelData.b2_bal;
          myBalThere = offChainChannelData.b1_bal;
          partnerBalHere = offChainChannelData.a2_bal;
          partnerBalThere = offChainChannelData.a1_bal;
        }
      }
      

      // Formatting balance to print in table
      myBalHere = parseFloat(Web3.utils.fromWei(myBalHere, 'ether')).toFixed(6) + " " + getMyCurrency();
      partnerBalHere = parseFloat(Web3.utils.fromWei(partnerBalHere, 'ether')).toFixed(6) + " " + getMyCurrency();

      myBalThere = parseFloat(Web3.utils.fromWei(myBalThere, 'ether')).toFixed(6) + " " + getTheirCurrency();
      partnerBalThere = parseFloat(Web3.utils.fromWei(partnerBalThere, 'ether')).toFixed(6) + " " + getTheirCurrency();
      // console.log(channelId, partnerAddr, myBal, partnerBal);
      const row = table.insertRow(rowIndex);
      row.classList.add("animate__animated");
      row.classList.add("animate__fadeInUp");
      const cell1 = row.insertCell(0);
      const cell2 = row.insertCell(1);
      const cell3 = row.insertCell(2);
      const cell4 = row.insertCell(3);
      const cell5 = row.insertCell(4);
      const cell6 = row.insertCell(5);
      cell1.innerHTML = channelId.toString();
      cell2.innerHTML = partnerThere;
      cell3.innerHTML = myBalHere;
      cell4.innerHTML = partnerBalHere;
      cell5.innerHTML = myBalThere;
      cell6.innerHTML = partnerBalThere;
      rowIndex++;
    }
  }
  
  let anyDeleted = false;
  for(const id of toDelete) {
    delete channelMap[id];
    anyDeleted = true;
  }
  if(anyDeleted) { // VERYYYYY UGLY WAY TO DO IT.. PLEASE FIX IT!!!
    localStorage.setItem(activeAccount, JSON.stringify(channelMap));
    if(Object.keys(channelMap).length == 0) {
      localStorage.removeItem(activeAccount);

      const chList_1 = document.querySelector("#chlist_1");
      chList_1.innerHTML = "";
      
      const chList_2 = document.querySelector("#chlist_2");
      chList_2.innerHTML = "";

      const chList_3 = document.querySelector("#chlist_3");
      chList_3.innerHTML = "";

      const nochan = "No Channels";

      const option1 = document.createElement("option"); // updating selection lists
      option1.text = nochan;
      chList_1.add(option1);

      const option2 = document.createElement("option"); // updating selection lists
      option2.text = nochan;
      chList_2.add(option2);

      const option3 = document.createElement("option"); // updating selection lists
      option3.text = nochan;
      chList_3.add(option3);
    }
  }
}

function getLocalStorage() {
  if(activeAccount == NULL_ACC) return false;
  if(localStorage.length == 0) return false;
  const channelMap = JSON.parse(localStorage[activeAccount + "xpc"]);
  return channelMap;
}

// to interact with specific key-value pair of a particular channel
function setLocalStorageKeyValue(account, channelId, key, value) {
  account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  channelMap[channelId][key] = value;
  localStorage.setItem(account, JSON.stringify(channelMap));
}

function getLocalStorageKeyValue(account, channelId, key) {
  account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  const value = channelMap[channelId][key];
  return value;
}

function resetLocalStateNonce(channelId) {
  setLocalStorageKeyValue(activeAccount, channelId, "nonce", 0);
}

async function fundChannel() {
  if(!isWalletConnected()) return;
  const chlist = document.querySelector("#chlist_1");
  const channelId = parseInt(chlist.value);
  let fundValue = document.querySelector("#fundInput").value;
  fundValue = Web3.utils.toWei(fundValue, 'ether');
  //console.log(fundValue);
  const mySigner = getLocalStorageKeyValue(activeAccount, channelId, "mySigner");

  addAlert("info", "Please wait","Channel funding is in progress..");
  let estimatedGas;
  try {
    estimatedGas = await spc.methods.fundChannel(channelId, mySigner).estimateGas({ from: activeAccount, gasPrice:20000000000, value: fundValue });
  } catch(error) {
    addAlert("danger", "Channel funding failed!","Please refer to console logs..");
    console.error(error);
    return;
  }
  //console.log(estimatedGas);
  // estimatedGas = Math.floor(1.5 * estimatedGas);
  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
    value: fundValue
  };
  spc.methods.fundChannel(channelId, mySigner).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    addAlert("success", "Channel funded!","Look at the status of your channel");
  })
  .on('error', (error, receipt) => {
    addAlert("danger", "Channel funding failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
}

function deleteChannelFromLocal(channelId) {
  const channelMap = JSON.parse(localStorage[activeAccount]);
  console.log(channelMap);
  delete channelMap[channelId];
  console.log(channelMap);
  localStorage.setItem(activeAccount, JSON.stringify(channelMap));
}

async function generateProof() {
  if(!isWalletConnected()) return;
  const friend = document.querySelector("#peerlist_2").value;
  if(friend == "No Peers Connected") {
    addAlert("danger", "No Peer Found!", "Connect with a peer first");
    return;
  }

  const chlist = document.querySelector("#chlist_2");
  const channelId = parseInt(chlist.value);

  let transferValue = document.querySelector("#transferInput").value;
  if(transferValue == '') return;
  transferValue = Web3.utils.toWei(transferValue, 'ether');
  // transferValue = parseFloat(transferValue);
  
  const onChainChannelData = await spc.methods.channels(channelId).call();
  const offChainChannelData = JSON.parse(localStorage[activeAccount])[channelId];

  console.log(onChainChannelData);
  console.log(offChainChannelData);

  const a = onChainChannelData.a;
  const b = onChainChannelData.b;
  let nonce = offChainChannelData.nonce; // from offchain data
  let myBal = offChainChannelData.myBal;
  let partnerBal = offChainChannelData.partnerBal;

  console.log(myBal);
  console.log(partnerBal);

  myBal = web3.utils.toBN(myBal).sub(web3.utils.toBN(transferValue)).toString();
  if(web3.utils.toBN(myBal).isNeg()) {
    addAlert("danger","Invalid Transfer!","Insufficient funds");
    return;
  }
  partnerBal = web3.utils.toBN(partnerBal).add(web3.utils.toBN(transferValue)).toString();

  let bal_a, bal_b, partnerAddr;
  if(activeAccount == a.toLowerCase()) {
    bal_a = myBal;
    bal_b = partnerBal;
    partnerAddr = b;
  } else {
    bal_a = partnerBal;
    bal_b = myBal;
    partnerAddr = a;
  }

  nonce = parseInt(nonce) + 1;

  console.log(channelId, myBal, partnerBal, nonce);

  const pk = getLocalStorageKeyValue(activeAccount, channelId, "mySignerKey");

  const bpHash = await sigveri.methods.getMessageHash(channelId, bal_a, bal_b, nonce).call();
  console.log("signing:", bpHash);
  const signature = web3.eth.accounts.sign(bpHash, pk).signature;
  // const signature  = await web3.eth.personal.sign(bpHash, activeAccount);

  updateLocalBalance(activeAccount, channelId, myBal, partnerBal, nonce);

  // Add logic to send this balance proof signature to partner
  // updateLocalBalance(partnerAddr, channelId, partnerBal, myBal, nonce);
  
  const message = {
    type: "sendTxn",
    data: {
      id: channelId,
      nonce: nonce,
      myBal: myBal,
      partnerBal: partnerBal,
      mySignature: signature,
      transferValue: transferValue
    }
  };
  sendToPeer(friend, message);

  const tval = parseFloat(Web3.utils.fromWei(transferValue, 'ether')).toFixed(6);

  addAlert("warning", `Offchain Transaction Sent: ${tval} ETH`, " You may check your channel state");
}

// to get [bal_a, bal_b] in that particular order
// this format is necessary when it comes to hashing and signing the data
async function getOrderedBalances(channelId) {
  const onChainChannelData = await spc.methods.channels(channelId).call();
  const offChainChannelData = JSON.parse(localStorage[activeAccount])[channelId];

  const myBal = offChainChannelData.myBal;
  const partnerBal = offChainChannelData.partnerBal;

  const a = onChainChannelData.a;
  let bal_a, bal_b;
  if(activeAccount == a.toLowerCase()) {
    bal_a = myBal;
    bal_b = partnerBal;
  } else {
    bal_a = partnerBal;
    bal_b = myBal;
  }
  return [bal_a, bal_b];
}

async function initiateWithdraw() {
  const channelId = document.querySelector("#chlist_3").value;

  const offChainChannelData = JSON.parse(localStorage[activeAccount])[channelId];

  const nonce = offChainChannelData.nonce; // from offchain data
  const partnerSignature = offChainChannelData.partnerSignature;

  const balances = await getOrderedBalances(channelId);
  const bal_a = balances[0];
  const bal_b = balances[1];

  console.log(channelId);
  console.log(bal_a);
  console.log(bal_b);
  console.log(nonce);
  console.log(partnerSignature);

  let estimatedGas;
  try {
    estimatedGas = await spc.methods.initiateChannelWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature).estimateGas({ from: activeAccount, gasPrice:20000000000 });
  } catch(error) {
    addAlert("danger", "Channel withdrawal failed!"," Please refer to console logs..");
    console.error(error);
    return;
  }
  //console.log(estimatedGas);
  // estimatedGas = Math.floor(1.5 * estimatedGas);

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  spc.methods.initiateChannelWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    addAlert("info", "Channel withdrawal initiated!","Wait for your partner's validation");
  })
  .on('error', (error, receipt) => {
    addAlert("success", "Channel withdrawal failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });

}

async function validateWithdraw() {
  const channelId = document.querySelector("#chlist_3").value;

  const offChainChannelData = JSON.parse(localStorage[activeAccount])[channelId];

  const nonce = offChainChannelData.nonce; // from offchain data
  const partnerSignature = offChainChannelData.partnerSignature;

  const balances = await getOrderedBalances(channelId);
  const bal_a = balances[0];
  const bal_b = balances[1];

  console.log(channelId);
  console.log(bal_a);
  console.log(bal_b);
  console.log(nonce);
  console.log(partnerSignature);

  let estimatedGas;
  try {
    estimatedGas = await spc.methods.updateWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature).estimateGas({ from: activeAccount, gasPrice:20000000000 });
  } catch(error) {
    addAlert("danger", "Channel withdrawal failed!"," Please refer to console logs..");
    console.error(error);
    return;
  }

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  spc.methods.updateWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    addAlert("success", "Channel withdrawn!","Your funds are back to your account");
  })
  .on('error', (error, receipt) => {
    addAlert("danger", "Channel withdrawal failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
}

async function closeChannel() {
  const channelId = document.querySelector("#chlist_3").value;
  let estimatedGas;
  try {
    estimatedGas = await spc.methods.closeChannel(channelId).estimateGas({ from: activeAccount, gasPrice:20000000000 });
  } catch(error) {
    addAlert("danger", "Channel withdrawal failed!"," Please refer to console logs..");
    console.error(error);
    return;
  }

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  spc.methods.closeChannel(channelId).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    addAlert("success", "Channel withdrawn!"," Your funds are back to your account.");
  })
  .on('error', (error, receipt) => {
    addAlert("danger", "Channel withdrawal failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
}

setTimeout(connectWallet, 500);

// setTimeout(() => console.clear(), 2000);