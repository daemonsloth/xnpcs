// import logo from './logo.svg';
// import './App.css';
import {
  BrowserRouter as Router,
  Switch,
  Route,
  Redirect
} from "react-router-dom";
import SPC from './components/spc/SPC';
import React, { Component } from 'react'
import Main from "./components/Main";

// connectWallet();

export default class App extends Component {
  render() {
    return (
      <Router basename="/">
        <Switch>
          <Route exact path="/">
            <Redirect exact from="/" to="main" />
          </Route>
          <Route path="/main">
            <Main />
          </Route>
          <Route path="*">
            <div style={{color:"rgb(209, 90, 90)", padding:"20px"}}>
              <h2>
                (Assume some random error code here..!)
              </h2>
              <h1>
                What are you trying to do? Huhh?
              </h1>
              <h3>
                Just stop this mischief!
              </h3>
            </div>
          </Route>
        </Switch>
      </Router>
    );
  }
}
