/* 管理ページ：登録された企業の一覧（管理者パスワードで入る）。企業向けの画面からは一覧を取れない */
(function () {
  'use strict';
  var KEY = 'kt_admin_pw', main = document.getElementById('adMain'), acts = document.getElementById('adActions');
  var POOL = 100;   // デザインの数（web/app.js の DESIGNS の数。増やしたらここも直す）
  var pw = '', rows = [], at = '', openId = '', q = '', filt = 'all', sort = 'updated', issued = null;
  var base = location.href.replace(/admin\.html.*$/, '').replace(/[#?].*$/, '');   // 企業に伝えるURL（求人対応表メーカーの入口）
  function plainText(c) { return 'URL：' + base + '\nログインID：' + c.loginId + '\nパスワード：' + c.password; }
  function guideText(c) { return c.company + ' 御中\n\n求人対応表メーカーのログイン情報をお送りします。\n下記のURLを開き、ログインIDとパスワードを入力してください。\n\n' + plainText(c); }

  function h(tag, attrs) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'cls') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]);
    });
    (function add(list) {
      list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    })([].slice.call(arguments, 2));
    return e;
  }
  function toast(t) { var e = document.getElementById('adToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2200); }
  function api(body) {
    return fetch(window.KT_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'follow' })
      .then(function (r) { return r.json(); });
  }
  function copy(text) {
    function fallback() {
      var ta = h('textarea', { 'aria-hidden': 'true' }); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (_) {} ta.remove(); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }

  // ---------- ログイン ----------
  function showLogin(msg) {
    acts.hidden = true; main.textContent = '';
    var inp = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': '管理者パスワード', placeholder: '管理者パスワード' });
    var err = h('p', { cls: 'ad-err', text: msg || '', role: 'alert' });
    var btn = h('button', { cls: 'ad-btn primary', type: 'submit', text: 'ひらく' });
    var f = h('form', { cls: 'ad-login' }, h('h1', { text: '管理ページ' }), h('p', { text: '高卒採用バンクの担当者だけが入れます。' }), inp, err, btn);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!inp.value) return; btn.disabled = true; btn.textContent = '確認しています…';
      load(inp.value).catch(function () {}).then(function () { btn.disabled = false; btn.textContent = 'ひらく'; });
    });
    main.appendChild(f); inp.focus();
  }
  function load(p) {
    return api({ action: 'admin_list', adminPassword: p }).then(function (j) {
      if (!j || !j.ok) {
        var e = j && j.error;
        sessionStorage.removeItem(KEY); pw = '';
        showLogin(e === 'forbidden' ? 'パスワードが違います' : e === 'not_ready' ? '管理者パスワードがまだ設定されていません（GASで setAdminPassword を実行してください）' : 'うまく読み込めませんでした。しばらくしてからもう一度お試しください');
        return;
      }
      pw = p; sessionStorage.setItem(KEY, p); rows = j.list || []; at = j.at || ''; render();
    }, function () { showLogin('通信できませんでした。ネットワークを確認してください'); });
  }

  // ---------- IDとパスワードを発行する ----------
  function copyBtn(label, text, done) { return h('button', { cls: 'ad-btn sm', type: 'button', text: label, onclick: function () { copy(text).then(function (ok) { toast(ok ? done : 'コピーできませんでした。文字を選んでコピーしてください'); }); } }); }
  function issuedCard() {
    if (!issued) return null;
    var c = issued;
    return h('div', { cls: 'ad-issued' },
      h('b', { text: c.company + ' のログイン情報を発行しました' }),
      h('pre', { cls: 'ad-pre', text: plainText(c) }),
      h('div', { cls: 'ad-row' },
        copyBtn('URL・ID・パスワードをコピー', plainText(c), 'コピーしました'),
        copyBtn('案内文つきでコピー', guideText(c), '案内文つきでコピーしました'),
        h('button', { cls: 'ad-btn sm', type: 'button', text: '閉じる', onclick: function () { issued = null; render(); } })),
      h('p', { cls: 'ad-muted', text: 'この内容は、下の一覧からもいつでも見られます。' }));
  }
  function norm(n) { return String(n || '').normalize('NFKC').toLowerCase().replace(/[\s　]+/g, '').replace(/株式会社|有限会社|合同会社|\(株\)|\(有\)/g, ''); }
  function issuePanel() {
    var inp = h('input', { type: 'text', placeholder: '企業名（例：株式会社みらい工業）', 'aria-label': '企業名', maxlength: '80' });
    var btn = h('button', { cls: 'ad-btn primary', type: 'submit', text: 'IDとパスワードを発行' });
    var f = h('form', { cls: 'ad-issue' }, h('label', {}, h('span', { text: '新しい企業を追加する' }), inp), btn);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var name = inp.value.trim(); if (!name) { inp.focus(); return; }
      var dup = rows.filter(function (r) { return norm(r.company) === norm(name); })[0];
      if (dup && !confirm('「' + dup.company + '」はすでに登録されています。別の企業として、もう1つ発行しますか。')) return;
      btn.disabled = true; btn.textContent = '発行しています…';
      api({ action: 'admin_create', adminPassword: pw, company: name, pool: POOL }).then(function (j) {
        if (!j.ok) { toast(j.error === 'no_company' ? '企業名を入れてください' : '発行できませんでした。もう一度お試しください'); return; }
        issued = { company: j.company, loginId: j.loginId, password: j.password }; return load(pw);
      }, function () { toast('通信できませんでした'); }).then(function () { btn.disabled = false; btn.textContent = 'IDとパスワードを発行'; });
    });
    return f;
  }
  function reissue(r) {
    if (!confirm('「' + r.company + '」のログインIDとパスワードを新しく発行します。\n\nいまのIDとパスワードは使えなくなります。企業へ新しいものをお伝えしてください。よろしいですか。')) return;
    api({ action: 'admin_reissue', adminPassword: pw, id: r.id }).then(function (j) {
      if (!j.ok) { toast('発行し直せませんでした'); return; }
      issued = { company: j.company, loginId: j.loginId, password: j.password }; return load(pw);
    }, function () { toast('通信できませんでした'); });
  }

  // ---------- 一覧 ----------
  function left(r) { return r.s && typeof r.s.left === 'number' ? r.s.left : -1; }
  function visible() {
    var kw = q.trim().toLowerCase().normalize('NFKC');
    var list = rows.filter(function (r) {
      if (filt === 'todo' && !(left(r) > 0)) return false;
      if (filt === 'done' && left(r) !== 0) return false;
      if (!kw) return true;
      var s = r.s || {};
      return [r.company, r.contact, s.person, s.mail, s.tel, s.addr, (s.jobs || []).join(' ')].join(' ').toLowerCase().normalize('NFKC').indexOf(kw) >= 0;
    });
    var by = { updated: function (a, b) { return a.updated < b.updated ? 1 : -1; }, created: function (a, b) { return a.created < b.created ? 1 : -1; },
      name: function (a, b) { return a.company.localeCompare(b.company, 'ja'); }, left: function (a, b) { return left(b) - left(a); },
    };
    return list.sort(by[sort]);
  }
  function pill(r) {
    var n = left(r);
    return n === 0 ? h('span', { cls: 'pill ok', text: '入力完了' }) : n > 0 ? h('span', { cls: 'pill warn', text: 'あと' + n + '件' }) : h('span', { cls: 'pill', text: '不明' });
  }
  function detail(r) {
    var s = r.s || {}, dl = h('dl');
    function add(k, v) { if (v === '' || v == null || (Array.isArray(v) && !v.length)) return; dl.appendChild(h('dt', { text: k })); dl.appendChild(h('dd', { text: Array.isArray(v) ? v.join('、') : v })); }
    if (s.areas > 1) add('募集エリア（' + s.areas + 'つ）', (s.areaNames || []).map(function (t, i) { return t || 'エリア' + (i + 1); }));
    add('募集職種', s.jobs); add('向いている生徒像', s.student); add('ひとことキャッチ', s.catchcopy);
    add('勤務地', s.location); add('基本給', s.base); add('年間休日', s.days); add('昨年度の採用人数', s.lastYear);
    add('差出人（送付状）', [s.person, s.tel, s.mail].filter(Boolean).join('　')); add('差出人の住所', s.addr);
    add('高卒入社の社員', s.hs); add('会社見学', s.tour); add('送付日', r.sendDate);
    if (r.loginId) { add('ログインID', r.loginId); add('パスワード', r.password); }
    dl.appendChild(h('dt', { text: '閲覧用URL' })); dl.appendChild(h('dd', { cls: 'urlbox', text: r.url || '（まだありません）' }));
    return dl;
  }
  function render() {
    main.textContent = ''; acts.hidden = false; document.getElementById('adAt').textContent = at ? at + ' 時点' : '';
    var done = rows.filter(function (r) { return left(r) === 0; }).length, todo = rows.filter(function (r) { return left(r) > 0; }).length;
    main.appendChild(issuePanel()); var ic = issuedCard(); if (ic) main.appendChild(ic);
    main.appendChild(h('div', { cls: 'ad-cards' },
      h('div', { cls: 'ad-card' }, h('b', { text: String(rows.length) }), h('span', { text: '登録した企業' })),
      h('div', { cls: 'ad-card' }, h('b', { text: String(done) }), h('span', { text: '入力完了' })),
      h('div', { cls: 'ad-card' }, h('b', { text: String(todo) }), h('span', { text: '入力の途中' })),
      h('div', { cls: 'ad-card' }, h('b', { text: String(rows.filter(function (r) { return r.count > 1; }).length) }), h('span', { text: '入力を始めた企業' }))));
    var search = h('input', { type: 'search', placeholder: '企業名・担当者・メール・職種で探す', 'aria-label': '検索', value: q });
    var sel = function (opts, cur, fn, label) {
      var s = h('select', { 'aria-label': label }); opts.forEach(function (o) { var op = h('option', { value: o[0], text: o[1] }); if (o[0] === cur) op.selected = true; s.appendChild(op); });
      s.addEventListener('change', function () { fn(s.value); }); return s;
    };
    var tbody = h('tbody');
    function fill() {
      tbody.textContent = ''; var list = visible(); count.textContent = list.length + '社を表示';
      if (!list.length) { tbody.appendChild(h('tr', {}, h('td', { colspan: '8', cls: 'ad-empty', text: '該当する企業はありません' }))); return; }
      list.forEach(function (r) {
        var s = r.s || {}, op = r.id === openId;
        tbody.appendChild(h('tr', { cls: 'row' },
          h('td', { cls: 'nm' }, r.company || '（企業名なし）', s.areas > 1 ? h('div', { cls: 'ad-muted', text: '募集エリア ' + s.areas + 'つ' }) : null),
          h('td', { text: r.contact || '' }),
          h('td', { text: (r.created || '').slice(0, 10) }),
          h('td', {}, (r.updated || '').slice(0, 16), h('div', { cls: 'ad-muted', text: r.count + '回保存' })),
          h('td', { cls: 'cred' }, r.loginId ? [h('div', {}, 'ID　', h('code', { text: r.loginId })), h('div', {}, 'PW　', h('code', { text: r.password || '' })), copyBtn('コピー', plainText(r), 'コピーしました')] : h('span', { cls: 'ad-muted', text: '企業が自分で登録（表示できません）' })),
          h('td', {}, pill(r)),
          h('td', { cls: 'num', text: r.design == null ? '' : String(r.design + 1) }),
          h('td', {}, h('div', { cls: 'ops' },
            r.url ? h('a', { cls: 'ad-btn sm', href: r.url, target: '_blank', rel: 'noopener noreferrer', text: '開く' }) : null,
            r.url ? h('button', { cls: 'ad-btn sm', type: 'button', text: 'URLコピー', onclick: function () { copy(r.url).then(function (ok) { toast(ok ? 'URLをコピーしました' : 'コピーできませんでした。詳細のURLを選んでコピーしてください'); }); } }) : null,
            h('button', { cls: 'ad-btn sm', type: 'button', text: '発行し直す', onclick: function () { reissue(r); } }),
            h('button', { cls: 'ad-btn sm', type: 'button', text: op ? '閉じる' : '詳細', 'aria-expanded': op ? 'true' : 'false', onclick: function () { openId = op ? '' : r.id; fill(); } })))));
        if (op) tbody.appendChild(h('tr', { cls: 'det' }, h('td', { colspan: '8' }, detail(r))));
      });
    }
    var count = h('span', { cls: 'ad-muted' });
    search.addEventListener('input', function () { q = search.value; fill(); });
    main.appendChild(h('div', { cls: 'ad-bar' }, search,
      sel([['all', 'すべて'], ['todo', '入力の途中のみ'], ['done', '入力完了のみ']], filt, function (v) { filt = v; fill(); }, '絞り込み'),
      sel([['updated', '更新が新しい順'], ['created', '登録が新しい順'], ['name', '企業名順'], ['left', '残りの項目が多い順']], sort, function (v) { sort = v; fill(); }, '並べ替え'), count));
    main.appendChild(h('div', { cls: 'ad-wrap' }, h('table', { cls: 'ad' },
      h('thead', {}, h('tr', {}, ['企業名', '企業の担当者', '登録日', '最終更新', 'ログインID／パスワード', '進み具合', 'デザイン', '操作'].map(function (t) { return h('th', { text: t }); }))), tbody)));
    fill();
  }

  // ---------- CSV ----------
  function csv() {
    var head = ['企業名', 'ログインID', 'パスワード', '企業の担当者', '登録日時', '最終更新', '保存回数', '進み具合', '募集エリア数', 'デザイン番号', '募集職種', '差出人', 'TEL', 'Mail', '住所', '閲覧用URL'];
    function esc(v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }
    var lines = [head.map(esc).join(',')];
    visible().forEach(function (r) {
      var s = r.s || {}, n = left(r);
      lines.push([r.company, r.loginId, r.password, r.contact, r.created, r.updated, r.count, n === 0 ? '入力完了' : n > 0 ? 'あと' + n + '件' : '', s.areas || 1, r.design == null ? '' : r.design + 1, (s.jobs || []).join('、'), s.person, s.tel, s.mail, s.addr, r.url].map(esc).join(','));
    });
    var d = new Date(), z = function (n) { return ('0' + n).slice(-2); };
    var a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })), download: '求人対応表_企業一覧_' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '.csv' });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  document.getElementById('adReload').addEventListener('click', function () { var b = this; b.disabled = true; load(pw).then(function () { b.disabled = false; toast('最新にしました'); }); });
  document.getElementById('adCsv').addEventListener('click', csv);
  document.getElementById('adOut').addEventListener('click', function () { sessionStorage.removeItem(KEY); pw = ''; rows = []; showLogin(''); });
  var saved = sessionStorage.getItem(KEY);
  if (saved) load(saved); else showLogin('');
})();
