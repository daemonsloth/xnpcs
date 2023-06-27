const SIGNALLING_SERVER_ADDRESS = "ws://localhost:9090";
const server = new WebSocket(SIGNALLING_SERVER_ADDRESS);
const NULL_USER = "No Username";
let username = false;

const connections = {};

function send(message) {
  message.name = username;
  server.send(JSON.stringify(message));
}

function registerUser(uname) {
  // username = document.querySelector("#uname").value;
  username = uname;
  console.log(username);
  if (username.length > 0) {
    send({
      type: "login",
      name: username,
    });
  }
}

function updateUIforPeerList(friend) {
  for (let i = 1; i <= 4; i++) {
    let peerList = document.querySelector("#peerlist_" + i);
    let isFirstPeer = false;
    if (peerList.value == "No Peers Connected") isFirstPeer = true;
    if (isFirstPeer) peerList.innerHTML = "";
    const option = document.createElement("option"); // updating selection lists
    option.text = friend;
    peerList.add(option);
  }
}

async function connectionOpenHandler(friend) {
  addAlert(
    "info",
    friend + " Connected!",
    "Hurray!"
  );
  updateUIforPeerList(friend);
}

async function connectPeer(friend) {
  if (!username) {
    alert("Please register first");
    return;
  }
  // const friend = document.querySelector("#fname").value;
  if (friend.length <= 0) return;
  connections[friend] = {};
  var configuration = {
    iceServers: [{ url: "stun:stun2.1.google.com:19302" }],
  };
  const conn = new RTCPeerConnection(configuration);
  conn.me = username;
  conn.friend = friend;
  conn.dc = conn.createDataChannel("channel");
  conn.dc.onmessage = (e) => handlePeerMessage(e.data, conn);
  conn.dc.onopen = (e) => connectionOpenHandler(friend);
  conn.onicecandidate = (e) => {
    // console.log(JSON.stringify(conn.localDescription))
    connections[friend].offer_sdp = JSON.stringify(conn.localDescription);
  };
  await conn.createOffer().then((offer) => conn.setLocalDescription(offer));
  await new Promise((resolve) => setTimeout(resolve, 100));

  send({
    type: "offer",
    offer: connections[friend].offer_sdp,
    friend: friend,
  });

  connections[friend].conn = conn;
}

server.onmessage = (msg) => {
  // console.log("got message", msg.data);
  const data = JSON.parse(msg.data);
  const type = data.type;
  if (type == "login") handleLogin(data.success);
  else if (type == "offer") handleOffer(data.offer, data.name);
  else if (type == "answer") handleAnswer(data.answer, data.name);
  else {
  }
};

function updateUIforUsername() {
  document.querySelector("#uname_show").innerHTML = username;
}

function handleLogin(success) {
  if (success == false) {
    console.error("server: username already exists");
    addAlert(
      "danger",
      username + " already exists!",
      "Try again with different username."
    );
    username = false;
  } else {
    console.log("server: username successfully registered");
    addAlert(
      "success",
      username + " registered!",
      "You may now share this username with your friend."
    );
    updateUIforUsername();
  }
}

function genUsername() {
  const adjectives = [
    "adorable",
    "beaming",
    "divine",
    "fearless",
    "fabulous",
    "Humongous",
    "Jubilant",
    "Kind",
    "curious",
    "brave",
  ];
  const nouns = [
    "bear",
    "lion",
    "bambi",
    "cartoon",
    "munchkin",
    "fox",
    "panda",
    "monkey",
    "coco",
    "puppy",
    "Firefly",
    "raven",
    "Birdie",
    "bee",
  ];
  const rA = Math.floor(Math.random() * adjectives.length);
  const rB = Math.floor(Math.random() * nouns.length);
  let word1 = adjectives[rA].toLowerCase();
  let word2 = nouns[rB].toLowerCase();
  word2 = word2.charAt(0).toUpperCase() + word2.slice(1);
  const d1 = Math.floor(Math.random() * 10);
  const d2 = Math.floor(Math.random() * 10);
  const name = word1 + word2 + d1 + d2;
  document.querySelector("#uname").value = name;
}

