const NULL_ACC = "No Wallet Connected";
let activeAccount = NULL_ACC;
let XPC_CONTRACT_ADDRESS = ""; // by default connects to ganache one
let XPC_CONTRACT_ABI = [];
let SIGVERI_CONTRACT_ADDRESS = "";
let SIGVERI_CONTRACT_ABI = [];
let xpc, sigveri, ethrelay;
let ETHRELAY_CONTRACT_ABI, ETHRELAY_CONTRACT_ADDRESS;

function connectWallet() {
  ethereum
    .enable()
    .then(async () => {
      if (window.ethereum) {
        await window.ethereum.request({ method: "eth_requestAccounts" });
        window.web3 = new Web3(window.ethereum);
        web3.eth.transactionConfirmationBlocks = 1;
        activeAccount = ethereum._state.accounts[0].toLowerCase();
        const connectButton = document.querySelector("#conwall");
        connectButton.innerHTML = "Connected to Wallet";
        connectButton.disabled = true;
        updateUIforAccountStatus();
        // await fetchContracts();
        // if (localStorage[activeAccount + "xpc"]) refreshChannels();
      } else return false;
    })
    .then(() => true)
    .catch((err) => {
      console.log(err);
    });
}

function isWalletConnected() {
  if (activeAccount == NULL_ACC) {
    alert("You must be connected to wallet");
    return false;
  }
  return true;
}

function sendToPeer(friend, message) {
  connections[friend].conn.dc.send(JSON.stringify(message));
}

function getMyCurrency() {
  let currentPort = window.location.host;
  currentPort = parseInt(currentPort.slice(-4));
  if (currentPort < 8100) {
    return "ETH";
  } else {
    return "CTH";
  }
}

function getTheirCurrency() {
  let currentPort = window.location.host;
  currentPort = parseInt(currentPort.slice(-4));
  if (currentPort < 8100) {
    return "CTH";
  } else {
    return "ETH";
  }
}

