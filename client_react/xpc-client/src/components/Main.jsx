import MediatedTransfer from "./mediatedTransfer/MediatedTransfer";
import PeerManagement from "./peerManagement/PeerManagement";
import XPC from "./xpc/XPC";
import SPC from "./spc/SPC";

import {
  BrowserRouter as Router,
  Switch,
  Route,
  Redirect,
  NavLink
} from "react-router-dom";

export default function Main() {
  return (
    <div>
      <div
        className="mt-4 p-5 bg-dark text-white jumbotron"
      >
        <div className="container">
          <h1 className="display-4">XPC Client</h1>
          <p className="lead">Interface for interacting with SPC & XPC Contracts</p>
          <button
            className="btn btn-secondary"
            id="conwall"
          >
            Connect Wallet
          </button>
          <br />
          Active Wallet Address :{" "}
          <span id="myAddrText">No Wallet Connected</span>
          <br /> <br />
          Active Username : <span id="uname_show">No Username</span>
          <br /><br />
          <ul className="nav nav-pills">
            <NavLink exact activeClassName="activeMenu" to="/main">
              <li className="nav-item">
                <button className="nav-link btn btn-secondary" type="button">
                  Peer Management
                </button>
              </li>
            </NavLink>
            <NavLink exact activeClassName="activeMenu" to="/main/mediatedtransfer">
              <li className="nav-item">
                <button className="nav-link btn btn-secondary"  type="button">
                  Mediated Transfer
                </button>
              </li>
            </NavLink>
            <NavLink activeClassName="activeMenu" to="/main/spc">
              <li className="nav-item">
                <button className="nav-link btn btn-secondary"  type="button">
                  SPC
                </button>
              </li>
            </NavLink>
            <NavLink activeClassName="activeMenu" to="/main/xpc">
              <li className="nav-item">
                <button className="nav-link btn btn-secondary" type="button">
                  XPC
                </button>
              </li>
            </NavLink>
          </ul>
        </div>


      </div>
      <div className="container">
        <Switch>
          <Route exact path="/main" component={PeerManagement} />
          <Route exact path="/main/mediatedtransfer" component={MediatedTransfer} />
          <Route path="/main/spc" component={SPC} />
          <Route path="/main/xpc" component={XPC} />
        </Switch>
      </div>
    </div>
  )
}
