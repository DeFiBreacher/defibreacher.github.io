/* DeFiBreacher CTF: challenges, flag checking, progress. Loaded by _tabs/ctf.md.
   Kept out of the page so Chirpy's compress layout can't collapse its newlines.
   The flags are not in here: only slow, salted hashes (PBKDF2, a different salt for every challenge). */
(function () {
  'use strict';

  var root = document.getElementById('cx');
  if (!root) return;

  var C = [
    {"id": "packed", "title": "Packed and Stacked", "cat": "Storage", "icon": "lock", "diff": 1, "pts": 100, "teaser": "Five variables, two slots, one secret code.", "story": "The locker's code is private, and three wrong tries block it for good. You read slot 0 straight from the chain.", "objective": "Which code opens the locker?", "format": "DFB{code as a number}", "hints": ["Small variables share a slot. Solidity fills it from the right: the first one sits in the lowest bytes.", "Read from the right: 20 bytes owner, then 8 bytes code, 2 bytes tries, 1 byte locked."],
      "code": [
        "contract Locker {",
        "    address private owner;",
        "    uint64  private code;",
        "    uint16  private tries;",
        "    bool    private locked;",
        "    uint256 public  deposits;",
        "",
        "    function open(uint64 _code) external {",
        "        require(tries < 3, \"blocked\");",
        "        tries++;",
        "        if (_code == code) locked = false;",
        "    }",
        "}",
        "",
        "// $ cast storage <locker> 0",
        "// 0x00010002467a9aaf6037724bedddfa4576f8a521642707a9d563f07871026c6b"
      ].join("\n")},

    {"id": "deep-storage", "title": "Deep Storage", "cat": "Storage", "icon": "data", "diff": 2, "pts": 200, "teaser": "A mapping in a mapping, in a contract with parents.", "story": "The market has no getter that tells you when a debt changes, so your bot has to watch the raw storage slot. Alice is 0xa11Ce2fF18E4ed0110d23fF9d3fF5aA1Ea6dAef0.", "objective": "Which storage slot holds debt[alice][7]?", "format": "DFB{0x… 32-byte slot}", "hints": ["Parents come first, small neighbours share a slot even across contracts, and constants and immutables take no slot at all.", "debt sits in slot 3. A mapping value lives at keccak256(abi.encode(key, slot)). Do it once for alice, then again for 7."],
      "code": [
        "contract Ownable {",
        "    address public owner;",
        "}",
        "",
        "contract Pausable {",
        "    bool public paused;",
        "    uint256 public pausedAt;",
        "}",
        "",
        "contract Market is Ownable, Pausable {",
        "    uint256 public constant FEE = 30;",
        "    address public immutable token;",
        "",
        "    mapping(address => uint256) public cash;",
        "    mapping(address => mapping(uint256 => uint256)) public debt;",
        "",
        "    constructor(address _token) { token = _token; }",
        "}"
      ].join("\n")},

    {"id": "mistaken-identity", "title": "Mistaken Identity", "cat": "Interfaces", "icon": "mask", "diff": 2, "pts": 250, "teaser": "A vault with no withdraw() still passes the vault check.", "story": "The router only trusts contracts that say they are a full strategy vault. Yesterday it accepted one that has no deposit() and no withdraw() at all, and nobody lied about anything.", "objective": "Which 4-byte id does the router ask the vault about?", "format": "DFB{0x........}", "hints": ["An interface id is the XOR of the function selectors in that interface. The question is which functions count.", "type(I).interfaceId leaves out everything I inherits. XOR the selectors of harvest(), migrate(address) and setKeeper(address,bool)."],
      "code": [
        "interface IVault {",
        "    function deposit(uint256 assets) external;",
        "    function withdraw(uint256 shares) external;",
        "}",
        "",
        "interface IStrategyVault is IVault {",
        "    function harvest() external;",
        "    function migrate(address newVault) external;",
        "    function setKeeper(address keeper, bool allowed) external;",
        "}",
        "",
        "contract Router {",
        "    mapping(address => bool) public trusted;",
        "",
        "    function register(address vault) external {",
        "        bytes4 id = type(IStrategyVault).interfaceId;",
        "        require(IERC165(vault).supportsInterface(id), \"not a vault\");",
        "        trusted[vault] = true;",
        "    }",
        "}"
      ].join("\n")},

    {"id": "below-zero", "title": "Below Zero", "cat": "Reentrancy", "icon": "loop", "diff": 3, "pts": 300, "teaser": "You get paid first. Then the bank does its math, without looking.", "story": "Other people keep 25.731 ETH in the bank. Your contract deposits 3 ETH, then calls withdraw(3 ether) once. Its receive() does the rest.", "objective": "When go() is finished, what is the value of balances[guest]?", "format": "DFB{the full uint256}", "hints": ["Every nested call passes the require, because nothing is subtracted until the calls start to return. Count the payouts first.", "You are paid n times, so 3 ether is subtracted n times from a balance of 3 ether. Unchecked math wraps around at 2**256."],
      "code": [
        "contract Bank {",
        "    mapping(address => uint256) public balances;",
        "",
        "    function deposit() external payable {",
        "        balances[msg.sender] += msg.value;",
        "    }",
        "",
        "    function withdraw(uint256 amount) external {",
        "        require(balances[msg.sender] >= amount, \"too much\");",
        "        (bool ok, ) = msg.sender.call{value: amount}(\"\");",
        "        require(ok, \"send failed\");",
        "        unchecked { balances[msg.sender] -= amount; } // saves gas",
        "    }",
        "}",
        "",
        "contract Guest {",
        "    Bank immutable bank;",
        "    constructor(Bank _bank) payable { bank = _bank; }",
        "",
        "    function go() external {",
        "        bank.deposit{value: 3 ether}();",
        "        bank.withdraw(3 ether);",
        "    }",
        "",
        "    receive() external payable {",
        "        if (address(bank).balance >= 3 ether) bank.withdraw(3 ether);",
        "    }",
        "}"
      ].join("\n")},

    {"id": "second-ink", "title": "Second Ink", "cat": "Signatures", "icon": "sign", "diff": 3, "pts": 350, "teaser": "Every signature works only once. This voucher has two.", "story": "You already claimed this voucher, and the contract remembers the signature. The team says a second claim is impossible without a new signature from them.", "objective": "You claim again with the same r. Which s do you send?", "format": "DFB{0x… 32 bytes}", "hints": ["On secp256k1 every signature has a twin that is valid for the same message and the same signer. No private key needed.", "The twin is (r, n - s) with v switched between 27 and 28, where n is the order of the curve."],
      "code": [
        "contract Airdrop {",
        "    address public immutable signer;",
        "    mapping(bytes32 => bool) public used;",
        "",
        "    constructor(address _signer) payable { signer = _signer; }",
        "",
        "    function claim(",
        "        address payable to, uint256 amount,",
        "        uint8 v, bytes32 r, bytes32 s",
        "    ) external {",
        "        bytes32 id = keccak256(abi.encodePacked(r, s, v));",
        "        require(!used[id], \"already used\");",
        "        used[id] = true;",
        "",
        "        bytes32 digest = keccak256(abi.encodePacked(",
        "            \"\\x19Ethereum Signed Message:\\n32\",",
        "            keccak256(abi.encodePacked(to, amount))",
        "        ));",
        "        require(ecrecover(digest, v, r, s) == signer, \"bad sig\");",
        "        to.transfer(amount);",
        "    }",
        "}",
        "",
        "// your voucher: 5 ether, already claimed",
        "// v = 27",
        "// r = 0xea0ef9aceaa6c14c397b74b9f2ccc909c27026586cf20a3e7eb9b7ffc4b38811",
        "// s = 0x5bc8a1934fbcee3e70d0f30870b895b1b85fcee861fc62cf5e31119b9d937d51"
      ].join("\n")},

    {"id": "inflation-tax", "title": "Inflation Tax", "cat": "Vaults", "icon": "vault", "diff": 4, "pts": 400, "teaser": "They fixed the zero-share bug. You still get paid.", "story": "You own the only share, which cost you 1 wei. A deposit of 1,337 tokens (18 decimals) waits in the mempool. Right before it you send tokens straight to the vault, and right after it you withdraw your share.", "objective": "What is the most profit you can make, in wei? Count the 1 wei you paid for your share.", "format": "DFB{wei}", "hints": ["The deposit must mint at least 1 share or it reverts. Rounding still helps you most when it mints exactly 1.", "Your share and the new one then split everything 50/50. Send as little as you can while the deposit still mints 1 share and not 2."],
      "code": [
        "contract Vault {",
        "    IERC20 public immutable asset;",
        "    uint256 public totalSupply;",
        "    mapping(address => uint256) public shares;",
        "",
        "    constructor(IERC20 _asset) { asset = _asset; }",
        "",
        "    function totalAssets() public view returns (uint256) {",
        "        return asset.balanceOf(address(this));",
        "    }",
        "",
        "    function deposit(uint256 assets)",
        "        external returns (uint256 minted)",
        "    {",
        "        minted = totalSupply == 0",
        "            ? assets",
        "            : assets * totalSupply / totalAssets();",
        "        require(minted > 0, \"zero shares\");      // fixed!",
        "        asset.transferFrom(msg.sender, address(this), assets);",
        "        shares[msg.sender] += minted;",
        "        totalSupply += minted;",
        "    }",
        "",
        "    function withdraw(uint256 amount)",
        "        external returns (uint256 assets)",
        "    {",
        "        assets = amount * totalAssets() / totalSupply;",
        "        shares[msg.sender] -= amount;",
        "        totalSupply -= amount;",
        "        asset.transfer(msg.sender, assets);",
        "    }",
        "}"
      ].join("\n")},

    {"id": "spot-price", "title": "Spot the Price", "cat": "Oracles", "icon": "eye", "diff": 4, "pts": 450, "teaser": "The lender asks the pool for the price. The pool takes a fee.", "story": "The pool holds 1,000 COLL (18 decimals) and 1,000,000 USDC (6 decimals). You own 10 COLL and can flash-borrow any amount of USDC. The lender has 500,000 USDC, and you want all of it.", "objective": "What is the smallest usdcIn, in one swap, that lets your 10 COLL borrow 500,000 USDC?", "format": "DFB{usdcIn, with its 6 decimals}", "hints": ["Your 10 COLL must be worth 1,000,000 USDC, so the pool has to show 100,000 USDC per COLL.", "All of usdcIn lands in the pool, but only 99.7% of it buys COLL. That gives a quadratic equation. Finish with exact integer math, because the last digits count."],
      "code": [
        "contract Pair {",
        "    uint256 public coll = 1_000e18;",
        "    uint256 public usdc = 1_000_000e6;",
        "",
        "    // same math as Uniswap V2, 0.3% fee",
        "    function swapUsdcForColl(uint256 usdcIn)",
        "        external returns (uint256 out)",
        "    {",
        "        uint256 inWithFee = usdcIn * 997;",
        "        out = inWithFee * coll / (usdc * 1000 + inWithFee);",
        "        usdc += usdcIn;",
        "        coll -= out;",
        "    }",
        "}",
        "",
        "contract Lender {",
        "    Pair public immutable pair;",
        "    constructor(Pair _pair) { pair = _pair; }",
        "",
        "    function price() public view returns (uint256) {",
        "        return pair.usdc() * 1e18 / pair.coll();     // USDC per COLL",
        "    }",
        "",
        "    function maxBorrow(uint256 collAmount) public view returns (uint256) {",
        "        return collAmount * price() / 1e18 / 2;      // 50% LTV",
        "    }",
        "}"
      ].join("\n")},

    {"id": "merkle-mirage", "title": "Merkle Mirage", "cat": "Merkle trees", "icon": "tree", "diff": 4, "pts": 450, "teaser": "You are not on the list. The list disagrees.", "story": "Four people are on the list, and you are not one of them. You notice that a leaf and a branch of this tree are built from the same number of bytes.", "objective": "You claim with an empty proof and it works. Which amount did you send?", "format": "DFB{0x… 32 bytes}", "hints": ["With an empty proof, keccak256(index, amount) has to be the root itself. What two values was the root made from?", "Hash the leaves, then the two branches. The smaller branch goes in as index, the bigger one as amount."],
      "code": [
        "contract Points {",
        "    bytes32 public immutable root;",
        "    mapping(uint256 => bool) public claimed;",
        "    mapping(address => uint256) public points;",
        "",
        "    constructor(bytes32 _root) { root = _root; }",
        "",
        "    function claim(",
        "        uint256 index, uint256 amount, bytes32[] calldata proof",
        "    ) external {",
        "        require(!claimed[index], \"claimed\");",
        "        bytes32 h = keccak256(abi.encodePacked(index, amount));",
        "        for (uint256 i = 0; i < proof.length; i++) {",
        "            bytes32 p = proof[i];",
        "            h = h < p ? keccak256(abi.encodePacked(h, p))",
        "                      : keccak256(abi.encodePacked(p, h));",
        "        }",
        "        require(h == root, \"bad proof\");",
        "        claimed[index] = true;",
        "        points[msg.sender] += amount;",
        "    }",
        "}",
        "",
        "// the whole list: (index, amount)",
        "// (0, 1500)   (1, 420)   (2, 9001)   (3, 77)",
        "// leaf 0 pairs with leaf 1, leaf 2 pairs with leaf 3"
      ].join("\n")},

    {"id": "delegate-tick", "title": "Delegate Disaster", "cat": "Proxies", "icon": "clock", "diff": 5, "pts": 500, "teaser": "A library call that rewrites the wrong slot. You need it twice.", "story": "Clock lets a library set the time. You deployed Hijack at 0xdFb0000000000000000000000000000000001337. Two calls to setTime() make you the owner, but the first one must not break the second.", "objective": "Which t do you pass in the first call?", "format": "DFB{the full uint256}", "hints": ["delegatecall runs the library's code on Clock's storage. What the library calls storedTime is Clock's whole slot 0, and that slot holds two variables.", "The new slot 0 needs Hijack's address in the upper 160 bits and 4242 in the lower 96, or the second call fails."],
      "code": [
        "contract TimeLib {",
        "    uint256 public storedTime;",
        "    function setTime(uint256 t) external { storedTime = t; }",
        "}",
        "",
        "contract Clock {",
        "    uint96  public tick = 4242;",
        "    address public timeLib;",
        "    address public owner;",
        "    uint256 public storedTime;",
        "",
        "    constructor(address lib) { timeLib = lib; owner = msg.sender; }",
        "",
        "    function setTime(uint256 t) external {",
        "        require(tick == 4242, \"wrong tick\");",
        "        (bool ok, ) = timeLib.delegatecall(",
        "            abi.encodeWithSignature(\"setTime(uint256)\", t)",
        "        );",
        "        require(ok, \"failed\");",
        "    }",
        "}",
        "",
        "contract Hijack {",
        "    uint256 private slot0;",
        "    address private owner;",
        "    function setTime(uint256) external { owner = tx.origin; }",
        "}"
      ].join("\n")}
  ];

  /* id: [salt, hash of the flag] */
  var H = {
    "packed": [
        "2256fb8bb21e242e10f7f997a35133c5",
        "c1b53675e610753b515f1909318a2023d968d6407787d9e4d63bf6119d1e8ea6"
    ],
    "deep-storage": [
        "7786bc50b26539f8d6fc9383d1d8c6b6",
        "99c9846a3d9e4f46129adb38147311b1cb3bbbb7260b0ac2282140d2837776ad"
    ],
    "mistaken-identity": [
        "e107221e939fb593c1b6d9f1b96ed982",
        "334ecf054ca55b1ab1acdb809d6f3a7b3cec1afd5e1c19300a62bd3d0cccb749"
    ],
    "below-zero": [
        "f4d074b13fbe012340e052bf8c25dc83",
        "1e3acde0a652d02eb9f26c7657a0ded66bac183abc90de7e1fa64ccc457a95c4"
    ],
    "second-ink": [
        "a2d35e03f61b49de6f3ec251a19aaeb7",
        "f35d11f43b295c69a45aefca2ea0ace3a2f88bfc8e793d08059edaed6b52e98a"
    ],
    "inflation-tax": [
        "2e4fc74b75eb11f66b0828855688c677",
        "c20abab62c46ac48a0819f04dc5566254ca80915b5eb52f284136cb5a8e02a5d"
    ],
    "spot-price": [
        "a3c9c077266de1034d3aaad343c5b7a8",
        "1edfe3654014fc33f7ece5d5544e4b9533ac4311cdd08d8b639e1c252507de1e"
    ],
    "merkle-mirage": [
        "91bfa82c71eba5eee78ea7e344269345",
        "0b81009d9a7ec76a73eb4484fba45192f0bb70fd8f439df16c29145ba0a6a37f"
    ],
    "delegate-tick": [
        "97925cb1ced9b2f931f2b3b916b03131",
        "3e7ff7c7c6559b50856252b35f7ee57a0a41523a0a24787b0ee85303390da6ab"
    ]
};
  var ROUNDS = 600000;
  var CRACK = ["<path class=\"f\" d=\"M296 124L330.6 118.4L316.3 143.6z\"/><path class=\"f\" d=\"M316.3 143.6L345.4 179.3L303.1 192.1L297.8 149.6z\"/><path class=\"f\" d=\"M296 124L282.1 161.7L253.6 131.8z\"/><path class=\"f\" d=\"M253.6 131.8L212.3 148.3L233.4 72.7L265.9 100.3z\"/><path class=\"f\" d=\"M296 124L268.3 93.5L303.8 95.6z\"/><path class=\"f\" d=\"M303.8 95.6L312.5 60.3L349.3 69.7L331.6 96.5z\"/><path pathLength=\"1\" d=\"M296 124L330.6 118.4L367.3 118.3L387.6 98.5\"/><path pathLength=\"1\" d=\"M296 124L316.3 143.6L345.4 179.3L373.2 210.8\"/><path pathLength=\"1\" d=\"M296 124L297.8 149.6L303.1 192.1L302.2 232.1\"/><path pathLength=\"1\" d=\"M296 124L282.1 161.7L283.7 192.3L261 230.6\"/><path pathLength=\"1\" d=\"M296 124L253.6 131.8L212.3 148.3L172.1 157.9L124.6 146.5L111.7 194.2L72.8 147.2L44.8 177.5L18.6 194.1L-7.5 216.8L-48.6 202.3\"/><path pathLength=\"1\" d=\"M296 124L265.9 100.3L233.4 72.7L187.6 74.7L170.1 22.5L121.3 15.9L74.9 19.5L52.6 -27.1L5 2.6L19.2 -102.8\"/><path pathLength=\"1\" d=\"M296 124L268.3 93.5L249.2 76.3L236 35L214.6 22.2L204.2 1.1L193.9 -28.3L147 -49.8\"/><path pathLength=\"1\" d=\"M296 124L303.8 95.6L312.5 60.3L329.6 37.8L333.3 0.3L371.2 -8.4\"/><path pathLength=\"1\" d=\"M296 124L331.6 96.5L349.3 69.7L377.8 49.7\"/><path class=\"w\" pathLength=\"1\" d=\"M330.6 118.4L316.3 143.6\"/><path class=\"w\" pathLength=\"1\" d=\"M316.3 143.6L297.8 149.6\"/><path class=\"w\" pathLength=\"1\" d=\"M345.4 179.3L303.1 192.1\"/><path class=\"w\" pathLength=\"1\" d=\"M297.8 149.6L282.1 161.7\"/><path class=\"w\" pathLength=\"1\" d=\"M282.1 161.7L253.6 131.8\"/><path class=\"w\" pathLength=\"1\" d=\"M283.7 192.3L212.3 148.3\"/><path class=\"w\" pathLength=\"1\" d=\"M253.6 131.8L265.9 100.3\"/><path class=\"w\" pathLength=\"1\" d=\"M265.9 100.3L268.3 93.5\"/><path class=\"w\" pathLength=\"1\" d=\"M233.4 72.7L249.2 76.3\"/><path class=\"w\" pathLength=\"1\" d=\"M268.3 93.5L303.8 95.6\"/><path class=\"w\" pathLength=\"1\" d=\"M303.8 95.6L331.6 96.5\"/><path class=\"w\" pathLength=\"1\" d=\"M312.5 60.3L349.3 69.7\"/><path class=\"w\" pathLength=\"1\" d=\"M331.6 96.5L330.6 118.4\"/>", "<path class=\"f\" d=\"M290 116L333.8 105.2L330.5 137.7z\"/><path class=\"f\" d=\"M330.5 137.7L360.2 161L321.2 178.2L308 153.9z\"/><path class=\"f\" d=\"M290 116L276.4 140.7L255.4 125.9z\"/><path class=\"f\" d=\"M255.4 125.9L230.5 117.6L227.7 86.4L254.1 93.8z\"/><path class=\"f\" d=\"M290 116L280.3 91.6L292.2 90z\"/><path class=\"f\" d=\"M292.2 90L294 62.5L338.6 57.7L310.9 88.5z\"/><path pathLength=\"1\" d=\"M290 116L333.8 105.2L371.3 94.9\"/><path pathLength=\"1\" d=\"M290 116L330.5 137.7L360.2 161L387.1 179.9\"/><path pathLength=\"1\" d=\"M290 116L308 153.9L321.2 178.2L323 208.2L338.8 248.9\"/><path pathLength=\"1\" d=\"M290 116L276.4 140.7L270.5 163.9L257.9 192.3L245.2 219.6L233.5 251.5\"/><path pathLength=\"1\" d=\"M290 116L255.4 125.9L230.5 117.6L200 140.2L153.5 135.5L112.8 124.4L88.3 159.4L50.5 185.3L12.7 199.8L-36.5 149.9\"/><path pathLength=\"1\" d=\"M290 116L254.1 93.8L227.7 86.4L202 61.2L190.9 35.9L158.2 22.6L121.9 30L105.1 14L83.2 -4.9L76 -49.5\"/><path pathLength=\"1\" d=\"M290 116L280.3 91.6L274.8 66.1L248.5 27.7L235.2 -10.6L248.3 -38.8\"/><path pathLength=\"1\" d=\"M290 116L292.2 90L294 62.5L296.6 29.9L294.5 -6.4L286 -30.7\"/><path pathLength=\"1\" d=\"M290 116L310.9 88.5L338.6 57.7L375.9 39.7\"/><path class=\"w\" pathLength=\"1\" d=\"M333.8 105.2L330.5 137.7\"/><path class=\"w\" pathLength=\"1\" d=\"M330.5 137.7L308 153.9\"/><path class=\"w\" pathLength=\"1\" d=\"M360.2 161L321.2 178.2\"/><path class=\"w\" pathLength=\"1\" d=\"M308 153.9L276.4 140.7\"/><path class=\"w\" pathLength=\"1\" d=\"M276.4 140.7L255.4 125.9\"/><path class=\"w\" pathLength=\"1\" d=\"M270.5 163.9L230.5 117.6\"/><path class=\"w\" pathLength=\"1\" d=\"M255.4 125.9L254.1 93.8\"/><path class=\"w\" pathLength=\"1\" d=\"M254.1 93.8L280.3 91.6\"/><path class=\"w\" pathLength=\"1\" d=\"M227.7 86.4L274.8 66.1\"/><path class=\"w\" pathLength=\"1\" d=\"M280.3 91.6L292.2 90\"/><path class=\"w\" pathLength=\"1\" d=\"M292.2 90L310.9 88.5\"/><path class=\"w\" pathLength=\"1\" d=\"M294 62.5L338.6 57.7\"/><path class=\"w\" pathLength=\"1\" d=\"M310.9 88.5L333.8 105.2\"/>", "<path class=\"f\" d=\"M300 128L338.3 123.8L327.8 147.9z\"/><path class=\"f\" d=\"M327.8 147.9L344.3 162.6L294.2 178.3L303.4 155.4z\"/><path class=\"f\" d=\"M300 128L289.2 160.2L267.8 142.4z\"/><path class=\"f\" d=\"M267.8 142.4L238.5 159.1L222.9 89.8L259.4 117.9z\"/><path class=\"f\" d=\"M300 128L279.2 97.5L306.6 90.2z\"/><path class=\"f\" d=\"M306.6 90.2L321.2 48.8L333.9 86.2L322.5 111.4z\"/><path pathLength=\"1\" d=\"M300 128L338.3 123.8L370 110.8L412.9 121.7\"/><path pathLength=\"1\" d=\"M300 128L327.8 147.9L344.3 162.6L377.7 177.7\"/><path pathLength=\"1\" d=\"M300 128L303.4 155.4L294.2 178.3L293.1 218.1L323.7 252.9\"/><path pathLength=\"1\" d=\"M300 128L289.2 160.2L269 200.4L245.8 217.3L229 236.3\"/><path pathLength=\"1\" d=\"M300 128L267.8 142.4L238.5 159.1L211.2 151.2L185.3 161.3L157.2 160.4L118.1 182.3L83.4 205.8L61.9 254.7\"/><path pathLength=\"1\" d=\"M300 128L259.4 117.9L222.9 89.8L187.3 93.6L156.2 83.1L112.4 69.4L85.7 82.2L72.4 5.7L24 31.7L0.4 -4.4L-30.5 -1.2\"/><path pathLength=\"1\" d=\"M300 128L279.2 97.5L267.3 74.1L244.3 36.3L223.9 6.2L200.4 -7.4L216.3 -64.2\"/><path pathLength=\"1\" d=\"M300 128L306.6 90.2L321.2 48.8L330.5 18.4L323.1 -29.1L323.2 -72.7\"/><path pathLength=\"1\" d=\"M300 128L322.5 111.4L333.9 86.2L374.7 69\"/><path class=\"w\" pathLength=\"1\" d=\"M338.3 123.8L327.8 147.9\"/><path class=\"w\" pathLength=\"1\" d=\"M327.8 147.9L303.4 155.4\"/><path class=\"w\" pathLength=\"1\" d=\"M344.3 162.6L294.2 178.3\"/><path class=\"w\" pathLength=\"1\" d=\"M303.4 155.4L289.2 160.2\"/><path class=\"w\" pathLength=\"1\" d=\"M289.2 160.2L267.8 142.4\"/><path class=\"w\" pathLength=\"1\" d=\"M269 200.4L238.5 159.1\"/><path class=\"w\" pathLength=\"1\" d=\"M267.8 142.4L259.4 117.9\"/><path class=\"w\" pathLength=\"1\" d=\"M259.4 117.9L279.2 97.5\"/><path class=\"w\" pathLength=\"1\" d=\"M222.9 89.8L267.3 74.1\"/><path class=\"w\" pathLength=\"1\" d=\"M279.2 97.5L306.6 90.2\"/><path class=\"w\" pathLength=\"1\" d=\"M306.6 90.2L322.5 111.4\"/><path class=\"w\" pathLength=\"1\" d=\"M321.2 48.8L333.9 86.2\"/><path class=\"w\" pathLength=\"1\" d=\"M322.5 111.4L338.3 123.8\"/>"];
  var DIFF = ['', 'Warmup', 'Easy', 'Medium', 'Hard', 'Insane'];
  var PENALTY = [0, 0.10, 0.25];
  var TOTAL = C.reduce(function (a, c) { return a + c.pts; }, 0);
  var RANKS = [[0, 'Lurker'], [100, 'Fork Tester'], [600, 'Bug Hunter'], [1400, 'Exploit Dev'], [2250, 'Protocol Breaker'], [TOTAL, 'DeFiBreacher']];
  var KEY = 'dfb-ctf-v2';      /* v1 belonged to the old challenges */
  var SITE = 'https://defibreacher.github.io/ctf/';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (ch) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]; }); }
  function ico(n) { return '<svg aria-hidden="true"><use href="#c-' + n + '"/></svg>'; }
  function find(id) { for (var i = 0; i < C.length; i++) if (C[i].id === id) return C[i]; return null; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }

  /* ---- progress: this browser only, and only for challenges that exist ---- */
  var S = {solved: {}, hints: {}};
  try {
    var p = JSON.parse(localStorage.getItem(KEY) || '{}');
    C.forEach(function (c) {
      var s = p.solved && p.solved[c.id], h = p.hints && p.hints[c.id];
      if (s) S.solved[c.id] = {pts: Math.max(0, Math.min(c.pts, +s.pts || 0)), at: String(s.at || '').slice(0, 10)};
      if (h) S.hints[c.id] = Math.max(0, Math.min(c.hints.length, +h || 0));
    });
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---- Solidity colours ---- */
  var KW = 'contract|interface|is|function|returns|return|external|public|private|internal|view|pure|payable|immutable|constant|constructor|fallback|receive|require|if|else|for|memory|calldata|storage|mapping|unchecked|new|type|true|false|this|ether';
  var TY = 'address|bool|string|bytes\\d*|uint\\d*|int\\d*|IERC20|IERC165|IVault|IStrategyVault|Bank|Pair';
  var TOK = new RegExp('(\\/\\/.*$|\\/\\*.*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*")|\\b(' + KW + ')\\b|\\b(' + TY + ')\\b|\\b(0x[0-9a-fA-F]+|\\d[\\d_]*(?:e\\d+)?)\\b', 'gm');
  function hlLine(line) {
    var out = '', last = 0;
    line.replace(TOK, function (m, cm, st, kw, ty, nu, i) {
      out += esc(line.slice(last, i)) + '<span class="' + (cm ? 'cm' : st ? 'st' : kw ? 'kw' : ty ? 'ty' : 'nu') + '">' + esc(m) + '</span>';
      last = i + m.length; return m;
    });
    return out + esc(line.slice(last));
  }
  function codeHTML(code) { return code.split('\n').map(function (l) { return '<span class="ln">' + (hlLine(l) || ' ') + '</span>'; }).join(''); }

  /* ---- flags ----
     Every flag is a number. Decimal, hex, 1,000, 1_000 and 1e21 all count, with or without DFB{ } */
  function norm(s) {
    s = s.trim().toLowerCase().replace(/^dfb\s*\{/, '').replace(/\}$/, '').replace(/[\s_,]/g, '').replace(/(wei|usdc)$/, '');
    var e = /^(\d+)(?:\.(\d+))?e(\d{1,3})$/.exec(s);
    if (e && (e[2] || '').length <= +e[3]) s = e[1] + (e[2] || '') + new Array(+e[3] - (e[2] || '').length + 1).join('0');
    else if (/^(?=.*[a-f])[0-9a-f]+$/.test(s)) s = '0x' + s;      /* hex without the 0x */
    if (!/^(\d{1,90}|0x[0-9a-f]{1,64})$/.test(s)) return null;
    return BigInt(s).toString();
  }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function check(id, value) {
    var enc = new TextEncoder(), salt = new Uint8Array(H[id][0].match(/../g).map(function (x) { return parseInt(x, 16); }));
    return crypto.subtle.importKey('raw', enc.encode('dfb|' + id + '|' + value), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: ROUNDS}, k, 256);
    }).then(function (b) { return hex(b) === H[id][1]; });
  }

  function worth(c) { return Math.round(c.pts * (1 - PENALTY[S.hints[c.id] || 0])); }
  function count() { return Object.keys(S.solved).length; }
  function points() { var t = 0; for (var k in S.solved) t += S.solved[k].pts; return t; }
  function rank() {
    var pts = points(); if (count() === C.length) return {name: 'DeFiBreacher', from: 0, next: null};
    var i = 0; while (i < RANKS.length - 2 && pts >= RANKS[i + 1][0]) i++;
    return {name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1]};
  }

  /* ---- page ---- */
  var cards = root.querySelectorAll('.cx-card');
  function render(fresh) {
    C.forEach(function (c, i) {      /* the panes stay, only what is in them changes */
      var el = cards[i], done = S.solved[c.id], pips = '';
      for (var n = 1; n <= 5; n++) pips += '<i' + (n <= c.diff ? ' class="on"' : '') + '></i>';
      el.dataset.id = c.id; el.dataset.d = c.diff; el.classList.toggle('is-done', !!done); el.classList.toggle('is-new', fresh === c.id);
      el.innerHTML = (done ? '<svg class="cx-crack" viewBox="0 0 340 190" preserveAspectRatio="none" aria-hidden="true">' + CRACK[i % CRACK.length] + '</svg>' : '') +
        '<span class="cx-top"><span class="cx-ic">' + ico(c.icon) + '</span><span class="cx-cat">' + esc(c.cat) + '</span><span class="cx-pts">' + (done ? done.pts : c.pts) + '</span></span>' +
        '<span class="cx-name">' + esc(c.title) + '</span><span class="cx-tease">' + esc(c.teaser) + '</span>' +
        '<span class="cx-diff"><span class="cx-pips" aria-hidden="true">' + pips + '</span>' + DIFF[c.diff] + (done ? '<b>' + ico('flag') + 'Breached</b>' : '') + '</span>';
    });
    var pts = points(), n = count(), r = rank(), used = 0; for (var k in S.hints) used += S.hints[k];
    $('cx-pts').textContent = num(pts); $('cx-total').textContent = 'of ' + num(TOTAL) + ' points';
    $('cx-solved').textContent = n + ' of ' + C.length; $('cx-hints').textContent = used; $('cx-rank').textContent = r.name;
    $('cx-next').textContent = r.next ? (r.next[0] === TOTAL ? 'Breach all ' + C.length + ' for the last rank' : num(r.next[0] - pts) + ' points to ' + r.next[1]) : 'Everything breached. Respect.';
    $('cx-bar').style.width = (r.next ? Math.max(3, Math.min(100, (pts - r.from) / (r.next[0] - r.from) * 100)) : 100) + '%';
    root.querySelectorAll('.cx-shield [data-p]').forEach(function (e) {
      var c = C[+e.dataset.p]; e.setAttribute('data-d', c.diff); e.classList.toggle('on', !!S.solved[c.id]); e.classList.toggle('is-new', fresh === c.id);
    });
    window.dispatchEvent(new Event('lg-wake'));
  }

  /* ---- challenge window ---- */
  var win = document.createElement('dialog'); win.className = 'cx-win'; win.setAttribute('aria-labelledby', 'cx-t'); document.body.appendChild(win);
  var say = document.createElement('div'); say.className = 'cx-say'; say.setAttribute('role', 'status'); document.body.appendChild(say);
  var cur = null, fresh = null, busy = false, sayT;
  function toast(t) {
    (win.open ? win : document.body).appendChild(say); say.textContent = t; void say.offsetWidth; say.classList.add('on');
    clearTimeout(sayT); sayT = setTimeout(function () { say.classList.remove('on'); }, 2200);
  }
  function copy(text, ok) {
    var no = function () { toast('Copy is blocked here. Select the text instead.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(ok); }, no); else no();
  }
  function hintsHTML(c) {
    var used = S.hints[c.id] || 0, done = S.solved[c.id];
    return c.hints.map(function (h, i) {
      if (i < used || done) return '<div class="cx-hint"><b>Hint ' + (i + 1) + '</b>' + esc(h) + '</div>';
      if (i === used) return '<button class="cx-hint" type="button" data-hint="' + i + '">' + ico('bulb') + '<span>Show hint ' + (i + 1) + '</span><small>flag is then worth ' + Math.round(c.pts * (1 - PENALTY[i + 1])) + '</small></button>';
      return '';
    }).join('');
  }
  function footHTML(c) {
    var done = S.solved[c.id];
    return done ? '<div class="cx-won">' + ico('flag') + '<span><b>Breached</b> on ' + esc(done.at) + ' for ' + done.pts + ' points</span></div>'
      : '<form class="cx-form" autocomplete="off"><input name="flag" placeholder="DFB{...}" aria-label="Flag" spellcheck="false" autocapitalize="off"><button type="submit">Submit flag</button></form><p class="cx-msg" role="status"></p>';
  }
  function open(id) {
    var c = find(id); if (!c) return; cur = c; busy = false;
    win.dataset.d = c.diff;
    win.innerHTML = '<div class="cx-box' + (S.solved[c.id] ? ' is-done' : '') + '">' +
      '<header><span class="cx-ic">' + ico(c.icon) + '</span><div><h2 id="cx-t">' + esc(c.title) + '</h2><p>' + esc(c.cat) + ', ' + DIFF[c.diff].toLowerCase() + ', <b class="cx-worth">' + (S.solved[c.id] ? S.solved[c.id].pts : worth(c)) + ' points</b></p></div>' +
      '<button class="cx-x" type="button" data-close aria-label="Close">' + ico('x') + '</button></header>' +
      '<div class="cx-cols"><div class="cx-code"><div class="cx-file"><span>' + esc(c.id) + '.sol</span><button type="button" data-copy>' + ico('copy') + 'Copy</button></div><pre tabindex="0" aria-label="Contract code"><code>' + codeHTML(c.code) + '</code></pre></div>' +
      '<div class="cx-side"><p class="cx-story">' + esc(c.story) + '</p><div class="cx-goal"><b>' + esc(c.objective) + '</b><span>Flag: ' + esc(c.format) + '</span></div><div class="cx-hints">' + hintsHTML(c) + '</div><div class="cx-foot">' + footHTML(c) + '</div></div></div></div>';
    if (!win.open) win.showModal();
    win.scrollTop = 0; var f = win.querySelector('.cx-form input') || win.querySelector('.cx-x'); if (f && window.matchMedia('(pointer: fine)').matches) f.focus({preventScroll: true}); else win.querySelector('.cx-x').focus({preventScroll: true});
  }
  win.addEventListener('close', function () {
    var id = cur && cur.id, was = fresh; cur = null; fresh = null; if (say.classList.contains('on')) document.body.appendChild(say);
    if (was) render(was);      /* the pane cracks after the window is gone, so you see it happen */
    var b = id && root.querySelector('.cx-card[data-id="' + id + '"]'); if (b) b.focus({preventScroll: true});
  });
  win.addEventListener('wheel', function (e) {      /* do not scroll the page behind the window */
    for (var n = e.target; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { return; }
    e.preventDefault();
  }, {passive: false});
  win.addEventListener('click', function (e) {
    if (e.target === win || e.target.closest('[data-close]')) { win.close(); return; }
    if (!cur) return; var h = e.target.closest('[data-hint]');
    if (h) {
      S.hints[cur.id] = +h.dataset.hint + 1; save(); render(); win.querySelector('.cx-hints').innerHTML = hintsHTML(cur); win.querySelector('.cx-worth').textContent = worth(cur) + ' points';
      var nx = win.querySelector('button.cx-hint') || win.querySelector('.cx-form input'); if (nx) nx.focus({preventScroll: true});
    }
    if (e.target.closest('[data-copy]')) copy(cur.code, 'Contract copied');
  });
  win.addEventListener('submit', function (e) {
    e.preventDefault(); if (!cur || busy) return;
    var c = cur, form = e.target, inp = form.querySelector('input'), btn = form.querySelector('button'), msg = win.querySelector('.cx-msg');
    if (!inp.value.trim()) return;
    function bad(t) { msg.textContent = t; form.classList.remove('no'); void form.offsetWidth; form.classList.add('no'); }
    if (!window.crypto || !crypto.subtle || typeof BigInt === 'undefined') { bad('This browser can\'t check flags here. Open the site over HTTPS.'); return; }
    var v = norm(inp.value); if (v === null) { bad('That is not a number. The flag is a whole number, in decimal or 0x hex.'); return; }
    busy = true; msg.textContent = ''; btn.textContent = 'Checking'; btn.disabled = true;
    check(c.id, v).then(function (ok) {
      busy = false; btn.textContent = 'Submit flag'; btn.disabled = false;
      if (!ok) { if (cur === c) bad('Not the flag. Check the math once more.'); return; }
      if (!S.solved[c.id]) { S.solved[c.id] = {pts: worth(c), at: new Date().toISOString().slice(0, 10)}; save(); }
      if (cur !== c) { render(c.id); return; }
      fresh = c.id; win.querySelector('.cx-box').classList.add('is-done', 'is-new'); win.querySelector('.cx-foot').innerHTML = footHTML(c); win.querySelector('.cx-hints').innerHTML = hintsHTML(c);
      win.querySelector('.cx-x').focus({preventScroll: true}); toast('Breached: +' + S.solved[c.id].pts + ' points');
    }, function () { busy = false; btn.textContent = 'Submit flag'; btn.disabled = false; bad('The check failed. Try again.'); });
  });

  $('cx-list').addEventListener('click', function (e) { var b = e.target.closest('.cx-card'); if (b) open(b.dataset.id); });
  $('cx-share').addEventListener('click', function () {
    copy('I breached ' + count() + '/' + C.length + ' contracts (' + points() + '/' + TOTAL + ' points, rank: ' + rank().name + ') on the Breacher CTF by @DeFiBreacher ' + SITE, 'Score copied, go brag');
  });
  var armT = 0, reset = $('cx-reset'), word = reset.querySelector('span');
  reset.addEventListener('click', function () {
    if (!armT) { word.textContent = 'Sure? Click again'; armT = setTimeout(function () { armT = 0; word.textContent = 'Reset'; }, 3000); return; }
    clearTimeout(armT); armT = 0; word.textContent = 'Reset'; S = {solved: {}, hints: {}}; save(); render(); toast('Progress cleared');
  });
  render();
})();