// For WebRTC Offer
async function handleOffer(offer, friend) {
  const conn = new RTCPeerConnection();
  conn.me = username;
  conn.friend = friend;
  offer = JSON.parse(offer);
  // console.log(offer.sdp);
  // console.log(offer.type);
  connections[friend] = {};
  conn.onicecandidate = (e) => {
    // console.log(JSON.stringify(conn.localDescription))
    connections[friend].answer_sdp = JSON.stringify(conn.localDescription);
  };
  conn.ondatachannel = (e) => {
    conn.dc = e.channel;
    conn.dc.onmessage = (e) => handlePeerMessage(e.data, conn);
    conn.dc.onopen = (e) => connectionOpenHandler(friend);
  };
  await conn.setRemoteDescription(offer).then((a) => console.log("offer set"));
  await conn.createAnswer().then((a) => conn.setLocalDescription(a));
  await new Promise((resolve) => setTimeout(resolve, 100));
  send({
    type: "answer",
    answer: connections[friend].answer_sdp,
    friend: friend,
  });

  connections[friend].conn = conn;
}

// For WebRTC Answer
async function handleAnswer(answer, friend) {
  answer = JSON.parse(answer);
  connections[friend].conn.setRemoteDescription(answer);
}

function handlePeerMessage(message, conn) {
  message = JSON.parse(message);
  console.log("message received:");
  console.log(message);
  const type = message.type;
  if (type == "sendTxn") handlePeerSendTxn(message.data, conn);
  else if (type == "acceptTxn") handlePeerAcceptTxn(message.data);
}



function sleep(delay) {
  return new Promise((resolve) => setTimeout(resolve, delay));
}


async function handlePeerSendTxn(data, conn) {
  console.log("received off-chain tranasaction");
  const channelId = data.id;
  const nonce = data.nonce;
  const a1b = data.a1b;
  const a2b = data.a2b;
  const b1b = data.b1b;
  const b2b = data.b2b;
  const partnerSignature = data.mySignature;
  updateLocalBalance(
    activeAccount,
    channelId,
    a1b,
    a2b,
    b1b,
    b2b,
    nonce,
    partnerSignature
  );

  const bpHash = await sigveri.methods
    .getMessageHashXpc(channelId, a1b, a2b, b1b, b2b, nonce)
    .call();
  console.log("signing:", bpHash);
  const sk = getLocalStorageKeyValue(activeAccount, channelId, "mySignerKey");
  const signature = web3.eth.accounts.sign(bpHash, sk).signature;
  console.log("signature:",signature);

  const transferValue1 = data.transferValueRemote;
  const transferValue2 = data.transferValueMy;
  const tval1 = parseFloat(Web3.utils.fromWei(transferValue1, "ether")).toFixed(6);
  const tval2 = parseFloat(Web3.utils.fromWei(transferValue2, "ether")).toFixed(6);
  addAlert(
    "success",
    `Offchain Transaction Received: `+
    `${tval1} ${getMyCurrency()}; ${tval2} ${getTheirCurrency()}`,
    ''
  );

  const message = {
    type: "acceptTxn",
    data: {
      id: channelId,
      mySignature: signature,
    },
  };

  sendToPeer(conn.friend, message);
}

function handlePeerAcceptTxn(data) {
  const channelId = data.id;
  const partnerSignature = data.mySignature;
  setLocalStorageKeyValue(
    activeAccount,
    channelId,
    "partnerSignature",
    partnerSignature
  );
  console.log('partner signature received');
}


// Quick setup - automatically creates and connects two peers
// Only for development/testing purposes
async function quickSetup() {
  window.scrollBy(0, 210);
  let tempname, tempfriend;
  let currentPort = window.location.host;
  currentPort = currentPort.slice(-4);
  if (currentPort == "8181") {
    tempname = "jack";
    tempfriend = "sid";
  } else {
    tempname = "sid";
    tempfriend = "jack";
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
  registerUser(tempname);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  if (currentPort == "8181") connectPeer(tempfriend);
}

// quickSetup();
