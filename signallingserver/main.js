let WebSocketServer = require('ws').Server;
 
const PORT = 9090;

let wss = new WebSocketServer({port: PORT});
console.log("Signalling server started on port " + PORT + "..");

const users = {};

function sendTo(connection, message) { 
  connection.send(JSON.stringify(message)); 
}

wss.on('connection', (connection) => {

  console.log("user connected to server");

  connection.on("message", (message) => {
    let data;
    try {
      data = JSON.parse(message);
    } catch {
      console.log("invalid json");
      data = {};
    }
    const username = data.name;
    const type = data.type;
    if(type == "login") {
      console.log("user login attempted:", data.name);

      if(users[username]) { // username already exists
        sendTo(connection, {
          type: "login",
          success: false
        });
      } else {
        users[username] = connection;
        connection.name = username;
        sendTo(connection, {
          type: "login",
          success: true
        });
        console.log("user logged:", data.name);
      }

    } else if(type == "offer") {
      const friend = data.friend;
      console.log("Sending offer from "+username+" to "+friend);
      const friendConn = users[friend];
      if(friendConn != null) {
        connection.friend = friend;
        sendTo(friendConn, {
          type: "offer",
          offer: data.offer,
          name: username
        });
      }
    } else if(type == "answer") {
      const friend = data.friend;
      console.log("Sending answer from "+username+" to "+friend);
      const friendConn = users[friend];
      if(friendConn != null) {
        connection.friend = friend;
        sendTo(friendConn, {
          type: "answer",
          answer: data.answer,
          name: username
        });
      }
    }

  });

  connection.on("close", () => {
    if(connection.name) { 
      delete users[connection.name]; 
      console.log("deleting "+connection.name);
      if(connection.friend) {
        console.log("Disconnecting from ", connection.friend); 
        const friendConn = users[connection.friend]; 
        friendConn.friend = null;
     
        if(friendConn != null) {
          sendTo(friendConn, {
            type: "leave" 
          }); 
        }  
      } 
    }
  });

});