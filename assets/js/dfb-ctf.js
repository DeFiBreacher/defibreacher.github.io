/* DeFiBreacher CTF range: challenges, flag checking, progress.
   Loaded by _tabs/ctf.md. Kept out of the page so Chirpy's compress layout
   can't collapse its newlines. Flags are stored only as salted SHA-256 hashes. */
(function () {
  'use strict';

  var root = document.getElementById('ctfx');
  if (!root) return;

  var C = [
    {id: 'nothing-private', title: 'Nothing Is Private', cat: 'Storage', icon: 'fa-database', diff: 1, pts: 100,
      teaser: "The vault's password is marked private. That's cute.",
      story: 'A team shipped a vault that unlocks with a password stored in a private variable. You dumped its storage with cast.',
      code: [
        'contract Vault {',
        '    bool public locked = true;       // slot 0',
        '    uint256 private unlockCount;     // slot 1',
        '    bytes32 private password;        // slot 2',
        '',
        '    function unlock(bytes32 _password) external {',
        '        if (_password == password) {',
        '            locked = false;',
        '            unlockCount++;',
        '        }',
        '    }',
        '}',
        '',
        '// $ cast storage <vault> 0 / 1 / 2',
        '// slot 0: 0x0000000000000000000000000000000000000000000000000000000000000001',
        '// slot 1: 0x0000000000000000000000000000000000000000000000000000000000000000',
        '// slot 2: 0x6272656163685f7468655f7661756c7400000000000000000000000000000000'
      ].join('\n'),
      objective: 'Recover the password as plain text.', format: 'DFB{the_password}',
      hints: ['private only stops other contracts from reading it. Every slot is public on-chain.',
        'Slot 2 is ASCII bytes, left-aligned and zero-padded. cast to-ascii, or decode two hex characters at a time.']},

    {id: 'origin-story', title: 'Origin Story', cat: 'Access control', icon: 'fa-user-secret', diff: 2, pts: 150,
      teaser: 'The owner check looks solid until the owner clicks one link.',
      story: "The treasury's owner happily mints from any NFT drop that looks fun. You deployed a 'free mint' contract.",
      code: [
        'contract Treasury {',
        '    address public owner;',
        '',
        '    constructor() payable { owner = msg.sender; }',
        '',
        '    function withdrawAll(address payable to) external {',
        '        require(tx.origin == owner, "not owner");',
        '        to.transfer(address(this).balance);',
        '    }',
        '}',
        '',
        'contract FreeMint {',
        '    Treasury immutable treasury;',
        '    constructor(Treasury t) { treasury = t; }',
        '',
        '    function mint() external {',
        '        // the owner calls this...',
        '        treasury.withdrawAll(payable(0xA77ac3e50000000000000000000000000000beef));',
        '    }',
        '}'
      ].join('\n'),
      objective: "Name the global that the require should use instead so FreeMint's call fails.", format: 'DFB{global.name}',
      hints: ['tx.origin is the EOA that started the whole transaction, even through other contracts.',
        'You want the immediate caller of withdrawAll.']},

    {id: 'selector-roulette', title: 'Selector Roulette', cat: 'Proxies', icon: 'fa-shuffle', diff: 2, pts: 200,
      teaser: "Every user who calls burn() gets 'not admin'. Why?",
      story: 'A proxy sits in front of a token. Admin functions live on the proxy, and everything else falls through to the implementation. Users report that burn() always reverts.',
      code: [
        'contract MaintenanceProxy {',
        '    address public admin;',
        '    address public implementation;',
        '',
        '    // admin-only maintenance hook',
        '    function collate_propagate_storage(bytes16) external {',
        '        require(msg.sender == admin, "not admin");',
        '        // ...',
        '    }',
        '',
        '    fallback() external payable {',
        '        _delegate(implementation);',
        '    }',
        '}',
        '',
        'contract Token {',
        '    function burn(uint256 amount) external { /* ... */ }',
        '}'
      ].join('\n'),
      objective: 'Give the 4-byte function selector the two functions share.', format: 'DFB{0x........}',
      hints: ['The EVM dispatches on the first 4 bytes of keccak256(signature), so two different signatures can collide.',
        'cast sig "burn(uint256)"']},

    {id: 're-entry-visa', title: 'Re-Entry Visa', cat: 'Reentrancy', icon: 'fa-rotate', diff: 3, pts: 300,
      teaser: 'The bank pays you first and updates your balance later.',
      story: 'The bank holds 25 ETH from other users. You deposit 3 ETH, then call withdraw() from a contract whose receive() calls withdraw() again while the bank still holds at least 3 ETH.',
      code: [
        'contract Bank {',
        '    mapping(address => uint256) public balances;',
        '',
        '    function deposit() external payable {',
        '        balances[msg.sender] += msg.value;',
        '    }',
        '',
        '    function withdraw() external {',
        '        uint256 bal = balances[msg.sender];',
        '        require(bal > 0, "nothing to withdraw");',
        '        (bool ok, ) = msg.sender.call{value: bal}("");',
        '        require(ok, "send failed");',
        '        balances[msg.sender] = 0;',
        '    }',
        '}',
        '',
        'contract Attacker {',
        '    Bank bank;',
        '    receive() external payable {',
        '        if (address(bank).balance >= 3 ether) bank.withdraw();',
        '    }',
        '}'
      ].join('\n'),
      objective: 'How many times does withdraw() send you ETH in total, counting the first call?', format: 'DFB{number}',
      hints: ["Your balance is still 3 ETH on every re-entry, because it's only zeroed after the call returns.",
        'The bank starts with 28 ETH. Each payout is 3 ETH, and you stop once fewer than 3 are left.']},

    {id: 'replay-it', title: 'Replay It Again', cat: 'Signatures', icon: 'fa-signature', diff: 3, pts: 300,
      teaser: 'One signed voucher. How many payouts?',
      story: 'An airdrop pays ETH to anyone holding a voucher signed by the team. You received one voucher for 5 ETH. The contract holds 42 ETH.',
      code: [
        'contract Airdrop {',
        '    address public immutable signer;',
        '',
        '    constructor(address _signer) payable { signer = _signer; }',
        '',
        '    function claim(address payable to, uint256 amount, uint8 v, bytes32 r, bytes32 s) external {',
        '        bytes32 digest = keccak256(abi.encodePacked(',
        '            "\\x19Ethereum Signed Message:\\n32",',
        '            keccak256(abi.encodePacked(to, amount))',
        '        ));',
        '        require(ecrecover(digest, v, r, s) == signer, "bad sig");',
        '        to.transfer(amount);',
        '    }',
        '}'
      ].join('\n'),
      objective: 'How many times can your single voucher be claimed successfully?', format: 'DFB{number}',
      hints: ["Nothing records that a voucher was used: there's no nonce, no 'claimed' mapping, no deadline.",
        "transfer reverts once the contract can't cover 5 ETH."]},

    {id: 'inflation-station', title: 'Inflation Station', cat: 'Vaults', icon: 'fa-vault', diff: 3, pts: 350,
      teaser: 'Be the first depositor, then make the next one get nothing.',
      story: "A fresh vault, with no virtual shares and no dead shares. You deposit 1 wei and get 1 share. Then you see a victim's deposit of 1,000 tokens (18 decimals) in the mempool and front-run it with a direct token transfer to the vault.",
      code: [
        'contract Vault {',
        '    IERC20 public immutable asset;',
        '    uint256 public totalSupply;',
        '    mapping(address => uint256) public shares;',
        '',
        '    function totalAssets() public view returns (uint256) {',
        '        return asset.balanceOf(address(this));   // donations count',
        '    }',
        '',
        '    function deposit(uint256 assets) external returns (uint256 minted) {',
        '        minted = totalSupply == 0',
        '            ? assets',
        '            : assets * totalSupply / totalAssets();   // rounds down',
        '        asset.transferFrom(msg.sender, address(this), assets);',
        '        shares[msg.sender] += minted;',
        '        totalSupply += minted;',
        '    }',
        '}'
      ].join('\n'),
      objective: "What is the smallest donation, in wei, that makes the victim's deposit mint 0 shares?", format: 'DFB{wei}',
      hints: ['After your 1 wei deposit, totalSupply = 1 and totalAssets = 1 + donation.',
        'The victim gets 1000e18 * 1 / (1 + donation) shares. You want that to round down to 0.']},

    {id: 'spot-the-oracle', title: 'Spot the Oracle', cat: 'Oracles', icon: 'fa-eye', diff: 4, pts: 450,
      teaser: "The lender prices collateral from a pool's spot reserves.",
      story: "A lending market values COLL at the spot price of a constant-product pool (no fees) holding 1,000 COLL and 1,000,000 USDC. You can borrow up to 50% of your collateral's value, and the market holds 500,000 USDC. You own 10 COLL and can flash-borrow all the USDC you want.",
      code: [
        'contract Lender {',
        '    IPair public immutable pair;   // reserve0 = COLL, reserve1 = USDC',
        '',
        '    function priceOfColl() public view returns (uint256) {',
        '        (uint112 coll, uint112 usdc, ) = pair.getReserves();',
        '        return uint256(usdc) * 1e18 / coll;          // spot price!',
        '    }',
        '',
        '    function maxBorrow(uint256 collAmount) public view returns (uint256) {',
        '        return collAmount * priceOfColl() / 1e18 / 2; // 50% LTV',
        '    }',
        '}'
      ].join('\n'),
      objective: 'How much USDC must you swap into the pool so that your 10 COLL can borrow the whole 500,000 USDC?', format: 'DFB{usdc_amount}',
      hints: ['To borrow 500,000 you need 10 COLL valued at 1,000,000, so a price of 100,000 USDC per COLL.',
        'x · y = k = 1e9 and y / x = 100,000 give the new reserves. Subtract the USDC that was already there.']},

    {id: 'laundromat', title: 'Flash Loan Laundromat', cat: 'Flash loans', icon: 'fa-bolt', diff: 4, pts: 450,
      teaser: 'The pool checks that its balance came back. Not how.',
      story: "An ETH pool offers free flash loans and also lets users deposit and withdraw. The loan is 'safe' because the pool checks its own balance afterwards.",
      code: [
        'interface IBorrower { function execute() external payable; }',
        '',
        'contract Pool {',
        '    mapping(address => uint256) public balances;',
        '',
        '    function deposit() external payable {',
        '        balances[msg.sender] += msg.value;',
        '    }',
        '',
        '    function withdraw() external {',
        '        uint256 amount = balances[msg.sender];',
        '        balances[msg.sender] = 0;',
        '        payable(msg.sender).transfer(amount);',
        '    }',
        '',
        '    function flashLoan(uint256 amount) external {',
        '        uint256 before = address(this).balance;',
        '        IBorrower(msg.sender).execute{value: amount}();',
        '        require(address(this).balance >= before, "not repaid");',
        '    }',
        '}'
      ].join('\n'),
      objective: "Inside execute(), which Pool function do you call to 'repay' the loan and still walk away with everything?", format: 'DFB{functionName}',
      hints: ["The check passes as long as the ETH is back in the pool. It doesn't care whose balance it lands in.",
        'Repay in a way that credits the ETH to you, then call withdraw() after the loan.']},

    {id: 'delegate-disaster', title: 'Delegate Disaster', cat: 'Proxies', icon: 'fa-code-branch', diff: 5, pts: 500,
      teaser: 'A library call that rewrites the wrong slot. Twice.',
      story: "Clock delegates setTime() to a library. You deployed Hijack at 0xdfb0000000000000000000000000000000001337. Its setTime(uint256) writes tx.origin into slot 1. Your goal is to become Clock's owner.",
      code: [
        'contract TimeLib {',
        '    uint256 public storedTime;                 // slot 0',
        '    function setTime(uint256 t) public { storedTime = t; }',
        '}',
        '',
        'contract Clock {',
        '    address public timeLib;                    // slot 0',
        '    address public owner;                      // slot 1',
        '    uint256 public storedTime;                 // slot 2',
        '',
        '    function setTime(uint256 t) public {',
        '        (bool ok, ) = timeLib.delegatecall(',
        '            abi.encodeWithSignature("setTime(uint256)", t)',
        '        );',
        '        require(ok);',
        '    }',
        '}',
        '',
        'contract Hijack {',
        '    address slot0;',
        '    address owner;                             // slot 1',
        '    function setTime(uint256) public { owner = tx.origin; }',
        '}'
      ].join('\n'),
      objective: 'What uint256 value do you pass to Clock.setTime() on your first call?', format: 'DFB{uint256, in decimal}',
      hints: ["delegatecall runs TimeLib's code on Clock's storage, so 'storedTime' (slot 0) is really Clock.timeLib.",
        'Overwrite timeLib with Hijack\'s address as a number, then call setTime again. python3 -c "print(int(\'0x...\',16))"']}
  ];

  var H = {"nothing-private":["ebc139b52bf2f396f5df1756e5a8c3e94a9fd2d8cd6b8ed8a68b65f5108c90c2"],"origin-story":["b929c8542a60e4a64aac5ad15a82137428e4e561e3fa8423f007fe77c2a4d30e"],"selector-roulette":["d347099aefc1741262bede85240f24dee966cca7fcd3e5e2af4c1a1439f9fcb1","2b2661ff638aca5536825d22d22c03c60fe1aad5facb15f0dd05d57cc031a379"],"re-entry-visa":["5442cce66944987a8c75cda17cfcfa29c3b67a2566781e9e215aa3d5937e58dd"],"replay-it":["7c588db60ac2162a4ae4f495dda6531ade1046af5ed5ba991c862c0b0948edaf"],"inflation-station":["68edfb1cb8f31b9955193b896e5ed0b68e36a884a0f3a85213463af44732010e","deb655ada7ee5d6194146d9e69d14c427c5faf1681c7ce9dea2c84d70bf78b3f","d31ec5e1bc500d305df13c8c6c5642ba14c4b266957090bf1a6737aa40a89b56"],"spot-the-oracle":["46717526797cdbd5389b62817086658dae07f8bda2e7f45edf28fccc0d899c17","4a12d735cf9facdced05cfc4d6d1e54a30ee48c537ecf68f27bc3004ad78e0dc"],"laundromat":["e52f5da78c1cfb3ff004d4ed3b4589678627fbbf0fa0e975ff0c3348b1f23fff","40bece9992ec59c3b2b9477e563ae21d4bd6f92b14d0b8cf710129a57746751c"],"delegate-disaster":["616c24809c5b54ab4f6282911235478b3f5105e69d515debb1811974a1e3c3fb","3f4bc42fec3e5e97fbcf91e22bda935295a8fc9bfd52e763394665428bf2e6cb"]};
  var NUMERIC = ['re-entry-visa', 'replay-it', 'inflation-station', 'spot-the-oracle', 'delegate-disaster'];
  var DIFF = ['', 'Warmup', 'Easy', 'Medium', 'Hard', 'Insane'];
  var DCOL = ['', '78,201,176', '87,193,255', '255,179,0', '240,113,107', '180,140,255'];
  var PENALTY = [0, 0.10, 0.25];
  var TOTAL = C.reduce(function (a, c) { return a + c.pts; }, 0);
  var RANKS = [[0, 'Lurker'], [100, 'Fork Tester'], [600, 'Bug Hunter'], [1300, 'Exploit Dev'], [2100, 'Protocol Breaker'], [TOTAL, 'DeFiBreacher']];
  var KEY = 'dfb-ctf-v1';
  var SITE = 'https://defibreacher.github.io/ctf/';

  var S = {solved: {}, hints: {}};
  try { var raw = localStorage.getItem(KEY); if (raw) { var p = JSON.parse(raw); S.solved = p.solved || {}; S.hints = p.hints || {}; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch];
    });
  }
  function find(id) { for (var i = 0; i < C.length; i++) if (C[i].id === id) return C[i]; return null; }
  function sum(obj, f) { var t = 0; for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) t += f(obj[k]); return t; }

  /* ---- Solidity highlighting ---- */
  var KW = 'contract|interface|function|returns|return|external|public|private|internal|view|pure|payable|immutable|constant|constructor|fallback|receive|require|if|else|memory|calldata|storage|mapping|emit|event|new|true|false|this';
  var TY = 'address|bool|string|bytes\\d*|uint\\d*|int\\d*|IERC20|IPair|IBorrower|Treasury|Bank';
  var TOK = new RegExp('(\\/\\/.*$|\\/\\*.*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*")|\\b(' + KW + ')\\b|\\b(' + TY + ')\\b|\\b(0x[0-9a-fA-F]+|\\d[\\d_]*(?:e\\d+)?)\\b', 'gm');
  function hlLine(line) {
    var out = '', last = 0;
    line.replace(TOK, function (m, cm, st, kw, ty, nu, i) {
      out += esc(line.slice(last, i));
      out += '<span class="' + (cm ? 'cm' : st ? 'st' : kw ? 'kw' : ty ? 'ty' : 'nu') + '">' + esc(m) + '</span>';
      last = i + m.length;
      return m;
    });
    return out + esc(line.slice(last));
  }
  function codeHTML(code) {
    return code.split('\n').map(function (l) { return '<span class="ln">' + (hlLine(l) || ' ') + '</span>'; }).join('');
  }

  /* ---- flags ---- */
  function norm(id, s) {
    s = s.trim().toLowerCase().replace(/^dfb\{/, '').replace(/\}$/, '').replace(/\s+/g, '');
    if (NUMERIC.indexOf(id) > -1) s = s.replace(/[_,]/g, '');
    return s;
  }
  function sha(t) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function worth(c) { return Math.round(c.pts * (1 - PENALTY[S.hints[c.id] || 0])); }
  function points() { return sum(S.solved, function (s) { return s.pts; }); }
  function rankFor(pts, n) {
    if (n === C.length) return {name: 'DeFiBreacher', next: null};
    var name = RANKS[0][1], next = null;
    for (var i = 0; i < RANKS.length; i++) {
      if (pts >= RANKS[i][0] && i < RANKS.length - 1) name = RANKS[i][1];
      else if (pts < RANKS[i][0]) { next = RANKS[i]; break; }
    }
    return {name: name, next: next};
  }

  /* ---- render ---- */
  function renderGrid() {
    var list = C;
    $('ctfx-grid').innerHTML = list.length ? list.map(function (c, i) {
      var done = S.solved[c.id], bars = '';
      for (var n = 1; n <= 5; n++) bars += '<i' + (n <= c.diff ? ' class="on"' : '') + '></i>';
      return '<button class="ctfx-card' + (done ? ' is-solved' : '') + '" type="button" data-id="' + c.id + '" style="--dk:' + DCOL[c.diff] + ';--i:' + i + '">' +
        '<span class="ctfx-card-top"><span class="ctfx-ico"><i class="fas ' + c.icon + '"></i></span>' +
        '<span class="ctfx-cat">' + esc(c.cat) + '</span><span class="ctfx-pts">' + (done ? done.pts : c.pts) + '<small>pts</small></span></span>' +
        '<span class="ctfx-card-title">' + esc(c.title) + '</span>' +
        '<span class="ctfx-card-desc">' + esc(c.teaser) + '</span>' +
        '<span class="ctfx-diff">' + bars + '<b>' + DIFF[c.diff] + '</b></span>' +
        (done ? '<span class="ctfx-stamp">PWNED</span>' : '<span class="ctfx-go">open <i class="fas fa-arrow-right"></i></span>') +
        '</button>';
    }).join('') : '<p class="ctfx-empty">Nothing here. Try another filter.</p>';
  }

  function renderHud() {
    var pts = points(), n = Object.keys(S.solved).length, r = rankFor(pts, n);
    $('ctfx-pts').textContent = pts;
    $('ctfx-total').textContent = 'of ' + TOTAL;
    $('ctfx-solved').textContent = n + ' / ' + C.length;
    $('ctfx-hints').textContent = sum(S.hints, function (h) { return h; });
    $('ctfx-rank').textContent = r.name;
    $('ctfx-arc').style.strokeDashoffset = 326.7 * (1 - pts / TOTAL);
    var prevMin = 0;
    for (var i = 0; i < RANKS.length; i++) if (RANKS[i][1] === r.name) prevMin = RANKS[i][0];
    if (r.next) {
      $('ctfx-next').textContent = (r.next[0] - pts) + ' pts to ' + r.next[1];
      $('ctfx-bar').style.width = Math.max(4, Math.round((pts - prevMin) / (r.next[0] - prevMin) * 100)) + '%';
    } else {
      $('ctfx-next').textContent = 'Range cleared. Respect.';
      $('ctfx-bar').style.width = '100%';
    }
  }
  function renderAll() { renderGrid(); renderHud(); }

  /* ---- modal (moved to <body> so page transitions can't trap position:fixed) ---- */
  var back = document.createElement('div');
  back.className = 'ctfx-back';
  back.setAttribute('role', 'dialog');
  back.setAttribute('aria-modal', 'true');
  back.setAttribute('aria-labelledby', 'ctfx-m-title');
  back.innerHTML = '<div class="ctfx-modal" id="ctfx-modal"></div>';
  document.body.appendChild(back);
  var toastEl = document.createElement('div');
  toastEl.className = 'ctfx-toast';
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);

  var current = null, lastFocus = null, toastT;
  function toast(t) {
    toastEl.textContent = t; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1900);
  }

  function openC(id) {
    var c = find(id); if (!c) return;
    current = c; if (!back.classList.contains('open')) lastFocus = document.activeElement;
    var used = S.hints[c.id] || 0, done = S.solved[c.id];
    var hints = c.hints.map(function (h, i) {
      if (i < used || done) return '<div class="ctfx-hint shown"><b>Hint ' + (i + 1) + '</b>' + esc(h) + '</div>';
      if (i === used) return '<div class="ctfx-hint"><button type="button" data-hint="' + i + '"><i class="fas fa-lightbulb"></i> Reveal hint ' + (i + 1) + '</button><span>costs ' + Math.round(PENALTY[i + 1] * 100) + '% of this challenge\'s points in total</span></div>';
      return '<div class="ctfx-hint locked"><i class="fas fa-lock"></i> Hint ' + (i + 1) + ' unlocks after hint ' + i + '</div>';
    }).join('');
    $('ctfx-modal').style.setProperty('--dk', DCOL[c.diff]);
    $('ctfx-modal').innerHTML =
      '<div class="ctfx-m-head">' +
        '<span class="ctfx-ico big"><i class="fas ' + c.icon + '"></i></span>' +
        '<div><div class="ctfx-m-meta">' + esc(c.cat) + ' · <span class="ctfx-dtag">' + DIFF[c.diff] + '</span> · <b>' + (done ? done.pts : worth(c)) + ' pts</b></div>' +
        '<h2 id="ctfx-m-title">' + esc(c.title) + '</h2></div>' +
        '<button class="ctfx-x" type="button" data-close aria-label="Close"><i class="fas fa-xmark"></i></button>' +
      '</div>' +
      '<p class="ctfx-story">' + esc(c.story) + '</p>' +
      '<div class="ctfx-code"><div class="ctfx-code-bar"><span><i class="fas fa-file-code"></i> ' + esc(c.id) + '.sol</span><button type="button" data-copy><i class="far fa-copy"></i> Copy</button></div>' +
      '<pre><code>' + codeHTML(c.code) + '</code></pre></div>' +
      '<div class="ctfx-obj"><i class="fas fa-crosshairs"></i><div><b>Objective</b> ' + esc(c.objective) + '<span>format: ' + esc(c.format) + '</span></div></div>' +
      '<div class="ctfx-hints">' + hints + '</div>' +
      (done
        ? '<div class="ctfx-won"><i class="fas fa-flag-checkered"></i> Pwned on ' + esc(done.at) + ' for ' + done.pts + ' pts.</div>'
        : '<form class="ctfx-flag" id="ctfx-form" autocomplete="off"><span class="ctfx-prompt">$</span>' +
            '<input id="ctfx-in" name="flag" placeholder="DFB{...}" aria-label="Flag" spellcheck="false">' +
            '<button type="submit">Submit flag</button></form><div class="ctfx-msg" id="ctfx-msg" role="status"></div>');
    back.classList.add('open');
    document.documentElement.classList.add('ctfx-lock');
    var f = $('ctfx-in') || back.querySelector('[data-close]');
    if (f) f.focus({preventScroll: true});
  }
  function closeC() {
    back.classList.remove('open');
    document.documentElement.classList.remove('ctfx-lock');
    current = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true});
  }

  /* ---- events ---- */
  $('ctfx-grid').addEventListener('click', function (e) {
    var b = e.target.closest('.ctfx-card'); if (b) openC(b.dataset.id);
  });
  back.addEventListener('click', function (e) {
    if (e.target === back || e.target.closest('[data-close]')) { closeC(); return; }
    var hb = e.target.closest('[data-hint]');
    if (hb && current) { S.hints[current.id] = (+hb.dataset.hint) + 1; save(); renderHud(); openC(current.id); return; }
    if (e.target.closest('[data-copy]') && current && navigator.clipboard) {
      navigator.clipboard.writeText(current.code).then(function () { toast('Contract copied'); }, function () { toast('Copy blocked: select the code instead'); });
    }
  });
  back.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!current) return;
    var inp = $('ctfx-in'), msg = $('ctfx-msg'), val = inp.value, c = current;
    if (!val.trim()) return;
    if (!window.crypto || !crypto.subtle) { msg.className = 'ctfx-msg bad'; msg.textContent = 'This browser can\'t check flags (needs HTTPS).'; return; }
    sha('dfbctf|' + c.id + '|' + norm(c.id, val)).then(function (h) {
      if (H[c.id].indexOf(h) > -1) {
        S.solved[c.id] = {pts: worth(c), at: new Date().toISOString().slice(0, 10)};
        save(); renderAll(); openC(c.id);
        toast('Flag accepted: +' + S.solved[c.id].pts + ' pts');
      } else {
        msg.className = 'ctfx-msg bad';
        msg.textContent = 'Not the flag. Check the math and the format.';
        var form = $('ctfx-form');
        form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      }
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) closeC(); });

  $('ctfx-share').addEventListener('click', function () {
    var pts = points(), n = Object.keys(S.solved).length;
    var t = 'I pwned ' + n + '/' + C.length + ' challenges (' + pts + '/' + TOTAL + ' pts, rank: ' + rankFor(pts, n).name + ') on the Breacher CTF by @DeFiBreacher → ' + SITE;
    if (!navigator.clipboard) { toast('Copy not available here'); return; }
    navigator.clipboard.writeText(t).then(function () { toast('Score copied, go brag'); }, function () { toast('Copy blocked'); });
  });
  var armed = false, armT;
  $('ctfx-reset').addEventListener('click', function () {
    var b = this;
    if (!armed) { armed = true; b.innerHTML = '<i class="fas fa-triangle-exclamation"></i> Tap again'; armT = setTimeout(function () { armed = false; b.innerHTML = '<i class="fas fa-rotate-left"></i> Reset'; }, 3000); return; }
    clearTimeout(armT); armed = false; b.innerHTML = '<i class="fas fa-rotate-left"></i> Reset';
    S = {solved: {}, hints: {}}; save(); renderAll(); toast('Progress cleared');
  });

  renderAll();
})();
