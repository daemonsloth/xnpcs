function updateLocalBalance(address, channelId, a1_bal, a2_bal, b1_bal, b2_bal, nonce, partnerSignature) {
  address = address.toLowerCase() + "xpc";
  const channelMap = JSON.parse(localStorage[address.toLowerCase()]);
  channelMap[channelId].a1_bal = a1_bal;
  channelMap[channelId].a2_bal = a2_bal;
  channelMap[channelId].b1_bal = b1_bal;
  channelMap[channelId].b2_bal = b2_bal;
  channelMap[channelId].nonce = nonce;
  if(partnerSignature) channelMap[channelId].partnerSignature = partnerSignature;
  localStorage.setItem(address.toLowerCase(), JSON.stringify(channelMap));
}

function addChannelToLocalStorage(myAddr, channelId, signer_keypair, new_keypair, me) { // adds new channelId for given address (for xpc)
  const mySigner = signer_keypair.address;
  const mySignerKey = signer_keypair.privateKey;
  const myOtherAddress = new_keypair.address;
  const myOtherAddressKey = new_keypair.privateKey;
  myAddr = myAddr.toLowerCase() + "xpc"; // To differentiate from SPC channels
  const newObj = {
    id: channelId,
    nonce: 0,
    a1_bal: '0',
    a2_bal: '0',
    b1_bal: '0',
    b2_bal: '0',
    mySigner: mySigner,
    mySignerKey: mySignerKey,
    myOtherAddressKey: myOtherAddressKey
  };
  if(me == "a1") {
    newObj.a1 = activeAccount;
    newObj.a2 = myOtherAddress;
    newObj.me = me;
  } else if(me == "b2") {
    newObj.b1 = myOtherAddress;
    newObj.b2 = activeAccount;
    newObj.me = me;
  }
  if(localStorage[myAddr]) { // cross-chain channels already exists for this address
    const channelMap = JSON.parse(localStorage[myAddr]);
    channelMap[channelId] = newObj;
    localStorage.setItem(myAddr, JSON.stringify(channelMap));
  } else { // first channel being added
    const newMap = { [channelId] : newObj };
    localStorage.setItem(myAddr, JSON.stringify(newMap));
  }
}

function getLocalStorage() {
  if(activeAccount == NULL_ACC) return false;
  if(localStorage.length == 0) return false;
  if(!localStorage[activeAccount + "xpc"]) return false;
  const channelMap = JSON.parse(localStorage[activeAccount + "xpc"]);
  return channelMap;
}

// to interact with specific key-value pair of a particular channel
function setLocalStorageKeyValue(account, channelId, key, value) {
  account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  channelMap[channelId][key] = value;
  localStorage.setItem(account, JSON.stringify(channelMap));
}

function getLocalStorageKeyValue(account, channelId, key) {
  account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  const value = channelMap[channelId][key];
  return value;
}

function resetLocalStateNonce(channelId) {
  setLocalStorageKeyValue(activeAccount, channelId, "nonce", 0);
}

function deleteChannelFromLocal(channelId) {
  const keyVal = activeAccount+"xpc";
  const channelMap = JSON.parse(localStorage[keyVal]);
  console.log(channelMap);
  delete channelMap[channelId];
  console.log(channelMap);
  if(Object.keys(channelMap).length == 0) {
    localStorage.removeItem(keyVal);
  }
  localStorage.setItem(keyVal, JSON.stringify(channelMap));
}