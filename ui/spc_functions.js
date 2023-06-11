const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
const SPC_CONTRACT_ADDRESS = "0x95273484A0C0a0b7DbEdC28956fC56D2B5688919";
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
				"internalType": "address",
				"name": "a",
				"type": "address"
			},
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
	}
];
const SIGVERI_CONTRACT_ADDRESS = "0xe9541d39D982c84BDB1F0b84B12fe01A715dA76e";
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
    alert("You must be connected to wallet");
    return false;
  } return true;
}

function addToLocalStorage(myAddr, channelId) { // adds new channelId for given address
  myAddr = myAddr.toLowerCase();
  const newObj = {
    id: channelId,
    nonce: 0,
    myBal: '0',
    partnerBal: '0'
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
  addAlert("info", "Please wait,","Channel creation is in progress...");
  
  //const contract = new web3.eth.Contract(SPC_CONTRACT_ABI, SPC_CONTRACT_ADDRESS);
  
  const estimatedGas = await spc.methods.initiateChannel(myAddr, friendAddr).estimateGas({ from: myAddr });
  const txnOptions = {
    from: myAddr,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  spc.methods.initiateChannel(myAddr, friendAddr).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    //console.log(receipt);
    console.log("i'm called!!")
    addAlert("success", "Channel created!","You and your partner should now fund this channel");
    // contract.events.channelInitiation()

    const channelId = receipt.events.channelInitiation.returnValues.channelId;

    addToLocalStorage(activeAccount, channelId);

    // NEED UPDATE : Add logic to send this channel details to partner via network
    addToLocalStorage(friendAddr, channelId);
  })
  .on('error', function(error, receipt) {
    addAlert("danger", "Channel creation failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
}

function updateLocalBalance(address, channelId, myBal, partnerBal, nonce) {
  const channelMap = JSON.parse(localStorage[address.toLowerCase()]);
  channelMap[channelId].myBal = myBal;
  channelMap[channelId].partnerBal = partnerBal;
  channelMap[channelId].nonce = nonce;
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
  for(const channelId in channelMap) { // 'channel' has locally (offchain) known state of itself
    if(channelMap.hasOwnProperty(channelId)) {
      const channel = channelMap[channelId];
      const option1 = document.createElement("option"); // updating selection lists
      option1.text = channelId;
      chList_1.add(option1);

      const option2 = document.createElement("option"); // updating selection lists
      option2.text = channelId;
      chList_2.add(option2);
      
      const onChainChannelData = await spc.methods.channels(channelId).call(); // on chain channel data fetched from the smart contract's storage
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
}

async function fundChannel() {
  if(!isWalletConnected()) return;
  const chlist = document.querySelector("#chlist_1");
  const channelId = parseInt(chlist.value);
  let fundValue = document.querySelector("#fundInput").value;
  fundValue = Web3.utils.toWei(fundValue, 'ether');
  //console.log(fundValue);

  addAlert("info", "Please wait","Channel funding is in progress..");
  let estimatedGas;
  try {
    estimatedGas = await spc.methods.fundChannel(channelId).estimateGas({ from: activeAccount, gasPrice:20000000000 });
  } catch(error) {
    addAlert("danger", "Channel funding failed!","Please refer to console logs..");
    console.error(error);
    return;
  }
  //console.log(estimatedGas);
  estimatedGas = Math.floor(1.5 * estimatedGas);
  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
    value: fundValue
  };
  spc.methods.fundChannel(channelId).send(txnOptions)
  .on('confirmation', (confirmationNumber, receipt) => {
    addAlert("success", "Channel funded!","Look at the status of your channel");
  })
  .on('error', (error, receipt) => {
    addAlert("danger", "Channel funding failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
  
}

async function generateProof() {
  if(!isWalletConnected()) return;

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
    addAlert("danger","Invalid transfer","insufficient funds");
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
  // bal_a = offChainChannelData.bal_a;
  // bal_a = parseFloat(Web3.utils.fromWei(bal_a, 'ether'));
  // bal_b = offChainChannelData.bal_b;
  // bal_b = parseFloat(Web3.utils.fromWei(bal_b, 'ether'));
  // if(activeAccount == a.toLowerCase()) {
  //   bal_a = bal_a - transferValue;
  //   bal_b = bal_b + transferValue;
  // } else {

  // }

  nonce = parseInt(nonce) + 1;

  console.log(channelId, myBal, partnerBal, nonce);

  const bpHash = await sigveri.methods.getMessageHash(channelId, myBal, partnerBal, nonce).call();
  const signature = await web3.eth.personal.sign(bpHash, activeAccount);

  // console.log(myBal);

  updateLocalBalance(activeAccount, channelId, myBal, partnerBal, nonce);

  // Add logic to send this balance proof signature to partner
  updateLocalBalance(partnerAddr, channelId, partnerBal, myBal, nonce);

  const showBpPlace = document.querySelector("#bp_data");
  showBpPlace.innerHTML = "Generated Balance Proof: <br>";
  showBpPlace.innerHTML += "Your new balance: " + parseFloat(Web3.utils.fromWei(myBal, 'ether')).toFixed(18) + " ETH<br>";
  showBpPlace.innerHTML += "Partner's new balance: " + parseFloat(Web3.utils.fromWei(partnerBal, 'ether')).toFixed(18) + " ETH<br>";
  showBpPlace.innerHTML += "Nonce: " + nonce + "<br>";
  showBpPlace.innerHTML += "Signature: <br>" + signature + "<br>";
  showBpPlace.style.display = "block";
  
  // console.log(bpHash);
  // console.log(signature);
}

setTimeout(connectWallet, 500);