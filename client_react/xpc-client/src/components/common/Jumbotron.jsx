
export default function Jumbotron(props) {
  return (
    <div
      className="mt-4 p-5 bg-dark text-white jumbotron"
    >
      <div className="container">
        <h1 className="display-4">XPC Client</h1>
        <p className="lead">Interface for interacting with payment channel contracts</p>
        <button
          className="btn btn-secondary"
          id="conwall"
          onclick="connectWallet()"
        >
          Connect Wallet
        </button>
        <br />
        Active Wallet Address :{" "}
        <span id="myAddrText">No Wallet Connected</span>
        <br /> <br />
        Active Username : <span id="uname_show">No Username</span>
      </div>
    </div>
  )
}
