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
        await fetchContracts();
        if (localStorage[activeAccount + "xpc"]) refreshChannels();
      } else return false;
    })
    .then(() => true)
    .catch((err) => {
      console.log(err);
    });
}

function loadContracts() {
  xpc = new web3.eth.Contract(XPC_CONTRACT_ABI, XPC_CONTRACT_ADDRESS);
  sigveri = new web3.eth.Contract(
    SIGVERI_CONTRACT_ABI,
    SIGVERI_CONTRACT_ADDRESS
  );
  ethrelay = new web3.eth.Contract(
    ETHRELAY_CONTRACT_ABI,
    ETHRELAY_CONTRACT_ADDRESS
  );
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

async function requestInitiation(friend) {
  if (!isWalletConnected()) return;
  const nextAvailableChannelId = await xpc.methods.totalChannels().call();
  console.log(friend);
  console.log("requesting channel at ", nextAvailableChannelId);
  if (friend == "No Peers Connected") {
    addAlert("danger", "No Peer Found!", "Connect with a peer first");
    return;
  }
  const signer_keypair = web3.eth.accounts.create(); // for signing offchain balance proof
  const new_keypair = web3.eth.accounts.create(); // for owning an address on other chain
  addChannelToLocalStorage(
    activeAccount,
    nextAvailableChannelId,
    signer_keypair,
    new_keypair,
    "a1"
  );
  const newObj = {
    id: nextAvailableChannelId,
    mySigner: signer_keypair.address,
    a1: activeAccount,
    a2: new_keypair.address,
  };
  const message = {
    type: "wantToInit",
    data: newObj,
  };
  sendToPeer(friend, message);
  addAlert(
    "info",
    `Initiation requested to ${friend}`,
    "Please wait for response..."
  );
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
      "Wait or try to create a new channel"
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

// builds a merkle proof from transaction hash
async function buildProof(txHash) {
  console.log("building merkle proof for: " + txHash);
  const tx = await web3.eth.getTransaction(txHash);
  const block = await web3.eth.getBlock(tx.blockNumber);

  var trie = new Trie();
  const txns = block.transactions; // all transaction hashes in this block
  for (let i = 0; i < txns.length; i++) {
    const currTxn = await web3.eth.getTransaction(txns[i]);
    const rlpEncodedTxn = createRLPTransaction(currTxn);
    const txReceipt = await web3.eth.getTransactionReceipt(txns[i]);
    const txIndex = txReceipt.transactionIndex;
    const path = toBuffer(RLP.encode(txIndex));
    await trie.put(path, rlpEncodedTxn);
  }
  const txReceipt = await web3.eth.getTransactionReceipt(txHash);

  let rlpTxn = createRLPTransaction(tx);
  let path = toBuffer(RLP.encode(txReceipt.transactionIndex));
  let nodes = await Trie.createProof(trie, path);
  nodes = arrToBufArr(RLP.encode(nodes));

  rlpTxn = "0x" + rlpTxn.toString("hex"); // value
  path = "0x" + path.toString("hex"); // value
  nodes = "0x" + nodes.toString("hex"); // value

  return {
    rlpTxn,
    path,
    nodes,
  };
}

async function fundChannel() {
  if (!isWalletConnected()) return;
  const chlist = document.querySelector("#chlist_1");
  const channelId = parseInt(chlist.value);
  let fundValue = document.querySelector("#fundInput").value;
  fundValue = Web3.utils.toWei(fundValue, "ether");
  //console.log(fundValue);
  // const mySigner = getLocalStorageKeyValue(activeAccount, channelId, "mySigner");

  addAlert(
    "info",
    "Please wait",
    `Channel ID:${channelId} funding is in progress..`
  );
  let estimatedGas;
  estimatedGas = await xpc.methods
    .fundChannel(channelId)
    .estimateGas({
      from: activeAccount,
      gasPrice: 20000000000,
      value: fundValue,
    });

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
    value: fundValue,
  };
  xpc.methods
    .fundChannel(channelId)
    .send(txnOptions)
    .on("confirmation", async (confirmationNumber, receipt) => {
      if (confirmationNumber > 0) return;
      addAlert(
        "success",
        `Channel ID:${channelId}  funded!`,
        "Once you receive merkle proof from partner initiate verification"
      );
      // send merkle proof to your friend
      const txnHash = receipt.transactionHash;
      const proof = await buildProof(txnHash);
      const friend = document.querySelector("#peerlist_3").value;
      const block = await web3.eth.getBlock(receipt.blockNumber);
      let rlpHeader = createRLPHeader(block);
      rlpHeader = "0x" + rlpHeader.toString("hex");
      const message = {
        type: "initFundVerify",
        data: {
          id: channelId,
          proof: proof,
          fundValue: fundValue,
          myAddr: activeAccount,
          header: rlpHeader,
          myBlockHash: block.hash,
        },
      };
      sendToPeer(friend, message);
    })
    .on("error", (error, receipt) => {
      addAlert(
        "danger",
        "Channel funding failed!",
        "Please refer to console logs.."
      );
      console.error(error);
      console.log(receipt);
    });
}

async function performOffchainTransaction() {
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

  // console.log(onChainChannelData);
  // console.log(offChainChannelData);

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

  const sk = getLocalStorageKeyValue(activeAccount, channelId, "mySignerKey");
  const bpHash = await sigveri.methods
    .getMessageHashXpc(channelId, a1b, a2b, b1b, b2b, nonce)
    .call();
  console.log("signing:", bpHash);
  const signature = web3.eth.accounts.sign(bpHash, sk).signature;
  // const signature  = await web3.eth.personal.sign(bpHash, activeAccount);
  // console.log(signature);

  updateLocalBalance(activeAccount, channelId, a1b, a2b, b1b, b2b, nonce);

  // // Add logic to send this balance proof signature to partner
  // // updateLocalBalance(partnerAddr, channelId, partnerBal, myBal, nonce);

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
    ''
  );
}

