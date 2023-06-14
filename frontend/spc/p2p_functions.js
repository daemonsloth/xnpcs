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
  if(username.length > 0) {
    send({
      type: "login",
      name: username
    });
  }
}

function updateUIforPeerList(friend) {
  let peerList = document.querySelector("#peerlist_1");
  let isFirstPeer = false;
  if(peerList.value == "No Peers Connected") isFirstPeer = true;
  if(isFirstPeer) peerList.innerHTML = "";
  const option1 = document.createElement("option"); // updating selection lists
  option1.text = friend;
  peerList.add(option1);

  peerList = document.querySelector("#peerlist_2");
  isFirstPeer = false;
  if(peerList.value == "No Peers Connected") isFirstPeer = true;
  if(isFirstPeer) peerList.innerHTML = "";
  const option2 = document.createElement("option");
  option2.text = friend;
  peerList.add(option2);
}

async function connectionOpenHandler(friend) {
  addAlert("info", friend + " Connected!", "You may now open channels with them.")
  updateUIforPeerList(friend);
}

async function connectPeer(friend) {
  if(!username) {
    alert("Please register first");
    return;
  }
  // const friend = document.querySelector("#fname").value;
  if(friend.length <= 0) return;
  connections[friend] = {}; 
  var configuration = { 
    "iceServers": [{ "url": "stun:stun2.1.google.com:19302" }] 
 };
  const conn = new RTCPeerConnection(configuration);
  conn.me = username;
  conn.friend = friend;
  conn.dc = conn.createDataChannel("channel");
  conn.dc.onmessage = e => handlePeerMessage(e.data, conn);
  conn.dc.onopen = e => connectionOpenHandler(friend);
  conn.onicecandidate = e => {
    console.log(JSON.stringify(conn.localDescription))
    connections[friend].offer_sdp = JSON.stringify(conn.localDescription);
  };
  await conn.createOffer().then(offer => conn.setLocalDescription(offer));
  await new Promise(resolve => setTimeout(resolve, 100));

  send({
    type: "offer",
    offer: connections[friend].offer_sdp,
    friend: friend
  });

  connections[friend].conn = conn;
}

server.onmessage = (msg) => {
  console.log("got message", msg.data);
  const data = JSON.parse(msg.data);
  const type = data.type;
  if(type == "login") handleLogin(data.success);
  else if(type == "offer") handleOffer(data.offer, data.name);
  else if(type == "answer") handleAnswer(data.answer, data.name);
  else {

  }
};

function updateUIforUsername() {
  document.querySelector("#uname_show").innerHTML = username;
}

function handleLogin(success) {
  if(success == false) {
    console.error("server: username already exists");
    addAlert("danger", username+" already exists!", "Try again with different username.");
    username = false;
  } else {
    console.log("server: username successfully registered");
    addAlert("success", username+" registered!", "You may now share this username with your friend.");
    updateUIforUsername();
  }
}

function genUsername() {
  const adjectives = ["adorable", "beaming", "divine", "fearless", "fabulous", "Humongous", "Jubilant", "Kind", "curious", "brave"];
  const nouns = ["bear", "lion", "bambi", "cartoon", "munchkin", "fox", "panda", "monkey", "coco", "puppy", "Firefly", "raven", "Birdie", "bee"];
  const rA = Math.floor(Math.random()*adjectives.length);
  const rB = Math.floor(Math.random()*nouns.length);
  let word1 = adjectives[rA].toLowerCase();
  let word2 = nouns[rB].toLowerCase();
  word2 = word2.charAt(0).toUpperCase() + word2.slice(1);
  const d1 = Math.floor(Math.random()*10);
  const d2 = Math.floor(Math.random()*10);
  const name = word1 + word2 + d1 + d2;
  document.querySelector("#uname").value = name;
}

