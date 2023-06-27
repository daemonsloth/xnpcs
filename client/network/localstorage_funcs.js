function updateLocalBalanceXpc(address, channelId, a1_bal, a2_bal, b1_bal, b2_bal, nonce, partnerSignature) {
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

function updateLocalBalanceSpc(address, channelId, myBal, partnerBal, nonce, partnerSignature) {
  const channelMap = JSON.parse(localStorage[address.toLowerCase()]);
  channelMap[channelId].myBal = myBal;
  channelMap[channelId].partnerBal = partnerBal;
  channelMap[channelId].nonce = nonce;
  if(partnerSignature) channelMap[channelId].partnerSignature = partnerSignature;
  localStorage.setItem(address.toLowerCase(), JSON.stringify(channelMap));
}

function getLocalStorage(xpc) {
  let adddress = activeAccount;
  if(xpc) adddress = adddress + "xpc";
  if(activeAccount == NULL_ACC) return false;
  if(localStorage.length == 0) return false;
  if(!localStorage[adddress]) return false;
  const channelMap = JSON.parse(localStorage[adddress]);
  return channelMap;
}

// to interact with specific key-value pair of a particular channel
function setLocalStorageKeyValue(account, channelId, key, value, xpc) {
  if(xpc) account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  channelMap[channelId][key] = value;
  localStorage.setItem(account, JSON.stringify(channelMap));
}

function getLocalStorageKeyValue(account, channelId, key, xpc) {
  if(xpc) account = account + "xpc";
  const channelMap = JSON.parse(localStorage[account]);
  const value = channelMap[channelId][key];
  return value;
}

function resetLocalStateNonce(channelId, xpc) {
  let address = activeAccount;
  if(xpc) address = address + "xpc";
  setLocalStorageKeyValue(address, channelId, "nonce", 0);
}

function deleteChannelFromLocal(channelId, xpc) {
  let keyVal = activeAccount;
  if(xpc) keyVal = keyVal + "xpc";
  const channelMap = JSON.parse(localStorage[keyVal]);
  console.log(channelMap);
  delete channelMap[channelId];
  console.log(channelMap);
  if(Object.keys(channelMap).length == 0) {
    localStorage.removeItem(keyVal);
  }
  localStorage.setItem(keyVal, JSON.stringify(channelMap));
}