/* DeFiBreacher terminal. Loaded by _tabs/terminal.md.
   It is a file of its own so Chirpy's compress layout can't collapse the spaces in the output. */
(function () {
  'use strict';
  var page = document.getElementById('terminal-page');
  if (!page) return;
  var BASE = (page.getAttribute('data-base') || '/').replace(/\/?$/, '/');
  var input = document.getElementById('term-input');
  var output = document.getElementById('term-output');
  var body = document.getElementById('term-body');
  var inputLine = document.getElementById('term-input-line');
  var mBefore = document.getElementById('tm-before');
  var mCursor = document.getElementById('tm-cursor');
  var mAfter = document.getElementById('tm-after');
  var mGhost = document.getElementById('tm-ghost');
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var START = Date.now();
  var cmdHistory = [];
  var histIdx = -1;
  var cmdCount = 0;
  var lastTab = 0;
  var wrap = document.getElementById('term-wrap');
  var FINE = !window.matchMedia || matchMedia('(pointer: fine)').matches;
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  /* the newest posts, written into the page by Jekyll */
  var POSTS = [];
  try { POSTS = JSON.parse(document.getElementById('term-posts').textContent); } catch (e) {}

  var commands = {
    'help': cmdHelp,
    '-h': cmdHelp,
    '--help': cmdHelp,
    'whoami': cmdWhoami,
    'skills': cmdSkills,
    'contact': cmdContact,
    'status': cmdStatus,
    'audits': cmdAudits,
    'blog': cmdBlog,
    'blogs': cmdBlog,
    'tools': cmdTools,
    'ls': cmdLs,
    'ls -la': cmdLs,
    'ls -l': cmdLs,
    'cat about.txt': cmdAbout,
    'cat audits.txt': cmdAudits,
    'cat secret.txt': cmdSecret,
    'clear': cmdClear,
    'cls': cmdClear,
    'sudo': cmdSudo,
    'rm -rf /': cmdRm,
    'sudo rm -rf /': cmdRm,
    'hack': cmdHack,
    'matrix': cmdMatrix,
    'dbz': cmdDbz,
    'ping defibreacher.github.io': cmdPing,
    'ping': cmdPing,
    'nmap': cmdNmap,
    'history': cmdShowHistory,
    'neofetch': cmdNeofetch,
    'pwd': cmdPwd,
    'date': cmdDate,
    'uname': cmdUname,
    'uname -a': cmdUname,
    'uptime': cmdUptime,
    'themes': cmdThemes,
    'socials': cmdSocials,
    'exit': cmdExit,
    'logout': cmdExit
  };
  /* commands that take an argument: cd <page>, open <link>, theme <name>, echo <text>, audit <file> */
  var argCommands = {
    'cd': cmdCd,
    'open': cmdOpen,
    'theme': cmdTheme,
    'echo': cmdEcho,
    'audit': cmdAuditScan,
    'sudo': cmdSudo,
    'man': cmdMan
  };

  var PAGES = {
    '~': '', 'home': '', '/': '', 'blog': 'blogs/', 'blogs': 'blogs/',
    'audits': 'audits/', 'reading': 'reading/', 'ctf': 'ctf/',
    'bucket-list': 'bucket-list/', 'terminal': 'terminal/'
  };
  var LINKS = {
    'github':   'https://github.com/DeFiBreacher',
    'twitter':  'https://x.com/DeFiBreacher',
    'x':        'https://x.com/DeFiBreacher',
    'telegram': 'https://t.me/DeFiBreacher',
    'medium':   'https://medium.com/@DeFiBreacher'
  };
  var THEMES = ['default', 'dracula', 'nord', 'gruvbox', 'catppuccin', 'tokyonight'];

  /* ── output helpers ── */
  function print(text, cls) {
    var div = document.createElement('div');
    div.className = 'term-line ' + (cls || '');
    div.textContent = text;
    output.appendChild(div);
    scrollDown();
    return div;
  }

  function printHTML(html) {
    var div = document.createElement('div');
    div.className = 'term-line';
    div.innerHTML = html;
    output.appendChild(div);
    scrollDown();
    return div;
  }

  function blank() { print(''); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function scrollDown() { body.scrollTop = body.scrollHeight; }

  /* two or more columns that wrap by themselves: [[html, html], ...] */
  function grid(rows, cls) {
    return printHTML('<div class="tm-grid ' + (cls || '') + '">' + rows.map(function (r) { return '<div>' + r.map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>'; }).join('') + '</div>');
  }
  function link(url, text) { return '<a class="t-cmd" href="' + esc(url) + '"' + (/^http/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(text) + '</a>'; }

  var PROMPT = '<span class="term-prompt-echo"><b>root</b><s>@</s><b>defibreacher</b><s>:</s><u>~</u><s>$</s></span>';

  function echoCmd(cmd) {
    printHTML(PROMPT + '<span class="term-cmd-echo">' + esc(cmd) + '</span>');
  }

  /* clickable command: runs it as if typed */
  function cmdLink(cmd) {
    return '<button type="button" class="t-cmd" data-cmd="' + esc(cmd) + '">' + esc(cmd) + '</button>';
  }

  /* ── input mirror: block cursor + ghost autocomplete ── */
  function allNames() {
    return Object.keys(commands).concat(Object.keys(argCommands).map(function (c) { return c + ' '; }));
  }
  function suggestion(v) {
    if (!v) return '';
    var lv = v.toLowerCase();
    var hits = allNames().filter(function (c) { return c.indexOf(lv) === 0 && c !== lv; }).sort(function (a, b) { return a.length - b.length; });
    return hits.length ? hits[0].slice(v.length) : '';
  }
  var mirror = mBefore.parentNode, drop = document.getElementById('tm-drop'), dx = null, dv = 0, goal = 0, gliding = false, lastT = 0;
  function renderMirror() {
    var v = input.value, p = input.selectionStart == null ? v.length : input.selectionStart;
    mBefore.textContent = v.slice(0, p);
    mCursor.textContent = v.charAt(p) || ' ';
    mAfter.textContent = v.slice(p + 1);
    mGhost.textContent = p === v.length ? suggestion(v) : '';
    goal = mCursor.offsetLeft;
    mirror.scrollLeft = Math.max(0, goal - mirror.clientWidth + 48);      /* long lines follow the cursor */
    drop.classList.toggle('is-off', document.activeElement !== input);
    if (dx === null || REDUCE) { dx = goal; dv = 0; place(); return; }
    if (!gliding && Math.abs(goal - dx) > .2) { gliding = true; lastT = performance.now(); drop.classList.add('is-busy'); requestAnimationFrame(glide); }
  }
  function place() { var s = Math.min(1.1, Math.abs(dv) / 900); drop.style.transform = 'translateX(' + dx.toFixed(2) + 'px) scale(' + (1 + s).toFixed(3) + ',' + (1 - s * .22).toFixed(3) + ')'; }
  function glide(t) {
    var dt = Math.min(.034, (t - lastT) / 1000); lastT = t;
    for (var i = 0; i < 4; i++) { dv += ((goal - dx) * 900 - dv * 60) * dt / 4; dx += dv * dt / 4; }
    if (Math.abs(goal - dx) < .15 && Math.abs(dv) < 4) { dx = goal; dv = 0; gliding = false; place(); drop.classList.remove('is-busy'); return; }
    place(); requestAnimationFrame(glide);
  }
  ['input', 'keyup', 'click', 'focus', 'blur', 'select'].forEach(function (ev) { input.addEventListener(ev, renderMirror); });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var cmd = input.value.trim();
      input.value = '';
      histIdx = -1;
      renderMirror();
      if (cmd === '') { echoCmd(''); return; }
      submit(cmd);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (histIdx < cmdHistory.length - 1) {
        histIdx++;
        input.value = cmdHistory[histIdx];
      }
      setTimeout(renderMirror, 0);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) {
        histIdx--;
        input.value = cmdHistory[histIdx];
      } else {
        histIdx = -1;
        input.value = '';
      }
      setTimeout(renderMirror, 0);
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      var v = input.value, s = suggestion(v);
      if (s) { input.value = v + s; }
      else if (v && Date.now() - lastTab < 500) {
        var lv = v.toLowerCase();
        var hits = allNames().filter(function (c) { return c.indexOf(lv) === 0; });
        if (hits.length > 1) { echoCmd(v); print(hits.join('   '), 'term-dim'); }
      }
      lastTab = Date.now();
      setTimeout(renderMirror, 0);
    }
    if (e.key === 'ArrowRight' && input.selectionStart === input.value.length) {
      var g = suggestion(input.value);
      if (g) { e.preventDefault(); input.value += g; setTimeout(renderMirror, 0); }
    }
    if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); cmdClear(); }
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && input.selectionStart === input.selectionEnd) {
      e.preventDefault();
      echoCmd(input.value + '^C');
      input.value = '';
      renderMirror();
    }
  });

  /* a sent command makes one ripple in the glass, from where the cursor was */
  function ripple() {
    var b = drop.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent('lg-ripple', { detail: { el: wrap, x: b.left + b.width / 2, y: b.top + b.height / 2 } }));
  }
  function submit(cmd) {
    if (wrap.classList.contains('is-min')) size('min');
    ripple();
    cmdHistory.unshift(cmd);
    cmdCount++;
    document.getElementById('ts-count').textContent = cmdCount + (cmdCount === 1 ? ' command' : ' commands');
    echoCmd(cmd);
    runCommand(cmd);
  }

  function runCommand(raw) {
    raw = raw.replace(/\s+/g, ' ');
    var cmd = raw.toLowerCase();
    if (has(commands, cmd)) { commands[cmd](); return; }
    var sp = cmd.indexOf(' ');
    if (sp > 0 && has(argCommands, cmd.slice(0, sp))) {
      var name = cmd.slice(0, sp), arg = raw.slice(sp + 1);
      argCommands[name](name === 'echo' || name === 'audit' ? arg : arg.toLowerCase());
      return;
    }
    if (has(argCommands, cmd)) { argCommands[cmd](''); return; }
    print('command not found: ' + raw + '  (use -h or --help)', 'term-red');
    var close = closest(cmd);
    if (close) printHTML('<span class="term-dim">did you mean </span>' + cmdLink(close) + '<span class="term-dim">?</span>');
    blank();
  }

  /* nearest command name for typos */
  function closest(cmd) {
    var best = null, bd = 3;
    allNames().forEach(function (c) {
      c = c.trim();
      var d = lev(cmd.split(' ')[0], c.split(' ')[0]);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function lev(a, b) {
    var m = [], i, j;
    for (i = 0; i <= b.length; i++) m[i] = [i];
    for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++)
      m[i][j] = b.charAt(i - 1) === a.charAt(j - 1) ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
    return m[b.length][a.length];
  }

  /* ════════ commands ════════ */

  function cmdHelp() {
    blank();
    print('Available commands:', 'term-green');
    grid([
      ['whoami', 'who is DeFiBreacher'],
      ['skills', 'technical skills'],
      ['contact', 'how to reach me'],
      ['status', 'current availability'],
      ['audits', 'audit reports'],
      ['blogs', 'newest blog posts'],
      ['tools', 'security toolkit'],
      ['ls', 'list files'],
      ['cat about.txt', 'read about file'],
      ['clear', 'clear terminal'],
      ['ping', 'ping the site'],
      ['nmap', 'scan the site'],
      ['history', 'command history'],
      ['neofetch', 'system info'],
      ['socials', 'all my links'],
      ['themes', 'switch site theme'],
      ['cd <page>', 'audits, reading, ctf, bucket-list, blogs, ~'],
      ['open <name>', 'github, twitter, telegram, medium'],
      ['audit <file>', 'run a demo contract scan'],
      ['echo date pwd uname uptime', 'the usual']
    ].map(function (r) {
      var click = r[0].indexOf('<') === -1 && r[0].indexOf('echo') !== 0;
      return [click ? cmdLink(r[0]) : '<span class="term-blue">' + esc(r[0]) + '</span>', esc(r[1])];
    }), 'is-help');
    print('...and maybe a few more, you\'ll have to find that yourself 👀', 'term-dim');
    print('tip: Tab or → completes, ↑ ↓ history, Ctrl+L clears, click any command', 'term-dim');
    blank();
  }

  function cmdWhoami() {
    blank();
    print('DeFiBreacher', 'term-green');
    print('I\'m a Web3 Security Researcher & Smart Contract Auditor', 'term-white');
    print('Specializing in EVM and Solana-based protocol security.', '');
    print('Finding bugs before the bad guys do.', '');
    blank();
  }

  function cmdSkills() {
    blank();
    print('Skills:', 'term-green');
    grid(['Smart Contract Auditing', 'Rust / Solana Audit', 'DeFi Security', 'Solidity', 'Vyper', 'Rust', 'Foundry', 'Hardhat', 'Slither', 'Echidna', 'Aderyn', 'Halmos', 'Remix', 'VSCode'].map(function (s) { return [esc(s)]; }), 'is-list');
    blank();
  }

  function cmdContact() {
    blank();
    print('Contact:', 'term-green');
    grid([
      ['Email', link('mailto:defibreacher@gmail.com', 'defibreacher@gmail.com')],
      ['Twitter', link(LINKS.twitter, 'x.com/DeFiBreacher')],
      ['Telegram', link(LINKS.telegram, 't.me/DeFiBreacher')],
      ['GitHub', link(LINKS.github, 'github.com/DeFiBreacher')],
      ['Medium', link(LINKS.medium, 'medium.com/@DeFiBreacher')]
    ]);
    blank();
  }

  function cmdStatus() {
    blank();
    print('Current Status:', 'term-green');
    print('  [●] Available for smart contract audits', 'term-amber');
    print('  [●] Open to collaborations', 'term-amber');
    print('  [●] Active on competitive audit platforms', 'term-amber');
    print('  Reach out via Twitter or Telegram to discuss.', 'term-dim');
    blank();
  }

  function cmdAudits() {
    blank();
    print('Audit Reports:', 'term-green');
    printHTML('  The full list: ' + cmdLink('cd audits'));
    print('  All reports are publicly available on GitHub.', '');
    printHTML('  ' + link(LINKS.github, 'github.com/DeFiBreacher'));
    blank();
  }

  function cmdBlog() {
    blank();
    print('Blog Posts:', 'term-green');
    if (!POSTS.length) print('  Nothing here yet.', 'term-dim');
    POSTS.forEach(function (p) { printHTML('  ' + link(p.u, p.t) + '<span class="term-dim">   ' + esc(p.d) + '</span>'); });
    printHTML('  <span class="term-dim">All of them: </span>' + cmdLink('cd blogs'));
    blank();
  }

  function cmdTools() {
    blank();
    print('Security Toolkit:', 'term-green');
    grid([
      ['Foundry', 'testing &amp; fuzzing framework'],
      ['Hardhat', 'development environment'],
      ['Slither', 'static analyzer'],
      ['Echidna', 'fuzzer'],
      ['Mythril', 'security analysis'],
      ['Aderyn', 'Rust-based analyzer'],
      ['Halmos', 'symbolic testing'],
      ['HEVM', 'EVM equivalence checker'],
      ['Remix', 'quick testing'],
      ['VSCode', 'editor']
    ]);
    blank();
  }

  function cmdLs() {
    blank();
    print('drwxr-xr-x  about.txt', 'term-blue');
    print('drwxr-xr-x  audits.txt', 'term-blue');
    print('drwxr-xr-x  blog/', 'term-blue');
    print('drwxr-xr-x  tools/', 'term-blue');
    print('-rw-------  secret.txt   [ENCRYPTED]', 'term-red');
    blank();
  }

  function cmdAbout() {
    blank();
    print('// about.txt', 'term-dim');
    print('Engineer by training. Hacker by choice.', 'term-white');
    print('I audit smart contracts, break DeFi protocols,', '');
    print('and occasionally touch grass as a gamer.', '');
    blank();
  }

  function cmdClear() {
    output.innerHTML = '';
  }

  function cmdSudo() {
    blank();
    print('[sudo] password for root:', '');
    setTimeout(function () {
      print('Sorry, try again.', 'term-red');
      setTimeout(function () {
        print('Sorry, try again.', 'term-red');
        setTimeout(function () {
          print('sudo: 3 incorrect password attempts', 'term-red');
          print('nice try though 😄', 'term-dim');
          blank();
        }, 800);
      }, 800);
    }, 600);
  }

  function cmdRm() {
    blank();
    print('lol absolutely not.', 'term-red');
    blank();
  }

  function cmdHack() {
    blank();
    print('Initializing breach protocol...', 'term-green');
    var lines = [
      { text: 'Scanning target...', cls: '', delay: 400 },
      { text: 'Bypassing firewall... [░░░░░░░░░░] 0%', cls: '', delay: 900 },
      { text: 'Bypassing firewall... [██████████] 100%', cls: 'term-green', delay: 1400 },
      { text: 'ERROR: Target too powerful. Aborting.', cls: 'term-red', delay: 2000 },
      { text: 'Nice try. Don\'t play the player. 🍷', cls: 'term-dim', delay: 2600 }
    ];
    lines.forEach(function (l) {
      setTimeout(function () { print(l.text, l.cls); }, l.delay);
    });
    setTimeout(function () { blank(); }, 3200);
  }

  function cmdMatrix() {
    blank();
    print('Initiating matrix sequence...', 'term-green');
    setTimeout(function () {
      var canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:99997;pointer-events:none;';
      document.body.appendChild(canvas);
      var ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      var cols = Math.floor(canvas.width / 14);
      var drops = Array(cols).fill(1);
      var tint = getComputedStyle(page).getPropertyValue('--dfb-accent-2').trim() || '#4ec9b0';
      var chars = '01アイウエオカキクケコ@#$%&';
      var interval = setInterval(function () {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = tint;
        ctx.font = '14px JetBrains Mono';
        drops.forEach(function (y, i) {
          ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 14, y * 14);
          if (y * 14 > canvas.height && Math.random() > 0.975) drops[i] = 0;
          drops[i]++;
        });
      }, 50);
      setTimeout(function () {
        clearInterval(interval);
        document.body.removeChild(canvas);
        print('Matrix sequence complete.', 'term-dim');
        blank();
      }, 5000);
    }, 500);
  }

  function cmdDbz() {
    blank();
    print('Reading power levels...', 'term-amber');
    var counter = 0;
    var target = 9001;
    var interval = setInterval(function () {
      counter += Math.floor(Math.random() * 500 + 200);
      if (counter >= target) {
        counter = target;
        clearInterval(interval);
        print('Power level: ' + counter.toLocaleString(), 'term-amber');
        setTimeout(function () {
          print('"What?! 9,000?! There\'s no way that can be right!"', 'term-white');
          setTimeout(function () {
            print('"IT\'S OVER 9,000!!" 💥', 'term-red');
            blank();
          }, 1000);
        }, 500);
      } else {
        var last = output.lastElementChild;
        if (last && last.textContent.indexOf('Power level:') === 0) {
          last.textContent = 'Power level: ' + counter.toLocaleString();
        } else {
          print('Power level: ' + counter.toLocaleString(), 'term-amber');
        }
      }
    }, 100);
  }

  function cmdPing() {
    blank();
    print('PING defibreacher.github.io (185.199.108.153)', '');
    var times = [12, 11, 13, 12];
    times.forEach(function (t, i) {
      setTimeout(function () {
        print('64 bytes from 185.199.108.153: icmp_seq=' + (i + 1) + ' ttl=57 time=' + t + ' ms', 'term-green');
      }, i * 500);
    });
    setTimeout(function () {
      blank();
      print('--- defibreacher.github.io ping statistics ---', 'term-dim');
      print('4 packets transmitted, 4 received, 0% packet loss', 'term-green');
      print('rtt min/avg/max = 11/12/13 ms', 'term-dim');
      blank();
    }, 2500);
  }

  function cmdNmap() {
    blank();
    print('Starting Nmap scan on defibreacher.github.io...', 'term-green');
    setTimeout(function () {
      print('PORT     STATE  SERVICE', 'term-dim');
      print('80/tcp   open   http', 'term-green');
      print('443/tcp  open   https', 'term-green');
      print('22/tcp   closed ssh     (nice try)', 'term-red');
      print('1337/tcp filtered  ???', 'term-amber');
      blank();
      print('Nmap done. 1 IP address scanned.', 'term-dim');
      blank();
    }, 1500);
  }

  function cmdShowHistory() {
    blank();
    var fakeHistory = [
      '1  whoami',
      '2  ls',
      '3  cat secret.txt',
      '4  sudo rm -rf /',
      '5  ping defibreacher.github.io',
      '6  nmap',
      '7  cat about.txt',
      '8  audits',
      '9  hack',
      '10 help'
    ];
    fakeHistory.forEach(function (l) { print('  ' + l, 'term-dim'); });
    /* then what you typed yourself */
    cmdHistory.slice().reverse().forEach(function (c, i) { print('  ' + (i + 11) + ' ' + c, 'term-white'); });
    blank();
  }

  /* ════════ new commands ════════ */

  function uptimeStr() {
    var s = Math.floor((Date.now() - START) / 1000);
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  function cmdNeofetch() {
    blank();
    var theme = document.documentElement.getAttribute('data-dfb-theme') || 'default';
    var art = [
      '    ▄▄████████▄▄    ',
      '  ▄██▀▀      ▀▀██▄  ',
      '  ██   ▄████▄   ██  ',
      '  ██   ██  ██   ██  ',
      '  ██   ██████   ██  ',
      '  ▀██▄   ▀▀   ▄██▀  ',
      '    ▀██▄▄  ▄▄██▀    ',
      '       ▀▀██▀▀       '
    ];
    var info = [
      ['', '<span class="term-green">root</span><span class="term-dim">@</span><span class="term-green">defibreacher</span>'],
      ['', '<span class="term-dim">-------------------</span>'],
      ['Role', 'Web3 Security Researcher &amp; Auditor'],
      ['Focus', 'EVM · Solana · DeFi'],
      ['Shell', 'dfb-sh 2.0'],
      ['Host', 'GitHub Pages'],
      ['Theme', esc(theme)],
      ['Uptime', uptimeStr()],
      ['', '<span style="color:#e05252">███</span><span style="color:#ffb300">███</span><span style="color:#4ec9b0">███</span><span style="color:#56b6c2">███</span><span style="color:#79b8ff">███</span><span style="color:#c792ea">███</span>']
    ];
    for (var i = 0; i < Math.max(art.length, info.length); i++) {
      var a = art[i] || new Array(21).join(' ');
      var r = info[i];
      var right = r ? (r[0] ? '<span class="term-cyan">' + r[0] + '</span><span class="term-dim">: </span>' + r[1] : r[1]) : '';
      printHTML('<span class="term-green">' + esc(a) + '</span>  ' + right);
    }
    blank();
  }

  function cmdPwd() { print('/home/defibreacher', ''); }

  function cmdDate() { print(new Date().toString(), ''); }

  function cmdUname() { print('dfb-sh 2.0 defibreacher x86_64 GNU/Linux (actually GitHub Pages)', ''); }

  function cmdUptime() { print('up ' + uptimeStr() + ', 1 user, load average: 0.13, 0.37, 13.37', ''); }

  function cmdEcho(t) { print(t || '', 'term-white'); }

  function cmdSecret() {
    blank();
    print('cat: secret.txt: Permission denied', 'term-red');
    print('  [ENCRYPTED] it\'s not here. it was never here. 👀', 'term-dim');
    blank();
  }

  function cmdCd(arg) {
    arg = (arg || '~').replace(/^\/|\/$/g, '') || '~';
    if (arg === '..') { print('you\'re already at the top. there is no escape.', 'term-dim'); return; }
    if (!has(PAGES, arg)) {
      print('cd: no such directory: ' + arg, 'term-red');
      printHTML('<span class="term-dim">try: </span>' + ['audits', 'reading', 'ctf', 'bucket-list', 'blogs', '~'].map(function (p) { return cmdLink('cd ' + p); }).join('<span class="term-dim">  </span>'));
      return;
    }
    print('→ opening /' + PAGES[arg] + ' ...', 'term-green');
    setTimeout(function () { window.location.href = BASE + PAGES[arg]; }, 450);
  }

  function cmdOpen(arg) {
    var url = has(LINKS, arg) ? LINKS[arg] : '';
    if (!url) {
      print('open: unknown link: ' + (arg || '(none)'), 'term-red');
      printHTML('<span class="term-dim">try: </span>' + Object.keys(LINKS).filter(function (k) { return k !== 'x'; }).map(function (k) { return cmdLink('open ' + k); }).join('<span class="term-dim">  </span>'));
      return;
    }
    var line = print('→ opening ' + arg + ' in 3', 'term-green');
    var n = 3;
    var iv = setInterval(function () {
      n--;
      if (n > 0) { line.textContent = '→ opening ' + arg + ' in ' + n; return; }
      clearInterval(iv);
      var w = null;
      try { w = window.open(url, '_blank', 'noopener'); } catch (e) {}
      line.textContent = '→ opened ' + url.replace('https://', '') + ' in a new tab ✓';
      /* noopener makes window.open return null even when it worked, so always leave a link too */
      printHTML('<span class="term-dim">  didn\'t open? </span><a class="t-cmd" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url.replace('https://', '')) + '</a>');
      blank();
    }, 1000);
  }

  function cmdSocials() {
    blank();
    print('Links (click to open):', 'term-green');
    Object.keys(LINKS).filter(function (k) { return k !== 'x'; }).forEach(function (k) {
      printHTML('  ' + cmdLink('open ' + k) + '<span class="term-dim">   ' + esc(LINKS[k].replace('https://', '')) + '</span>');
    });
    blank();
  }

  function cmdThemes() {
    blank();
    var cur = document.documentElement.getAttribute('data-dfb-theme') || 'default';
    print('Themes:', 'term-green');
    THEMES.forEach(function (t) {
      printHTML('  ' + cmdLink('theme ' + t) + (t === cur ? '<span class="term-amber">   ← current</span>' : ''));
    });
    blank();
  }

  function cmdTheme(arg) {
    if (!arg) { cmdThemes(); return; }
    var t = arg.replace(/\s+/g, '').replace('tokyo-night', 'tokyonight');
    if (THEMES.indexOf(t) === -1) { print('theme: unknown theme: ' + arg + '  (try themes)', 'term-red'); return; }
    var btn = document.querySelector('.theme-option[data-theme="' + t + '"]');
    if (btn) { btn.click(); }
    else {
      document.documentElement.setAttribute('data-dfb-theme', t);
      try { localStorage.setItem('dfb-theme', t); } catch (e) {}
    }
    print('theme set to ' + t, 'term-green');
  }

  function cmdAuditScan(arg) {
    var file = (arg || '').trim() || 'Vault.sol';
    blank();
    print('dfb-audit v2.0 (demo) — scanning ' + file, 'term-green');
    var bar = print('[░░░░░░░░░░░░░░░░░░░░] 0%', 't-bar');
    var p = 0;
    var iv = setInterval(function () {
      p = Math.min(100, p + Math.floor(Math.random() * 14 + 6));
      var n = Math.round(p / 5);
      bar.textContent = '[' + new Array(n + 1).join('█') + new Array(21 - n).join('░') + '] ' + p + '%';
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(function () {
          print('  [CRITICAL] reentrancy in withdraw(): external call before state update', 'term-red');
          print('  [HIGH]     missing access control on setOracle()', 'term-amber');
          print('  [MEDIUM]   spot price read from a single pool (oracle manipulation)', 'term-blue');
          print('  [LOW]      unchecked return value on transfer()', 'term-green');
          blank();
          printHTML('<span class="term-dim">4 findings. this was a demo scan, for real ones: </span>' + cmdLink('cd audits'));
          blank();
        }, 300);
      }
    }, 120);
  }

  function cmdMan(arg) {
    if (!arg) { print('What manual page do you want?', ''); return; }
    print('No manual entry for ' + arg + '. try ' + 'help', 'term-dim');
  }

  function cmdExit() {
    print('logout', '');
    print('Connection to defibreacher closed.', 'term-dim');
    inputLine.style.visibility = 'hidden';
    setTimeout(function () {
      print('...just kidding. nobody leaves the terminal 😄', 'term-green');
      blank();
      inputLine.style.visibility = '';
      if (FINE) input.focus({ preventScroll: true });
    }, 1400);
  }

  /* ── clicks: clickable commands, chips, focus ── */
  document.getElementById('terminal-page').addEventListener('click', function (e) {
    var c = e.target.closest('[data-cmd]');
    if (c) { e.preventDefault(); submit(c.getAttribute('data-cmd')); if (FINE) input.focus({ preventScroll: true }); return; }
    var w = e.target.closest('[data-win]');
    if (w) { var a = w.getAttribute('data-win'); if (a === 'close') { if (wrap.classList.contains('is-min')) size('min'); submit('exit'); } else size(a); }
  });
  body.addEventListener('click', function (e) {
    if (e.target.closest('a,button')) return;
    if (!window.getSelection || String(window.getSelection()) === '') input.focus({ preventScroll: true });
  });

  /* ── the three beads: close, make small, make wide ── */
  function size(what) {
    if (what === 'min') { var m = wrap.classList.toggle('is-min'); wrap.querySelector('[data-win=min]').setAttribute('aria-pressed', String(m)); body.inert = m; if (!m) scrollDown(); }
    else { var x = page.classList.toggle('is-wide'); wrap.querySelector('[data-win=max]').setAttribute('aria-pressed', String(x)); if (wrap.classList.contains('is-min')) size('min'); }
    var end = performance.now() + 620;      /* the glass follows while the size changes */
    (function follow() { window.dispatchEvent(new Event('lg-wake')); if (performance.now() < end) requestAnimationFrame(follow); })();
  }

  /* ── status bar clock ── */
  setInterval(function () { document.getElementById('ts-up').textContent = uptimeStr(); }, 1000);

  /* ── boot sequence (first visit in a session; skipped for reduced motion) ── */
  function ready() {
    document.getElementById('term-welcome').hidden = false;
    inputLine.hidden = false;
    renderMirror();
    if (FINE) input.focus({ preventScroll: true });
  }
  var booted = false;
  try { booted = sessionStorage.getItem('dfb-term-boot') === '1'; sessionStorage.setItem('dfb-term-boot', '1'); } catch (e) {}
  if (REDUCE || booted) { ready(); return; }
  var boot = document.getElementById('term-boot');
  var steps = [
    'Mounting /audits',
    'Loading exploit database',
    'Polishing the glass',
    'Waking up Jarvis',
    'Starting dfb-sh'
  ];
  steps.forEach(function (s, i) {
    setTimeout(function () {
      var d = document.createElement('div');
      d.className = 'term-line term-dim';
      d.innerHTML = '[ <span class="term-ok">OK</span> ] ' + esc(s);
      boot.appendChild(d);
      if (i === steps.length - 1) setTimeout(function () { boot.innerHTML = ''; ready(); }, 380);
    }, 120 + i * 130);
  });
})();
