const { createRLPHeader, createRLPTransaction } = require('./utils');
const RLP = require('rlp');
const { arrToBufArr, toBuffer } = require('ethereumjs-util');
const Trie = require('merkle-patricia-tree').BaseTrie;

global.window.RLP = RLP;
global.window.createRLPHeader = createRLPHeader;
global.window.createRLPTransaction = createRLPTransaction;
global.window.arrToBufArr = arrToBufArr;
global.window.toBuffer = toBuffer;
global.window.Trie = Trie;