// to get [bal_a, bal_b] in that particular order
// this format is necessary when it comes to hashing and signing the data
async function getOrderedBalances(channelId) {
  const onChainChannelData = await spc.methods.channels(channelId).call();
  const offChainChannelData = JSON.parse(localStorage[activeAccount])[
    channelId
  ];

  const myBal = offChainChannelData.myBal;
  const partnerBal = offChainChannelData.partnerBal;

  const a = onChainChannelData.a;
  let bal_a, bal_b;
  if (activeAccount == a.toLowerCase()) {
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

  const offChainChannelData = JSON.parse(localStorage[activeAccount])[
    channelId
  ];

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
    estimatedGas = await spc.methods
      .initiateChannelWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature)
      .estimateGas({ from: activeAccount, gasPrice: 20000000000 });
  } catch (error) {
    addAlert(
      "danger",
      "Channel withdrawal failed!",
      " Please refer to console logs.."
    );
    console.error(error);
    return;
  }
  //console.log(estimatedGas);
  // estimatedGas = Math.floor(1.5 * estimatedGas);

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
  };
  spc.methods
    .initiateChannelWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature)
    .send(txnOptions)
    .on("confirmation", (confirmationNumber, receipt) => {
      if (confirmationNumber > 0) return;
      addAlert(
        "info",
        "Channel withdrawal initiated!",
        "Wait for your partner's validation"
      );
    })
    .on("error", (error, receipt) => {
      addAlert(
        "success",
        "Channel withdrawal failed!",
        "Please refer to console logs.."
      );
      console.error(error);
      console.log(receipt);
    });
}

async function validateWithdraw() {
  const channelId = document.querySelector("#chlist_3").value;

  const offChainChannelData = JSON.parse(localStorage[activeAccount])[
    channelId
  ];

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
    estimatedGas = await spc.methods
      .updateWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature)
      .estimateGas({ from: activeAccount, gasPrice: 20000000000 });
  } catch (error) {
    addAlert(
      "danger",
      "Channel withdrawal failed!",
      " Please refer to console logs.."
    );
    console.error(error);
    return;
  }

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
  };
  spc.methods
    .updateWithdraw(channelId, bal_a, bal_b, nonce, partnerSignature)
    .send(txnOptions)
    .on("confirmation", (confirmationNumber, receipt) => {
      if (confirmationNumber > 0) return;
      addAlert(
        "success",
        "Channel withdrawn!",
        "Your funds are back to your account"
      );
    })
    .on("error", (error, receipt) => {
      addAlert(
        "danger",
        "Channel withdrawal failed!",
        "Please refer to console logs.."
      );
      console.error(error);
      console.log(receipt);
    });
}

async function closeChannel() {
  const channelId = document.querySelector("#chlist_3").value;
  let estimatedGas;
  try {
    estimatedGas = await spc.methods
      .closeChannel(channelId)
      .estimateGas({ from: activeAccount, gasPrice: 20000000000 });
  } catch (error) {
    addAlert(
      "danger",
      "Channel withdrawal failed!",
      " Please refer to console logs.."
    );
    console.error(error);
    return;
  }

  const txnOptions = {
    from: activeAccount,
    gasLimit: estimatedGas,
    gasPrice: 20000000000,
  };
  spc.methods
    .closeChannel(channelId)
    .send(txnOptions)
    .on("confirmation", (confirmationNumber, receipt) => {
      if (confirmationNumber > 0) return;
      addAlert(
        "success",
        "Channel withdrawn!",
        " Your funds are back to your account."
      );
    })
    .on("error", (error, receipt) => {
      addAlert(
        "danger",
        "Channel withdrawal failed!",
        "Please refer to console logs.."
      );
      console.error(error);
      console.log(receipt);
    });
}

async function fetchContracts() {
  const addresssesUrl = "../contract_addresses.json";
  const xpcAbiUrl = "../abi/xpc.json";
  const signVeriAbiUrl = "../abi/signverification.json";
  const ethrelayAbiUrl = "../abi/ethrelay.json";

  let data = await fetch(addresssesUrl);
  const addresses = await data.json();
  console.log(addresses);

  let currentPort = window.location.host;
  currentPort = parseInt(currentPort.slice(-4));
  if (currentPort < 8100) {
    SIGVERI_CONTRACT_ADDRESS = addresses.sigveri[0];
    XPC_CONTRACT_ADDRESS = addresses.xpc[0];
    ETHRELAY_CONTRACT_ADDRESS = addresses.ethrelay[0];
  } else {
    SIGVERI_CONTRACT_ADDRESS = addresses.sigveri[1];
    XPC_CONTRACT_ADDRESS = addresses.xpc[1];
    ETHRELAY_CONTRACT_ADDRESS = addresses.ethrelay[1];
  }

  data = await fetch(xpcAbiUrl);
  XPC_CONTRACT_ABI = await data.json();

  data = await fetch(signVeriAbiUrl);
  SIGVERI_CONTRACT_ABI = await data.json();

  data = await fetch(ethrelayAbiUrl);
  ETHRELAY_CONTRACT_ABI = await data.json();

  loadContracts();
}

setTimeout(connectWallet, 500);

// setTimeout(() => console.clear(), 2000);
