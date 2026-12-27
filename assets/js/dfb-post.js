/* DeFiBreacher: one blog post. Table of contents, notes, "Part" titles, copy buttons. */
(function () {
  var po = document.getElementById('po'), body = po && po.querySelector('.content'); if (!body) return;
  var REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches, all = function (s, e) { return [].slice.call((e || body).querySelectorAll(s)); };
  function make(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function words(h) { var c = h.cloneNode(true); all('.anchor', c).forEach(function (a) { a.remove(); }); return c.textContent.trim(); }

  /* the contents list needs the plain titles, so it is read before the titles are dressed up */
  var heads = all('h1[id],h2[id]').filter(function (h) { return !h.hasAttribute('data-toc-skip'); }).map(function (h) { return { h: h, t: words(h), top: h.tagName === 'H1' }; });

  /* "# Part 1: Name" becomes a glass "Part 1" on a thread with the name under it */
  all('h1').forEach(function (h) {
    var m = /^(part\s+\w+)\s*[:.\u2013\u2014-]\s*(.+)$/i.exec(words(h)); if (!m) return;
    var row = make('span', 'po-pt'), pill = make('span', 'po-pl'); pill.appendChild(make('span', '', m[1])); row.appendChild(pill); h.textContent = ''; h.appendChild(row); h.appendChild(make('span', 'po-pn', m[2])); h.classList.add('po-part');
  });

  /* notes: a quote that starts with a bold label; a quote that is one bold sentence is a statement */
  all('blockquote').forEach(function (q) {
    if (/prompt-/.test(q.className)) return;
    var ps = [].filter.call(q.children, function (c) { return c.tagName === 'P'; }), first = ps[0], s = first && first.firstElementChild;
    if (ps.length === 1 && q.children.length === 1 && s && s.tagName === 'STRONG' && first.textContent.trim() === s.textContent.trim()) { q.classList.add('po-say'); return; }
    ps.forEach(function (p) {
      var b = p.firstChild; while (b && b.nodeType === 3 && !b.textContent.trim()) b = b.nextSibling;
      if (!b || b.tagName !== 'STRONG' || b.textContent.length > 60) return;
      var n = b.nextSibling, colon = /:\s*$/.test(b.textContent), after = n && n.nodeType === 3 && /^\s*:/.test(n.textContent); if (!colon && !after && n) return;
      b.textContent = b.textContent.replace(/\s*:\s*$/, ''); if (after) n.textContent = n.textContent.replace(/^\s*:\s*/, '').replace(/^[a-z]/, function (c) { return c.toUpperCase(); });
      b.classList.add('po-lb'); q.classList.add('po-note');
    });
  });

  /* code blocks the site generator does not colour (Solidity and other languages it does not know): same frame, name, copy button; Solidity gets its colours here */
  var SOL = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:e\d+)?)\b|\b(pragma|solidity|import|from|as|contract|interface|library|abstract|is|using|for|struct|enum|event|error|modifier|function|constructor|fallback|receive|returns?|if|else|while|do|break|continue|try|catch|revert|require|assert|emit|new|delete|unchecked|assembly|public|private|internal|external|view|pure|payable|virtual|override|constant|immutable|indexed|anonymous|memory|storage|calldata|transient|type)\b|\b(address|bool|string|bytes\d*|u?int\d*|mapping|true|false|this|super|msg|block|tx|abi|wei|gwei|ether|seconds|minutes|hours|days|weeks)\b|\b([A-Za-z_$][\w$]*)(?=\s*\()/g;
  function paint(c) {
    var t = c.textContent, f = document.createDocumentFragment(), at = 0; if (t.length > 60000) return;
    t.replace(SOL, function (m) { var i = arguments[arguments.length - 2], k = 1; while (!arguments[k]) k++; if (i > at) f.appendChild(document.createTextNode(t.slice(at, i))); f.appendChild(make('span', 'cs' + k, m)); at = i + m.length; return m; });
    f.appendChild(document.createTextNode(t.slice(at))); c.textContent = ''; c.appendChild(f);
  }
  all('pre > code').forEach(function (c) {
    if (c.closest('.highlight,.highlighter-rouge,.mermaid')) return;
    var pre = c.parentElement, l = (/language-([\w+#-]+)/.exec(c.className) || [])[1] || '', box = make('div', 'po-code'), bar = make('div', 'po-bar'); if (l === 'mermaid') return;
    bar.appendChild(make('span', '', l ? l.charAt(0).toUpperCase() + l.slice(1) : 'Code'));
    if (navigator.clipboard) {
      var b = make('button', '', 'Copy'); b.type = 'button'; bar.appendChild(b);
      b.addEventListener('click', function () { navigator.clipboard.writeText(c.textContent).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Not copied'; }).then(function () { setTimeout(function () { b.textContent = 'Copy'; }, 1800); }); });
    }
    pre.parentNode.insertBefore(box, pre); box.appendChild(bar); box.appendChild(pre); if (/^sol(idity)?$/i.test(l)) paint(c);
  });

  /* contents: beside the post on wide screens, behind a small pill on phones and tablets */
  function contents() {
    var nav = document.querySelector('.po-toc'); if (!nav || !heads.length) return;
    var MIN = +po.dataset.min || 1, lists = [], now = -2, tops = [], end = 1, start = 0;
    function fill(ol) {
      var part = null, links = heads.map(function (x) {
        var li = make('li'), a = make('a', '', x.t), box = ol; a.href = '#' + x.h.id;
        if (x.top) { part = make('ol'); li.className = 'po-g'; }
        else if (part) box = part;
        li.appendChild(a); if (x.top) { var w = make('div', 'po-sub'); w.appendChild(part); li.appendChild(w); }
        box.appendChild(li); return a;
      }); lists.push(links);
      ol.addEventListener('click', function (v) {
        var i = links.indexOf(v.target.closest('a')); if (i < 0) return; v.preventDefault(); if (dlg.open) dlg.close();
        heads[i].h.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' }); try { history.replaceState(null, '', '#' + heads[i].h.id); } catch (e) {}
        heads[i].h.tabIndex = -1; heads[i].h.focus({ preventScroll: true });
      });
    }
    var dlg = make('dialog', 'po-dlg'), pill = make('button', 'po-pill'), name = make('span'), left2 = make('small'), ol2 = make('ol'), x = make('button', 'po-x', 'Close');
    pill.type = x.type = 'button'; pill.setAttribute('aria-haspopup', 'dialog'); dlg.setAttribute('aria-label', 'Contents');
    pill.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>'; pill.appendChild(name); pill.appendChild(left2);
    var top = make('p', 'po-th'); top.appendChild(make('b', '', 'Contents')); top.appendChild(x); dlg.appendChild(top); dlg.appendChild(ol2); document.body.appendChild(pill); document.body.appendChild(dlg);
    fill(nav.querySelector('ol')); fill(ol2); nav.hidden = false; var left = nav.querySelector('.po-left');
    pill.addEventListener('click', function () { dlg.showModal(); var a = dlg.querySelector('a.on'); if (a) { a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); } });
    x.addEventListener('click', function () { dlg.close(); }); dlg.addEventListener('click', function (v) { if (v.target === dlg) dlg.close(); });

    function measure() { var y = scrollY; tops = heads.map(function (x) { return x.h.getBoundingClientRect().top + y; }); var r = body.getBoundingClientRect(); start = r.top + y; end = r.bottom + y; }
    function look() {
      due = 0; var y = scrollY + Math.min(innerHeight * .28, 240), i = -1; while (i + 1 < tops.length && tops[i + 1] <= y) i++;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && i >= 0) { for (var k = tops.length - 1; k > i; k--) if (tops[k] < scrollY + innerHeight - 80) { i = k; break; } }
      var p = Math.max(0, Math.min(1, (scrollY + innerHeight * .75 - start) / (end - start))), m = Math.ceil(MIN * (1 - p)), t = p > .995 ? 'Finished' : m + ' min left'; if (left.textContent !== t) { left.textContent = t; left2.textContent = t; }
      pill.classList.toggle('show', scrollY > 260 && scrollY + innerHeight < end + innerHeight * .5);
      if (i === now) return; now = i; name.textContent = i < 0 ? 'Contents' : heads[i].t.replace(/^part\s+\w+\s*[:.\u2013\u2014-]\s*/i, '');
      lists.forEach(function (ls) {
        ls.forEach(function (a, k) { a.classList.toggle('on', k === i); if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
        all('.po-g', ls[0].closest('ol')).forEach(function (g) { g.classList.toggle('open', !!(ls[i] && g.contains(ls[i]))); });
      });
      var a = lists[0][i], o = nav.querySelector('ol'); if (a && o.scrollHeight > o.clientHeight + 4) { var d = a.getBoundingClientRect(), b = o.getBoundingClientRect(); if (d.top < b.top + 30 || d.bottom > b.bottom - 30) o.scrollTop += d.top - b.top - b.height / 2; }
      window.dispatchEvent(new Event('lg-wake'));
    }
    var due = 0; function ask() { if (!due) due = requestAnimationFrame(look); }
    measure(); look(); addEventListener('scroll', ask, { passive: true });
    new ResizeObserver(function () { measure(); ask(); }).observe(body); addEventListener('resize', function () { measure(); ask(); }); addEventListener('load', function () { measure(); ask(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', contents); else contents();
})();
