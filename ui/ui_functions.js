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
    activeAccount = accounts[0].toLowerCase();
    updateUIforAccountStatus();
    if(localStorage[activeAccount]) refreshChannels();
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
  const elementTag = `<div class="alert alert-${alertType} alert-dismissible fade show animate__animated animate__fadeInDown" role="alert">
                        <strong>${primaryMessage}</strong> ${secondayMesssage}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                      </div>`;
  const alertElement = createElementFromHTML(elementTag);
  const parent = document.querySelector("#all_alerts");
  parent.prepend(alertElement);
  // parent.innerHTML = elementTag + parent.innerHTML;
}