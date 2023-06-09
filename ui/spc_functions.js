const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
const SPC_CONTRACT_ADDRESS = "0x0Af85E5417C50A806405ad918e4062cf519e4a3D";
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
const SIGVERI_CONTRACT_ADDRESS = "0xFE90D7571F085fb0E574709662bC070ec5dC9F2d";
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
				"internalType": "address",
				"name": "_a",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "_b",
				"type": "address"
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
				"internalType": "address",
				"name": "_a",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "_b",
				"type": "address"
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
  if(localStorage[myAddr]) { // channels already exists
    const channelList = JSON.parse(localStorage[myAddr]);
    const newObj = {
      id: channelId,
      nonce: 0,
      myBal: 0,
      partnerBal: 0
    };
    channelList.push(newObj);
    localStorage.setItem(myAddr, JSON.stringify(channelList));
  } else { // first channel being added
    const newObj = {
      id: channelId,
      nonce: 0,
      myBal: 0,
      partnerBal: 0
    };
    const newList = [newObj];
    localStorage.setItem(myAddr, JSON.stringify(newList));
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
  addAlert("info", "Please wait.","Channel creation is in progress..");
  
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

    addToLocalStorage(activeAccount.toLowerCase(), channelId);
    addToLocalStorage(friendAddr.toLowerCase(), channelId); 
  })
  .on('error', function(error, receipt) {
    addAlert("danger", "Channel creation failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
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
  const channelList = JSON.parse(localStorage[activeAccount]);
  if(channelList.length == 0) {
    alert("No channels have been added.")
    return;
  }
  
  const chList_1 = document.querySelector("#chlist_1");
  chList_1.innerHTML = "";
  
  const chList_2 = document.querySelector("#chlist_2");
  chList_2.innerHTML = "";
  
  for(const channel of channelList) { // 'channel' has locally (offchain) known state of itself
    const channelId = channel.id;
    
    const option1 = document.createElement("option"); // updating selection lists
    option1.text = channelId;
    chList_1.add(option1);

    const option2 = document.createElement("option"); // updating selection lists
    option2.text = channelId;
    chList_2.add(option2);
    
    const onChainChannelData = await spc.methods.channels(channelId).call(); // channel data fetched from the contract's storage
    let myAddr = activeAccount, partnerAddr;
    if(onChainChannelData.a.toLowerCase() == myAddr)partnerAddr = onChainChannelData.b;
    else partnerAddr = onChainChannelData.a;
    let myBal, partnerBal;
    if(onChainChannelData.lastNonce >= channel.nonce) {
      myBal = await spc.methods.getBalance(channelId, myAddr).call();
      partnerBal = await spc.methods.getBalance(channelId, partnerAddr).call();
    } else {
      myBal = channel.myBal;
      partnerBal = channel.partnerBal;
    }
    myBal = parseFloat(Web3.utils.fromWei(myBal, 'ether')).toFixed(3) + " ETH";
    partnerBal = parseFloat(Web3.utils.fromWei(partnerBal, 'ether')).toFixed(3) + " ETH";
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
  
  // console.log(onChainChannelData);
}

async function fundChannel() {
  if(!isWalletConnected()) return;
  const chlist = document.querySelector("#chlist_1");
  const channelId = parseInt(chlist.value);
  let fundValue = document.querySelector("#fundInput").value;
  fundValue = Web3.utils.toWei(fundValue, 'ether');
  console.log(fundValue);

  addAlert("info", "Please wait","Channel funding is in progress..");
  let estimatedGas = await spc.methods.fundChannel(channelId).estimateGas({ from: activeAccount, gasPrice:20000000000 });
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
    addAlert("danger", "Channel creation failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });
  
}

setTimeout(connectWallet, 500);