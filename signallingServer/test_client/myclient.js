const server = new WebSocket('ws://localhost:9090'); 
let username = false;

const connections = {};

function send(message) {
  message.name = username;
  server.send(JSON.stringify(message));
}

function register() {
  username = document.querySelector("#uname").value;
  if(username.length > 0) {
    send({
      type: "login",
      name: username
    });
  }
}

async function connect() {
  if(!username) {
    alert("please register first");
    return;
  }
  const friend = document.querySelector("#fname").value;
  if(friend.length <= 0) return;
  connections[friend] = {}; 
  var configuration = { 
    "iceServers": [{ "url": "stun:stun2.1.google.com:19302" }] 
 };
  const conn = new RTCPeerConnection(configuration);
  conn.dc = conn.createDataChannel("channel");
  conn.dc.onmessage = e => {console.log("msg:",e.data)};
  conn.dc.onopen = e => console.log("conn opened");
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

function handleLogin(success) {
  if(success == false) {
    console.error("server: username already exists");
    username = false;
  } else {
    console.log("server: username successfully registered");
  }
}

async function handleOffer(offer, friend) {
  const conn = new RTCPeerConnection();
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
    conn.dc.onmessage = e => console.log("msg: ", e.data);
    conn.dc.onopen = e => console.log("conn opened");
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

async function handleAnswer(answer, friend) {
  answer = JSON.parse(answer);
  connections[friend].conn.setRemoteDescription(answer);
}