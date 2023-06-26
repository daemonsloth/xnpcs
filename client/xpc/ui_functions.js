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

function updateOffChainTransferUI() {
  const showBpPlace = document.querySelector("#bp_data");
  showBpPlace.innerHTML = "";
  showBpPlace.style.display = "none";
}

window.ethereum.on('accountsChanged', function (accounts) {
  if(accounts[0]) {
    activeAccount = accounts[0].toLowerCase();
    updateUIforAccountStatus();
    if(localStorage[activeAccount + "xpc"]) refreshChannels();
  } else {
    updateUIforAccountDisconnected();
  }
});

window.ethereum.on('disconnect', function (accounts) {
  updateUIforAccountDisconnected();
})

function displaySpinner(elementId, message) {
  const spinnerTag = `<div class="loader animate__animated animate__fadeIn">
                        <div class="spinner-border" role="status"></div> 
                        <div style="transform: translate(10px, -7px); display: inline-block;">
                          <span>${message}...</span>
                        </div>
                      </div>`;
  const parent = document.querySelector("#"+elementId);
  parent.innerHTML = spinnerTag;
}

function hideSpinner(elementId) {
  const parent = document.querySelector("#"+elementId);
  // parent.innerHTML = "";
  const spinnerElement = parent.firstChild;
}

function createElementFromHTML(htmlString) {
  var div = document.createElement('div');
  div.innerHTML = htmlString.trim();
  return div.firstChild;
}

// essentially creates disappearing notifications
function addAlert(alertType, primaryMessage, secondayMesssage, animationName) {
  let animation = animationName ? animationName : "animate__bounceInDown";
  const elementTag = `<div class="alert alert-${alertType} alert-dismissible fade show animate__animated ${animation}" role="alert">
                        <strong>${primaryMessage}</strong> ${secondayMesssage}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                      </div>`;
  const alertElement = createElementFromHTML(elementTag);
  setTimeout((element) => {
    element.classList.add("animate__bounceOutDown");
    setTimeout(elmt => {
      elmt.remove();
    }, 2000, element);
  }, 15000, alertElement);
  const parent = document.querySelector("#all_alerts");
  parent.prepend(alertElement);
  // parent.innerHTML = elementTag + parent.innerHTML;
}