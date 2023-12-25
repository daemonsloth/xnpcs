
# XNPCS : Cross-Network Payment Channel System

XNPCS includes an implementation of CCPC cross-chain payment channel protocol which was developed as part of my research project at IITB. This GitHub repository serves as a reference implementation for the protocol, providing a comprehensive codebase and a documentation for easy understanding and adoption.

The protocol focuses on enabling seamless and secure payment transactions between different blockchain networks. XNPCS, as an implementation of this protocol, aims to showcase its capabilities and serve as a practical example of its functionality.

## Getting Started

You need to have the following tools installed:
- [Ganache](https://trufflesuite.com/ganache/) or [Geth](https://geth.ethereum.org/)
- [Node.js](https://nodejs.org/en)

*For development and testing purposes, running it with Ganache is recommended. Following Setup guide focuses on running this project locally with Ganache.*

### Initializing XNPCS Repository
For loading this project into your machine, you will need to install dependencies after cloning the repository. Follow commands as shown below:
```
git clone git@github.com:savvysiddharth/xnpcs.git
cd xpc
sh install_dependencies.sh
```

### Initial Setup

Start two different blockchain network. This can be achieved by starting up two instances of Ganache on different ports.

> Note: This project is tested with `Ganache 2.7.1` with Petersberg hard fork.
> Automine on Ganache must be disabled.

Modify `deployment/config.json` according to addresses of your Ganache instance.

```json
{
  "addresses": [
    "http://127.0.0.1:<PORT-OF-FIRST-BLOCKCHAIN-NODE>",
    "http://127.0.0.1:<PORT-OF-SECOND-BLOCKCHAIN-NODE>"
  ]
}
```