const totalChannelLists = 3;
async function refreshChannels() {
  const table = document.querySelector("#channelTableBody");
  table.innerHTML = "";
  let rowIndex = 0;
  if (!isWalletConnected()) return;
  if (!localStorage[activeAccount + "xpc"]) {
    addAlert(
      "warning",
      "No channels found!",
      "Wait or try to create a new channel",
      "animate__bounceIn"
    );
    return;
  }
  const channelMap = JSON.parse(localStorage[activeAccount + "xpc"]);
  if (channelMap.length == 0) {
    alert("No channels have been added.");
    return;
  }

  const chList = [];
  for (let i = 1; i <= totalChannelLists; i++) {
    const currList = document.querySelector("#chlist_" + i);
    currList.innerHTML = "";
    chList.push(currList);
  }

  const toDelete = [];

  for (const channelId in channelMap) {
    // 'channel' has locally (offchain) known state of itself
    if (channelMap.hasOwnProperty(channelId)) {
      const onChainChannelState = await xpc.methods
        .getChannelState(channelId)
        .call(); // on chain channel data fetched from the smart contract's storage
      if (onChainChannelState.isClosed == 6) {
        toDelete.push(channelId);
        continue;
      }

      const offChainChannelData = channelMap[channelId];

      for (let i = 0; i < totalChannelLists; i++) {
        const option = document.createElement("option"); // updating selection lists
        option.text = channelId;
        chList[i].add(option);
      }

      let myAddr = activeAccount;
      let partnerThere, myThere, partnerHere;

      const { a1, a2, b1, b2 } = offChainChannelData;

      if (getLocalStorageKeyValue(activeAccount, channelId, "me") == "a1") {
        partnerThere = offChainChannelData.b2;
        myThere = offChainChannelData.a2;
        partnerHere = offChainChannelData.b1;
      } else {
        partnerThere = offChainChannelData.a1;
        partnerHere = offChainChannelData.a2;
        myThere = offChainChannelData.b1;
      }
      let myBalHere, myBalThere, partnerBalHere, partnerBalThere;
      let a1_bal, a2_bal, b1_bal, b2_bal;
      if (offChainChannelData.nonce == 0) {
        myBalHere = await xpc.methods.getBalance(channelId, myAddr).call();
        myBalThere = await xpc.methods.getBalance(channelId, myThere).call();
        partnerBalHere = await xpc.methods
          .getBalance(channelId, partnerHere)
          .call();
        partnerBalThere = await xpc.methods
          .getBalance(channelId, partnerThere)
          .call();
        a1_bal = await xpc.methods.getBalance(channelId, a1).call();
        a2_bal = await xpc.methods.getBalance(channelId, a2).call();
        b1_bal = await xpc.methods.getBalance(channelId, b1).call();
        b2_bal = await xpc.methods.getBalance(channelId, b2).call();

        // Update this state in localStorage
        updateLocalBalance(
          activeAccount,
          channelId,
          a1_bal,
          a2_bal,
          b1_bal,
          b2_bal,
          0
        );
      } else {
        if (offChainChannelData.me == "a1") {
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
      myBalHere =
        parseFloat(Web3.utils.fromWei(myBalHere, "ether")).toFixed(6) +
        " " +
        getMyCurrency();
      partnerBalHere =
        parseFloat(Web3.utils.fromWei(partnerBalHere, "ether")).toFixed(6) +
        " " +
        getMyCurrency();

      myBalThere =
        parseFloat(Web3.utils.fromWei(myBalThere, "ether")).toFixed(6) +
        " " +
        getTheirCurrency();
      partnerBalThere =
        parseFloat(Web3.utils.fromWei(partnerBalThere, "ether")).toFixed(6) +
        " " +
        getTheirCurrency();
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
  for (const id of toDelete) {
    delete channelMap[id];
    anyDeleted = true;
  }
  if (anyDeleted) {
    localStorage.setItem(activeAccount, JSON.stringify(channelMap));
    if (Object.keys(channelMap).length == 0) {
      localStorage.removeItem(activeAccount);

      for (let i = 1; i <= totalChannelLists; i++) {
        const chList = document.querySelector("#chlist_" + i);
        chList.innerHTML = "";
        const option = document.createElement("option");
        option.text = "No Channels";
        chList.add(option);
      }
    }
  }
}

async function performOffchainTransactionXpc() {
  if (!isWalletConnected()) return;
  const friend = document.querySelector("#peerlist_2").value;
  if (friend == "No Peers Connected") {
    addAlert("danger", "No Peer Found!", "Connect with a peer first");
    return;
  }

  const chlist = document.querySelector("#chlist_2");
  const channelId = parseInt(chlist.value);

  let transferValue1 = document.querySelector("#transferInput1").value; // transfer in your currency
  let transferValue2 = document.querySelector("#transferInput2").value; // transfer in remote currency
  if (transferValue1 == "" || transferValue2 == "") return;
  if (parseFloat(transferValue1) == 0 && parseFloat(transferValue2) == 0)
    return;
  transferValue1 = Web3.utils.toWei(transferValue1, "ether");
  transferValue2 = Web3.utils.toWei(transferValue2, "ether");

  // const onChainChannelData = await spc.methods.channels(channelId).call();
  const offChainChannelData = getLocalStorage()[channelId];

  let nonce = offChainChannelData.nonce; // from offchain data
  let a1b = offChainChannelData.a1_bal;
  let a2b = offChainChannelData.a2_bal;
  let b1b = offChainChannelData.b1_bal;
  let b2b = offChainChannelData.b2_bal;

  let myBalHere, myBalThere, partnerBalHere, partnerBalThere;

  if (offChainChannelData.me == "a1") {
    myBalHere = a1b;
    myBalThere = a2b;
    partnerBalHere = b1b;
    partnerBalThere = b2b;
  } else {
    myBalHere = b2b;
    myBalThere = b1b;
    partnerBalHere = a2b;
    partnerBalThere = a1b;
  }

  myBalHere = web3.utils
    .toBN(myBalHere)
    .sub(web3.utils.toBN(transferValue1))
    .toString();
  if (web3.utils.toBN(myBalHere).isNeg()) {
    addAlert(
      "danger",
      "Invalid Transfer!",
      "Insufficient funds",
      "animate__bounceIn"
    );
    return;
  }
  myBalThere = web3.utils
    .toBN(myBalThere)
    .sub(web3.utils.toBN(transferValue2))
    .toString();
  if (web3.utils.toBN(myBalThere).isNeg()) {
    addAlert(
      "danger",
      "Invalid Transfer!",
      "Insufficient funds",
      "animate__bounceIn"
    );
    return;
  }
  partnerBalHere = web3.utils
    .toBN(partnerBalHere)
    .add(web3.utils.toBN(transferValue1))
    .toString();
  partnerBalThere = web3.utils
    .toBN(partnerBalThere)
    .add(web3.utils.toBN(transferValue2))
    .toString();

  if (offChainChannelData.me == "a1") {
    a1b = myBalHere;
    a2b = myBalThere;
    b1b = partnerBalHere;
    b2b = partnerBalThere;
  } else {
    b2b = myBalHere;
    b1b = myBalThere;
    a2b = partnerBalHere;
    a1b = partnerBalThere;
  }

  nonce = parseInt(nonce) + 1;

  // console.log(channelId, a1b, a2b, b1b, b2b, nonce);

  const bpHash = await sigveri.methods
    .getMessageHashXpc(channelId, a1b, a2b, b1b, b2b, nonce)
    .call();
  console.log("signing:", bpHash);
  const sk = getLocalStorageKeyValue(activeAccount, channelId, "mySignerKey");
  const signature = web3.eth.accounts.sign(bpHash, sk).signature;
  console.log('signature:', signature);

  // console.log(`${offChainChannelData.mySigner} , ${channelId}, ${a1b}, ${a2b}, ${b1b}, ${b2b}, ${nonce}`);

  updateLocalBalance(activeAccount, channelId, a1b, a2b, b1b, b2b, nonce);

  const message = {
    type: "sendTxn",
    data: {
      id: channelId,
      nonce: nonce,
      a1b: a1b,
      a2b: a2b,
      b1b: b1b,
      b2b: b2b,
      mySignature: signature,
      transferValueMy: transferValue1,
      transferValueRemote: transferValue2,
    },
  };
  sendToPeer(friend, message);
  const tval1 = parseFloat(Web3.utils.fromWei(transferValue1, "ether")).toFixed(
    6
  );
  const tval2 = parseFloat(Web3.utils.fromWei(transferValue2, "ether")).toFixed(
    6
  );
  addAlert(
    "warning",
    `Offchain Transaction Sent: ` +
    `${tval1} ${getMyCurrency()}; ${tval2} ${getTheirCurrency()}`,
    '',
    'animate__bounceIn'
  );
}

async function performNetworkTransfer() {
  let receiver = document.querySelector("#receiver").value;
  receiver = receiver.toLowerCase();
  let transferValue = document.querySelector("#transferInput").value; // transfer in your currency
  if (transferValue == "") return;
  if (parseFloat(transferValue) == 0) return;
  transferValue = Web3.utils.toWei(transferValue, "ether");
  console.log(receiver);
  console.log(transferValue);
}

setTimeout(connectWallet, 500);

// setTimeout(() => console.clear(), 2000);