// For WebRTC Offer
async function handleOffer(offer, friend) {
  const conn = new RTCPeerConnection();
  conn.me = username;
  conn.friend = friend;
  offer = JSON.parse(offer);
  console.log(offer.sdp);
  console.log(offer.type);
  connections[friend] = {};
  conn.onicecandidate = e => {
    console.log(JSON.stringify(conn.localDescription))
    connections[friend].answer_sdp = JSON.stringify(conn.localDescription);
  };
  conn.ondatachannel = e => {
    conn.dc = e.channel;
    conn.dc.onmessage = e => handlePeerMessage(e.data, conn);
    conn.dc.onopen = e => connectionOpenHandler(friend);
  }
  await conn.setRemoteDescription(offer).then(a => console.log("offer set"));
  await conn.createAnswer().then(a => conn.setLocalDescription(a));
  await new Promise(resolve => setTimeout(resolve, 100));
  send({
    type: "answer",
    answer: connections[friend].answer_sdp,
    friend: friend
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
  if(type == "initChannel") handlePeerInitChannel(message.data, conn);
  else if(type == "acceptChannel") handlePeerAcceptChannel(message.data);
  else if(type == "sendTxn") handlePeerSendTxn(message.data, conn);
  else if(type == "acceptTxn") handlePeerAcceptTxn(message.data);
}

function handlePeerInitChannel(data, conn) {
  const keypair = web3.eth.accounts.create(); // newly generated for signing offchain transactions
  const mySigner = keypair.address;

  const channelId = data.id;
  addChannelToLocalStorage(activeAccount, channelId, keypair);

  const partnerSinger = data.mySigner;
  setLocalStorageKeyValue(activeAccount, channelId, "partnerSinger", partnerSinger);

  addAlert("info",`ChannelID: ${channelId} initiated from `+conn.friend+".", `You can proceed to fund the channel.`);

  const message = {
    type: "acceptChannel",
    data: {
      id: channelId,
      mySigner: mySigner
    }
  };
  sendToPeer(conn.friend, message);
  // conn.dc.send(JSON.stringify(message));
}

function handlePeerAcceptChannel(data, conn) {
  const channelId = data.id;
  const partnerSigner = data.mySigner;
  setLocalStorageKeyValue(activeAccount, channelId, "partnerSigner", partnerSigner);
}

async function handlePeerSendTxn(data, conn) {
  const channelId = data.id;
  const nonce = data.nonce;
  const myBal = data.partnerBal;
  const partnerBal = data.myBal;
  const partnerSignature = data.mySignature;
  updateLocalBalance(activeAccount, channelId, myBal, partnerBal, nonce, partnerSignature);

  const onChainChannelData = await spc.methods.channels(channelId).call();
  const a = onChainChannelData.a;
  const b = onChainChannelData.b;
  let bal_a, bal_b;
  if(activeAccount == a.toLowerCase()) {
    bal_a = myBal;
    bal_b = partnerBal;
  } else {
    bal_a = partnerBal;
    bal_b = myBal;
  }

  const bpHash = await sigveri.methods.getMessageHash(channelId, bal_a, bal_b, nonce).call();
  console.log("signing:", bpHash);
  const pk = getLocalStorageKeyValue(activeAccount, channelId, "mySignerKey");
  const signature = web3.eth.accounts.sign(bpHash, pk).signature;

  const transferValue = data.transferValue;
  const tval = parseFloat(Web3.utils.fromWei(transferValue, 'ether')).toFixed(6);
  addAlert("success", `Offchain Transaction Received: ${tval} ETH`, " Check your channel state");

  const message = {
    type: "acceptTxn",
    data: {
      id: channelId,
      mySignature: signature
    }
  };

  sendToPeer(conn.friend, message);
}

function handlePeerAcceptTxn(data) {
  const channelId = data.id;
  const partnerSignature = data.mySignature;
  setLocalStorageKeyValue(activeAccount, channelId, "partnerSignature", partnerSignature);
}

// Quick setup - automatically creates and connects two peers
// Only for development/testing purposes
async function quickSetup() {
  let tempname, tempfriend;
  if(window.location.host == "localhost:8181") {
    tempname = "jack";
    tempfriend = "sid";
  } else {
    tempname = "sid";
    tempfriend = "jack";
  }
  await new Promise(resolve => setTimeout(resolve, 1000));
  registerUser(tempname);
  await new Promise(resolve => setTimeout(resolve, 1000));
  if(window.location.host == "localhost:8181") connectPeer(tempfriend);
}

// quickSetup();