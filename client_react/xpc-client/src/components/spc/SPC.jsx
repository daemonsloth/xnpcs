import CreateChannel from './CreateChannel';
import FundChannel from './FundChannel';
import ViewChannels from './ViewChannels';
import OffchainTransaction from './OffchainTransaction';
import WithdrawChannel from './WithdrawChannel';

import {
  BrowserRouter as Router,
  Switch,
  Route,
  Redirect,
  NavLink
} from "react-router-dom";

export default function SPC() {
  return (
    <div>
      <h1>SPC Component</h1>
      <ul className="nav nav-pills">
        <NavLink exact activeClassName="activeMenu" to="/main/spc/create-channel">
          <li className="nav-item">
            <button className="nav-link btn btn-secondary" type="button">
              Create Channel
            </button>
          </li>
        </NavLink>
        <NavLink exact activeClassName="activeMenu" to="/main/spc/view-channels">
          <li className="nav-item">
            <button className="nav-link btn btn-secondary"  type="button">
              View Channels
            </button>
          </li>
        </NavLink>
        <NavLink exact activeClassName="activeMenu" to="/main/spc/fund-channel">
          <li className="nav-item">
            <button className="nav-link btn btn-secondary"  type="button">
              Fund Channel
            </button>
          </li>
        </NavLink>
        <NavLink exact activeClassName="activeMenu" to="/main/spc/offchain-transaction">
          <li className="nav-item">
            <button className="nav-link btn btn-secondary" type="button">
              Offchain Transaction
            </button>
          </li>
        </NavLink>
        <NavLink exact activeClassName="activeMenu" to="/main/spc/withdraw-channel">
          <li className="nav-item">
            <button className="nav-link btn btn-secondary" type="button">
              Withdraw
            </button>
          </li>
        </NavLink>
      </ul>
      <div>
        <Switch>
          <Route exact path="/main/spc/create-channel" component={CreateChannel} />
          <Route exact path="/main/spc/view-channels" component={ViewChannels} />
          <Route exact path="/main/spc/fund-channel" component={FundChannel} />
          <Route exact path="/main/spc/offchain-transaction" component={OffchainTransaction} />
          <Route exact path="/main/spc/withdraw-channel" component={WithdrawChannel} />
        </Switch>
      </div>
    </div>
  )
}