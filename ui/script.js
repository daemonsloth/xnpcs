const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
const SPC_CONTRACT_ADDRESS = "0xa3066c3D29f72a2710f8f878464d7fa122969E95";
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

function connectWallet() {
  ethereum.enable()
  .then(async () => {
    if (window.ethereum) {
      await window.ethereum.request({method: 'eth_requestAccounts'});
      window.web3 = new Web3(window.ethereum);
      const connectButton = document.querySelector("#conwall");
      connectButton.innerHTML = "Connected to Wallet";
      connectButton.disabled = true;
      activeAccount = ethereum._state.accounts[0].toUpperCase();
      updateUIforAccountStatus();
    } else return false;
  })
  .then(() => true)
  .catch(err => {
    console.log(err)
  });
}

function updateUIforAccountStatus() {
  const myAddrText = document.querySelector("#myAddrText");
  myAddrText.innerHTML = activeAccount;
}

function updateUIforAccountDisconnected() {
  const connectButton = document.querySelector("#conwall");
  connectButton.innerHTML = "Connect to Wallet";
  connectButton.disabled = false;
  activeAccount = NULL_ACC;
  updateUIforAccountStatus();
}

window.ethereum.on('accountsChanged', function (accounts) {
  if(accounts[0]) {
    activeAccount = accounts[0].toUpperCase();
    updateUIforAccountStatus()
  } else {
    updateUIforAccountDisconnected();
  }
});

window.ethereum.on('disconnect', function (accounts) {
  updateUIforAccountDisconnected();
})

function displaySpinner(elementId) {
  const spinnerElement = document.querySelector("#"+elementId);
  spinnerElement.style.opacity = "1";
}

function hideSpinner(elementId) {
  const spinnerElement = document.querySelector("#"+elementId);
  spinnerElement.style.opacity = "0";
}

function createElementFromHTML(htmlString) {
  var div = document.createElement('div');
  div.innerHTML = htmlString.trim();
  return div.firstChild;
}

function addAlert(alertType, primaryMessage, secondayMesssage) {
  const elementTag = `<div class="alert alert-${alertType} alert-dismissible fade show animate__animated animate__fadeInUp" role="alert">
                        <strong>${primaryMessage}</strong> ${secondayMesssage}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                      </div>`;
  const alertElement = createElementFromHTML(elementTag);
  const parent = document.querySelector("#all_alerts");
  parent.prepend(alertElement);
  // parent.innerHTML = elementTag + parent.innerHTML;
}

async function initiateChannel() {
  if(activeAccount == NULL_ACC) {
    alert("You must be connected to wallet");
    return;
  }
  const myAddr = ethereum._state.accounts[0];
  const friendAddr = document.querySelector("#friendAddr").value;
  if(!web3.utils.isAddress(friendAddr)) {
    alert("Enter a valid address");
    return;
  }
  addAlert("warning", "Please wait.","Channel creation is in progress..");
  
  const contract = new web3.eth.Contract(SPC_CONTRACT_ABI, SPC_CONTRACT_ADDRESS);
  
  const estimatedGas = await contract.methods.initiateChannel(myAddr, friendAddr).estimateGas({ from: myAddr });
  const txnOptions = {
    from: myAddr,
    gasLimit: estimatedGas,
    gasPrice: 20000000000
  };
  contract.methods.initiateChannel(myAddr, friendAddr).send(txnOptions)
  .on('receipt', function(receipt){
    console.log(receipt);
    addAlert("success", "Channel created!","Your friend should now fund this channel");
    // contract.events.channelInitiation()

    const channelId = receipt.events.channelInitiation.returnValues.channelId;

    if(localStorage[activeAccount]) { // channels already exists
      let channelList = JSON.parse(localStorage[activeAccount]);
      channelList.push(channelId);
      localStorage.setItem(activeAccount, JSON.stringify(channelList));
      
    } else { // first channel being added
      const newList = [channelId];
      localStorage.setItem(activeAccount, JSON.stringify(newList));
    }
    
  })
  .on('error', function(error, receipt) {
    addAlert("danger", "Channel creation failed!","Please refer to console logs..");
    console.error(error);
    console.log(receipt);
  });

  

}

// setTimeout(connectWallet, 1000);
