const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
const SPC_CONTRACT_ADDRESS = "0xecc8c7e8AA507bE113f5cC2243ed4A922c5Ee841";
const SPC_CONTRACT_ABI = [
	{
		"inputs": [],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "address",
				"name": "a",
				"type": "address"
			},
			{
				"indexed": false,
				"internalType": "address",
				"name": "b",
				"type": "address"
			},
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
		"inputs": [
			{
				"internalType": "uint256",
				"name": "channelId",
				"type": "uint256"
			}
		],
		"name": "closeChannel",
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
			},
			{
				"internalType": "address",
				"name": "signer",
				"type": "address"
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
				"name": "b",
				"type": "address"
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
				"name": "nonce",
				"type": "uint256"
			},
			{
				"internalType": "bytes",
				"name": "signature",
				"type": "bytes"
			}
		],
		"name": "initiateChannelWithdraw",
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
				"name": "nonce",
				"type": "uint256"
			},
			{
				"internalType": "bytes",
				"name": "signature",
				"type": "bytes"
			}
		],
		"name": "updateWithdraw",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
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
		"name": "withdrawal",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "channels",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "id",
				"type": "uint256"
			},
			{
				"internalType": "address",
				"name": "a",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "b",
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
				"name": "lastNonce",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "established",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "fundingBlockNumber",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "withdrawalBlockNumber",
				"type": "uint256"
			},
			{
				"internalType": "address",
				"name": "lastWithdrawer",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "isClosed",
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
		"inputs": [],
		"name": "proofVerifier",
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
let spc, sigveri;

function addBig(num1, num2) {
	return web3.utils.toBN(num1).add(web3.utils.toBN(num2)).toString();
}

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
      if(localStorage[activeAccount]) refreshChannels();
    } else return false;
  })
  .then(() => true)
  .catch(err => {
    console.log(err)
  });
}

function getContracts() {
  spc = new web3.eth.Contract(SPC_CONTRACT_ABI, SPC_CONTRACT_ADDRESS);
  sigveri = new web3.eth.Contract(SIGVERI_CONTRACT_ABI, SIGVERI_CONTRACT_ADDRESS);
}

function isWalletConnected() {
  if(activeAccount == NULL_ACC) {
    addAlert("warning", "No Wallet Connected!", "You must be connected to wallet");
    return false;
  } else return true;
}

function addChannelToLocalStorage(myAddr, channelId, keypair) { // adds new channelId for given address
  const mySigner = keypair.address;
  const mySignerKey = keypair.privateKey;
  myAddr = myAddr.toLowerCase();
  const newObj = {
    id: channelId,
    nonce: 0,
    myBal: '0',
    partnerBal: '0',
    mySigner: mySigner,
    mySignerKey: mySignerKey
  };
  if(localStorage[myAddr]) { // channels already exists for this address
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

async function initiateChannel() {
  if(!isWalletConnected()) return;
  const myAddr = ethereum._state.accounts[0];
  const friendAddr = document.querySelector("#friendAddr").value;
  if(!web3.utils.isAddress(friendAddr)) {
    alert("Enter a valid address");
    return;
  }
  if(friendAddr.toLowerCase() == activeAccount) {
    alert("Both address are same");
    return;
  }
  addAlert("info", "Please wait","Channel creation is in progress...");
  
  //const contract = new web3.eth.Contract(SPC_CONTRACT_ABI, SPC_CONTRACT_ADDRESS);

  const keypair = web3.eth.accounts.create(); // newly generated for signing offchain transactions
  const mySigner = keypair.address;
  
  const estimatedGas = await spc.methods.initiateChannel(friendAddr).estimateGas({ from: myAddr });
  const txnOptions = {
    from: myAddr,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  spc.methods.initiateChannel(friendAddr).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {

    const channelId = receipt.events.channelInitiation.returnValues.channelId;
    addAlert("success", `ChannelID: ${channelId} created!`,`You and your partner should now fund this channel.`);

    addChannelToLocalStorage(activeAccount, channelId, keypair);

    // NEED UPDATE : Add logic to send this channel details to partner via network
    // addChannelToLocalStorage(friendAddr, channelId, keypair);
    
    const friend = document.querySelector("#peerlist_1").value;
    const message = {
      type: "initChannel",
      data: {
        id: channelId,
        nonce: 0,
        myBal: '0',
        partnerBal: '0',
        mySigner: mySigner
      }
    };
    sendToPeer(friend, message);
  })
  .on('error', function(error, receipt) {
    addAlert("danger", "Channel creation failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
}

function updateLocalBalance(address, channelId, myBal, partnerBal, nonce, partnerSignature) {
  const channelMap = JSON.parse(localStorage[address.toLowerCase()]);
  channelMap[channelId].myBal = myBal;
  channelMap[channelId].partnerBal = partnerBal;
  channelMap[channelId].nonce = nonce;
  if(partnerSignature) channelMap[channelId].partnerSignature = partnerSignature;
  localStorage.setItem(address.toLowerCase(), JSON.stringify(channelMap));
}

async function refreshChannels() {
  const table = document.querySelector("#channelTableBody");
  table.innerHTML = "";
  let rowIndex = 0;
  if(!isWalletConnected()) return;
  if(!localStorage[activeAccount]) {
    addAlert("warning", "No channels found!", "Wait or try to create a new channel");
    return;
  }
  const channelMap = JSON.parse(localStorage[activeAccount]);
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
			const onChainChannelData = await spc.methods.channels(channelId).call(); // on chain channel data fetched from the smart contract's storage
      if(onChainChannelData.isClosed == 1) {
        toDelete.push(channelId);
        continue;
      }

      const channel = channelMap[channelId];
      
      const option1 = document.createElement("option"); // updating selection lists
      option1.text = channelId;
      chList_1.add(option1);

      const option2 = document.createElement("option"); // updating selection lists
      option2.text = channelId;
      chList_2.add(option2);

      const option3 = document.createElement("option"); // updating selection lists
      option3.text = channelId;
      chList_3.add(option3);
      
      let myAddr = activeAccount, partnerAddr;
      
      if(onChainChannelData.a.toLowerCase() == myAddr)partnerAddr = onChainChannelData.b;
      else partnerAddr = onChainChannelData.a;
      
      let myBal, partnerBal;
      if(onChainChannelData.lastNonce >= channel.nonce) {
        myBal = await spc.methods.getBalance(channelId, myAddr).call();
        partnerBal = await spc.methods.getBalance(channelId, partnerAddr).call();
        // Update this state in localStorage
        updateLocalBalance(activeAccount, channelId, myBal, partnerBal, onChainChannelData.lastNonce);
      } else {
        myBal = channel.myBal;
        partnerBal = channel.partnerBal;
      }
      

      // Formatting balance to print in table
      myBal = parseFloat(Web3.utils.fromWei(myBal, 'ether')).toFixed(6) + " ETH";
      partnerBal = parseFloat(Web3.utils.fromWei(partnerBal, 'ether')).toFixed(6) + " ETH";
      // console.log(channelId, partnerAddr, myBal, partnerBal);
      const row = table.insertRow(rowIndex);
      row.classList.add("animate__animated");
      row.classList.add("animate__fadeInUp");
      const cell1 = row.insertCell(0);
      const cell2 = row.insertCell(1);
      const cell3 = row.insertCell(2);
      const cell4 = row.insertCell(3);
      cell1.innerHTML = channelId.toString();
      cell2.innerHTML = partnerAddr;
      cell3.innerHTML = myBal;
      cell4.innerHTML = partnerBal;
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
	if(!localStorage[activeAccount]) return false;
	const channelMap = JSON.parse(localStorage[activeAccount]);
	return channelMap;
}

// to interact with specific key-value pair of a particular channel
function setLocalStorageKeyValue(account, channelId, key, value) {
  const channelMap = JSON.parse(localStorage[account]);
  channelMap[channelId][key] = value;
  localStorage.setItem(account, JSON.stringify(channelMap));
}

function getLocalStorageKeyValue(account, channelId, key) {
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

  addAlert("warning", `Offchain Transaction Sent: ${tval} ETH`, "You may check your channel state");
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
	if(!isWalletConnected()) return;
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
    addAlert("danger", "Channel withdrawal failed!","Please refer to console logs..");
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
    addAlert("danger", "Channel withdrawal failed!","Please refer to console logs..");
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
	if(!isWalletConnected()) return;
  const channelId = document.querySelector("#chlist_3").value;
  let estimatedGas;
  try {
    estimatedGas = await spc.methods.closeChannel(channelId).estimateGas({ from: activeAccount, gasPrice:20000000000 });
  } catch(error) {
    addAlert("danger", "Channel withdrawal failed!","Please refer to console logs..");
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