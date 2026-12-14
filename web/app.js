'use strict';
(function () {
  // ---------- 小道具 ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') el.textContent = v;
      else if (k === 'cls') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { add(el, x); });
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  function fmtDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return '';
    var d = new Date(s + 'T00:00:00');
    return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）';
  }
  function num(v) { v = String(v == null ? '' : v).trim(); return /^\d+$/.test(v) ? Number(v).toLocaleString('ja-JP') : v; }
  function joinSel(f) { return (f.sel || []).join('・'); }

  // ---------- 選択肢つき項目（選んだものだけ表示・＋自分で追加） ----------
  function chips(options, sel) { return { opts: options.slice(), sel: (sel || []).slice() }; }

  // ---------- プラスアルファの部品 ----------
  var EXTRAS = [
    { key: 'kengaku', group: 'teacher', title: '応募前職場見学', presets: ['随時受け入れ（要事前連絡）', '保護者の同伴可', '所要時間 約2時間', '交通費支給'], ph: '（例：7月下旬〜8月末まで随時）' },
    { key: 'senkou', group: 'teacher', title: '選考日程・結果通知', presets: ['選考日は応募書類到着後に個別調整', '結果は選考後7日以内に学校へ通知'], ph: '（例：9月中旬以降、順次選考）' },
    { key: 'tsukin', group: 'teacher', title: '通勤', presets: ['自動車通勤可', 'バイク通勤可', '自転車通勤可', '駐車場無料', '通勤手当あり', '運転免許の取得支援あり', '最寄り駅から送迎あり'], ph: '（例：◯◯駅から徒歩10分）' },
    { key: 'kenshu', group: 'teacher', title: '入社後の研修・サポート', presets: ['入社時研修あり', 'OJT（先輩が付いて指導）', 'メンター制度あり', '定期面談あり'], ph: '（例：最初の3か月は先輩と2人1組で作業）' },
    { key: 'teichaku', group: 'teacher', title: '定着の状況', presets: [], ph: '（例：直近3年の高卒入社者 6名中5名が在籍）' },
    { key: 'jisseki', group: 'teacher', title: '本校・近隣校からの採用実績', presets: [], ph: '（例：2024年 ◯◯高校 1名）' },
    { key: 'day', group: 'company', title: '1日の流れ', presets: [], ph: '（例：8:00 朝礼・作業の確認）' },
    { key: 'kyuka', group: 'company', title: '休日・休暇の特長', presets: ['完全週休2日制', '有給休暇の取得を推奨', '夏季・年末年始の連休あり'], ph: '（例：年間休日120日）' },
    { key: 'kyuyo', group: 'company', title: '給与モデル', presets: [], ph: '（例：入社1年目 月給19万円＋賞与）' },
    { key: 'senpai', group: 'company', title: '先輩社員の声', presets: [], ph: '（例：◯◯高校卒・入社2年目「…」）' },
    { key: 'fukuri', group: 'company', title: '福利厚生', presets: ['社会保険完備', '退職金制度', '制服貸与', '食事補助', '住宅手当', '家族手当', '資格手当', '健康診断', '社員旅行', '育児休業の取得実績あり'], ph: '（例：誕生日休暇）' },
    { key: 'career', group: 'company', title: 'キャリアステップ', presets: [], ph: '（例：3年目 班長 → 5年目 主任）' },
    { key: 'shikaku', group: 'company', title: '資格取得の支援', presets: ['受験費用を会社負担', '講習の受講費用を会社負担', '合格後に資格手当'], ph: '（例：フォークリフト運転技能講習）' },
    { key: 'message', group: 'company', title: '採用担当からひとこと', presets: [], ph: '（例：未経験でも安心して始められます）' }
  ];
  var EX = {}; EXTRAS.forEach(function (x) { EX[x.key] = x; });
  function cardOrder() {
    var o = (state.order || []).filter(function (k) { return EX[k]; });
    EXTRAS.forEach(function (x) { if (o.indexOf(x.key) < 0) o.push(x.key); });
    return o;
  }
  function moveCard(key, d) {
    var o = cardOrder().filter(function (k) { var e = state.extras[k]; return e && e.on; });
    var i = o.indexOf(key), j = i + d; if (i < 0 || j < 0 || j >= o.length) return;
    o[i] = o[j]; o[j] = key;
    var rest = cardOrder().filter(function (k) { return o.indexOf(k) < 0; });
    state.order = o.concat(rest); changed(); refreshEditors();
  }

  var THEMES = [
    { key: 'hyo', name: '表（原本に近い）' },
    { key: 'obi', name: '見出し帯' },
    { key: 'sen', name: 'すっきり線' },
    { key: 'futa', name: '強み2段' }
  ];

  function blank() {
    return {
      v: 1, theme: 'hyo', size: 'm', design: -1, areaName: '',
      sendDate: '', company: '', contact: '',
      lastYear: { hired: '', male: '', female: '', applicants: '' },
      jobs: [{ title: '', count: '', male: '', female: '', fumon: false }],
      exam: {
        changed: '', changeNote: '',
        interview: chips(['個人面接', '集団面接'], []),
        aptitude: chips(['SPI', 'クレペリン'], []),
        other: chips(['作文'], []),
        academic: chips(['一般常識', '国語', '数学', '英語', '社会', '理科'], [])
      },
      points: '', ideal: '', overview: '', business: '',
      location: '', transfer: { has: '', note: '' },
      holiday: { days: '', pattern: chips(['土', '日', '祝'], []), other: '', long: chips(['GW', '夏季', '年末年始'], []) },
      salary: { base: '', bonus: '', other: '' },
      work: { shift: '', shiftNote: '', on: '', off: '', otMonth: '', otDay: '' },
      aircon: '', foreign: '', dorm: { has: '', rent: '' },
      career: '', others: '',
      catchcopy: '', student: '', appeal: [], order: [],
      letter: { zip: '', addr: '', person: '', tel: '', mail: '', hs: '', tour: '', lt: { first: { tone: '', shift: {}, text: {} }, known: { tone: '', shift: {}, text: {} } } },
      extras: {}
    };
  }

  // ---------- 状態 ----------
  var state = blank();
  // 募集エリア：areas の1つ1つが、シート1枚＋送付状2種類ぶんの内容（state は、いま開いているエリア）。
  // 保存するときは、1つ目のエリアを今までどおりの形で、2つ目以降を moreAreas に入れる（古いデータは、そのまま「エリア1つ」として開ける）
  var areas = [state], cur = 0, AREA_MAX = 40, DOC_LIMIT = 40000;
  function docData() { var d = {}; Object.keys(areas[0]).forEach(function (k) { d[k] = areas[0][k]; }); d.moreAreas = areas.slice(1); return d; }
  function useArea(i) { cur = i; state = areas[i]; }
  function loadDoc(data) {
    var d = data && typeof data === 'object' ? data : {}, first = {};
    Object.keys(d).forEach(function (k) { if (k !== 'moreAreas') first[k] = d[k]; });
    areas = [merge(blank(), first)];
    (Array.isArray(d.moreAreas) ? d.moreAreas.slice(0, AREA_MAX - 1) : []).forEach(function (a) { areas.push(merge(blank(), a)); });
    areas.forEach(function (a) { a.company = areas[0].company; a.design = areas[0].design; });
    useArea(0); markBase();
  }
  function resetDoc() { areas = [blank()]; useArea(0); markBase(); }
  var remote = null; // {id, key, canEdit, viewKey}
  var DRAFT = 'kt_draft_v1';

  function saveDraft() { if (remote) return; try { localStorage.setItem(DRAFT, JSON.stringify(docData())); } catch (_) {} }
  function clearDraft() { try { localStorage.removeItem(DRAFT); } catch (_) {} }
  var SESS = 'kt_sess_v1';
  function saveSess() { try { sessionStorage.setItem(SESS, JSON.stringify({ id: remote.id, key: remote.key, viewKey: remote.viewKey || '', loginId: remote.loginId || '' })); } catch (_) {} }
  function loadDraft() { try { var s = localStorage.getItem(DRAFT); if (s) loadDoc(JSON.parse(s)); } catch (_) {} }
  function merge(base, o) {
    if (!o || typeof o !== 'object') return base;
    Object.keys(base).forEach(function (k) {
      if (!(k in o)) return;
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && k !== 'extras' && k !== 'shift' && k !== 'text') base[k] = merge(base[k], o[k]);
      else base[k] = o[k];
    });
    if (o.extras && typeof o.extras === 'object') base.extras = o.extras;
    if (Array.isArray(o.appeal)) base.appeal = o.appeal.slice(0, 3);
    if (Array.isArray(o.order)) base.order = o.order;
    return base;
  }

  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, state); }
  function set(path, v) {
    var ks = path.split('.'), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = v;
    changed();
  }
  var tmr;
  function changed() { areas.forEach(function (a) { a.company = state.company; }); saveDraft(); renderSheet(); updateAreaTabs(); clearTimeout(tmr); tmr = setTimeout(function () { renderEditorValuesOnly(); }, 0); dirty = true; if (remote && remote.canEdit) { status('入力中…'); clearTimeout(autoT); autoT = setTimeout(function () { save(true).catch(function () {}); }, 1500); } }
  var autoT;
  var dirty = false;

  // ---------- 入力部品 ----------
  function autoGrow(el) { if (el.tagName !== 'TEXTAREA') return; el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }
  function txt(path, ph, opt) {
    opt = opt || {};
    // 数字以外は、Enterで改行できる欄（入れた行数に合わせて高さが伸びる）
    var el = h(opt.num ? 'input' : 'textarea', { cls: 'in' + (opt.num ? '' : ' grow'), placeholder: ph || '', 'data-path': path, maxlength: opt.max || (opt.area ? 400 : 120), rows: opt.num ? null : (opt.area ? 3 : 1), inputmode: opt.num ? 'numeric' : null });
    el.value = get(path) || '';
    el.addEventListener('input', function () { set(path, el.value); autoGrow(el); });
    if (!opt.num) setTimeout(function () { autoGrow(el); }, 0);
    return el;
  }
  function radio(path, options) {
    var wrap = h('div', { cls: 'seg' });
    options.forEach(function (o) {
      var b = h('button', { type: 'button', cls: 'segb' + (get(path) === o ? ' on' : ''), text: o, onclick: function () { set(path, get(path) === o ? '' : o); refreshEditors(); } });
      wrap.appendChild(b);
    });
    return wrap;
  }
  function chipField(path, ph) {
    var f = get(path), wrap = h('div', { cls: 'chips' });
    f.opts.forEach(function (o, i) {
      var on = f.sel.indexOf(o) >= 0;
      wrap.appendChild(h('button', { type: 'button', cls: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: function () {
        var s = f.sel.slice(), k = s.indexOf(o);
        if (k >= 0) s.splice(k, 1); else s.push(o);
        // 並びは選択肢の順に揃える
        s.sort(function (a, b) { return f.opts.indexOf(a) - f.opts.indexOf(b); });
        f.sel = s; changed(); refreshEditors();
      } }, o, i >= f.base ? h('span', { cls: 'x', text: '×', title: '削除', onclick: function (ev) {
        ev.stopPropagation(); f.opts.splice(f.opts.indexOf(o), 1); f.sel = f.sel.filter(function (x) { return x !== o; }); changed(); refreshEditors();
      } }) : null));
    });
    var inp = h('input', { cls: 'in addin', placeholder: ph || '＋ 自分で追加（例：玉手箱）', maxlength: 40 });
    function addIt() {
      var v = inp.value.trim(); if (!v) return;
      if (f.opts.indexOf(v) < 0) f.opts.push(v);
      if (f.sel.indexOf(v) < 0) f.sel.push(v);
      f.sel.sort(function (a, b) { return f.opts.indexOf(a) - f.opts.indexOf(b); });
      inp.value = ''; changed(); refreshEditors();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addIt(); } });
    wrap.appendChild(h('span', { cls: 'addrow' }, inp, h('button', { type: 'button', cls: 'btn sm', text: '追加', onclick: addIt })));
    return wrap;
  }
  function row(label, ctl) { return h('div', { cls: 'row' }, h('span', { cls: 'lbl', text: label }), ctl); }
  function inline() { return h('div', { cls: 'inline' }, Array.prototype.slice.call(arguments)); }
  function small(label, el) { return h('span', { cls: 'sm-in' }, label ? h('span', { text: label }) : null, el); }

  // 選択肢の「元からある数」を覚えておく（それより後は自分で足した物＝削除可）
  function markBase() {
    var keep = state;
    areas.forEach(function (a) {
      state = a;
      ['exam.interview', 'exam.aptitude', 'exam.other', 'exam.academic', 'holiday.pattern', 'holiday.long'].forEach(function (p) {
        var f = get(p); var b = blank(); var bf = p.split('.').reduce(function (o, k) { return o[k]; }, b);
        f.base = bf.opts.length;
      });
    });
    state = keep;
  }

  // ---------- 項目ごとの編集部品（左の欄とポップアップで共用） ----------
  var FIELDS = {
    head: { title: '送付日・企業名・担当者', ctl: function () { return [
      row('送付日', h('span', {}, (function () { var e = h('input', { type: 'date', cls: 'in' }); e.value = state.sendDate; e.addEventListener('input', function () { set('sendDate', e.value); }); return e; })())),
      row('企業名', txt('company', '株式会社◯◯')),
      row('企業の担当者', txt('contact', '人事部 山田 太郎（TEL 000-0000-0000）', { max: 100 })),
      row('ひとことキャッチ（任意・40字まで）', txt('catchcopy', '（例：未経験からでも、3年で一通りの工程を任される職場です）', { max: 40 }))
    ]; } },
    student: { title: '向いている生徒像（必須）', ctl: function () { return [
      row('こんな生徒さんに向いています', txt('student', '（例：人と話すのが好きで、コツコツ続けられる人。先輩に素直に質問できる人）', { area: 1, max: 200 })),
      h('p', { cls: 'muted small', text: '企業紹介シートに必ず載る欄です。先生が生徒に勧めるときの手がかりになります。' })
    ]; } },
    lt_zip: { title: 'ZIPで書き出す', ctl: function () { return zipCtl(); } },
    imp: { title: '求人票から自動入力（任意）', ctl: function () { return importCtl(); } },
    lt_info: { title: '送付状の差出人・連絡先', ctl: function () { return [
      row('郵便番号', txt('letter.zip', '000-0000', { max: 10 })),
      row('住所', txt('letter.addr', '〇〇県〇〇市〇〇1-2-3', { max: 100 })),
      row('担当者の氏名（部署も）', txt('letter.person', '人事部 山田 太郎', { max: 60 })),
      row('TEL', txt('letter.tel', '000-000-0000', { max: 30 })),
      row('Mail', txt('letter.mail', 'saiyo@example.co.jp', { max: 80 })),
      row('高卒で入社した社員が複数名在籍している', radio('letter.hs', ['はい', 'いいえ'])),
      row('会社見学を受け入れている', radio('letter.tour', ['はい', 'いいえ'])),
      h('p', { cls: 'muted small', text: 'この2つの答えで、文面の書き方が変わります。事実と違うことが載らないように、必ず選んでください。高卒の社員が「いいえ」で、昨年度の高校新卒の採用人数に0と入れてあるときは、初めて送る高校向けの文面に「高校新卒の採用は初めて」という一文が入ります。' })
    ]; } },
    lt_first: { title: '送付状（初めての高校向け）の文章', ctl: function () { return letterBodyCtl('first'); } },
    lt_known: { title: '送付状（関係のある高校向け）の文章', ctl: function () { return letterBodyCtl('known'); } },
    appeal: { title: '当社の魅力（1〜3個）', ctl: function () {
      var list = state.appeal.map(function (a, i) {
        var t = h('textarea', { cls: 'in grow', rows: 1, maxlength: 30, placeholder: '見出し（例：3年で一人前になれる育て方）' }); t.value = a.title || '';
        t.addEventListener('input', function () { a.title = t.value; autoGrow(t); changed(); }); setTimeout(function () { autoGrow(t); }, 0);
        var x = h('textarea', { cls: 'in', rows: 3, maxlength: 120, placeholder: '説明（80字ほどが目安）' }); x.value = a.text || '';
        var cnt = h('span', { cls: 'muted small', text: (a.text || '').length + '字' });
        x.addEventListener('input', function () { a.text = x.value; cnt.textContent = x.value.length + '字'; autoGrow(x); changed(); }); setTimeout(function () { autoGrow(x); }, 0);
        return h('div', { cls: 'job' }, t, x, h('div', { cls: 'exrow' }, cnt, h('span', { cls: 'flex1' }),
          h('button', { type: 'button', cls: 'btn sm ghost', text: '削除', onclick: function () { state.appeal.splice(i, 1); changed(); refreshEditors(); } })));
      });
      return [list, state.appeal.length < 3 ? h('button', { type: 'button', cls: 'btn sm', text: '＋ 魅力を追加', onclick: function () { state.appeal.push({ title: '', text: '' }); changed(); refreshEditors(); } }) : null];
    } },
    lastYear: { title: '昨年度の高校新卒の採用状況', ctl: function () { return [
      inline(small('採用', txt('lastYear.hired', '', { num: 1 })), '名', small('男子', txt('lastYear.male', '', { num: 1 })), '名', small('女子', txt('lastYear.female', '', { num: 1 })), '名'),
      inline(small('応募者', txt('lastYear.applicants', '', { num: 1 })), '名')
    ]; } },
    jobs: { title: '今年度の求人', ctl: function () {
      var list = state.jobs.map(function (j, i) {
        var p = 'jobs.' + i + '.';
        return h('div', { cls: 'job' },
          row((i + 1) + '. 職種', txt(p + 'title', '製造スタッフ')),
          inline(small('募集人数', txt(p + 'count', '', { num: 1 })), '名'),
          inline(small('男', txt(p + 'male', '', { num: 1 })), '名', small('女', txt(p + 'female', '', { num: 1 })), '名',
            h('label', { cls: 'ck' }, (function () { var c = h('input', { type: 'checkbox' }); c.checked = !!j.fumon; c.addEventListener('change', function () { set(p + 'fumon', c.checked); }); return c; })(), '男女不問')),
          state.jobs.length > 1 ? h('button', { type: 'button', cls: 'btn sm ghost', text: 'この職種を削除', onclick: function () { state.jobs.splice(i, 1); changed(); refreshEditors(); } }) : null);
      });
      return [list, state.jobs.length < 4 ? h('button', { type: 'button', cls: 'btn sm', text: '＋ 職種を追加', onclick: function () { state.jobs.push(blank().jobs[0]); changed(); refreshEditors(); } }) : null];
    } },
    exam: { title: '今年度の採用試験', ctl: function () { return [
      row('昨年度からの変更', radio('exam.changed', ['なし', 'あり'])),
      state.exam.changed === 'あり' ? row('変更の内容', txt('exam.changeNote', '（例：適性検査を追加）')) : null,
      row('面接', chipField('exam.interview', '＋ 追加（例：グループ面接）')),
      row('適性検査', chipField('exam.aptitude', '＋ 追加（例：玉手箱）')),
      row('その他・作文', chipField('exam.other', '＋ 追加（例：実技試験（溶接の基礎））')),
      row('学科試験', chipField('exam.academic', '＋ 追加（例：計算問題）'))
    ]; } },
    points: { title: '面接のポイント・求める人材', ctl: function () { return [
      row('面接のポイント', txt('points', '（例：挨拶と、受け答えがはっきりしているかを見ます）', { area: 1 })),
      row('求める人材', txt('ideal', '（例：コツコツ取り組める方）', { area: 1 }))
    ]; } },
    company: { title: '会社概要・事業内容', ctl: function () { return [
      row('会社概要', txt('overview', '（例：創業1970年、従業員120名）', { area: 1 })),
      row('事業内容', txt('business', '（例：自動車部品の製造）', { area: 1 })),
      h('p', { cls: 'muted small', text: '送付状の「〇〇を行っている会社です」にそのままつながるよう、「〇〇の製造」「〇〇店の運営」のように、行っていることを書いてください。' })
    ]; } },
    place: { title: '勤務地・転勤', ctl: function () { return [
      row('勤務地', txt('location', '（例：◯◯県◯◯市（本社工場））', { max: 120 })),
      row('転勤', radio('transfer.has', ['なし', 'あり'])),
      state.transfer.has === 'あり' ? row('転勤の内容', txt('transfer.note', '（例：県内の2工場間のみ）')) : null
    ]; } },
    holiday: { title: '休日', ctl: function () { return [
      inline(small('年間休日', txt('holiday.days', '', { num: 1 })), '日'),
      row('休みの曜日', chipField('holiday.pattern', '＋ 追加（例：会社カレンダー）')),
      row('その他', txt('holiday.other', '（例：第2土曜は出勤）')),
      row('長期休暇', chipField('holiday.long', '＋ 追加（例：創立記念日）'))
    ]; } },
    salary: { title: '給与', ctl: function () { return [
      inline(small('基本給', txt('salary.base', '', { num: 1 })), '円'),
      row('賞与', txt('salary.bonus', '（例：年2回（昨年度実績 計3.5か月分））')),
      row('その他', txt('salary.other', '（例：皆勤手当 5,000円）'))
    ]; } },
    work: { title: '勤務', ctl: function () { return [
      row('交替勤務', radio('work.shift', ['なし', 'あり'])),
      state.work.shift === 'あり' ? [row('交替の内容', txt('work.shiftNote', '（例：2交替・日勤／夜勤を週替わり）')), inline(small('', txt('work.on', '', { num: 1 })), '勤', small('', txt('work.off', '', { num: 1 })), '休')] : null,
      inline(small('残業', txt('work.otMonth', '', { num: 1 })), '時間／1か月', small('', txt('work.otDay', '', { num: 1 })), '時間／1日')
    ]; } },
    env: { title: '冷暖房・外国籍・寮', ctl: function () { return [
      row('冷暖房', radio('aircon', ['あり', 'なし'])),
      row('外国籍の方の応募', radio('foreign', ['可', '要相談'])),
      row('寮・社宅', radio('dorm.has', ['あり', 'なし'])),
      state.dorm.has === 'あり' ? inline(small('月', txt('dorm.rent', '', { num: 1 })), '円') : null
    ]; } },
    career: { title: '入社後のキャリア形成・その他', ctl: function () { return [
      row('キャリア形成', txt('career', '（例：入社3年で一通りの工程を担当）', { area: 1 })),
      row('その他', txt('others', '', { area: 1 }))
    ]; } }
  };
  var ORDER = ['head', 'appeal', 'lastYear', 'jobs', 'exam', 'points', 'company', 'place', 'holiday', 'salary', 'work', 'env', 'career'];

  function extraCtl(key) {
    var x = EX[key], d = state.extras[key] || { on: false, items: [] };
    state.extras[key] = d;
    var box = h('div', { cls: 'ex' });
    if (x.presets.length) {
      var pc = h('div', { cls: 'chips' });
      x.presets.forEach(function (p) {
        var on = d.items.indexOf(p) >= 0;
        pc.appendChild(h('button', { type: 'button', cls: 'chip' + (on ? ' on' : ''), text: p, onclick: function () {
          var k = d.items.indexOf(p); if (k >= 0) d.items.splice(k, 1); else d.items.push(p); changed(); refreshEditors();
        } }));
      });
      box.appendChild(pc);
    }
    d.items.forEach(function (it, i) {
      if (x.presets.indexOf(it) >= 0) return;
      var e = h('textarea', { cls: 'in grow', rows: 1, maxlength: 200 }); e.value = it; setTimeout(function () { autoGrow(e); }, 0);
      e.addEventListener('input', function () { d.items[i] = e.value; autoGrow(e); changed(); });
      box.appendChild(h('div', { cls: 'exrow' }, e,
        h('button', { type: 'button', cls: 'btn sm ghost', text: '↑', title: '上へ', onclick: function () { if (i > 0) { var t = d.items[i - 1]; d.items[i - 1] = d.items[i]; d.items[i] = t; changed(); refreshEditors(); } } }),
        h('button', { type: 'button', cls: 'btn sm ghost', text: '削除', onclick: function () { d.items.splice(i, 1); changed(); refreshEditors(); } })));
    });
    var inp = h('textarea', { cls: 'in addin grow', rows: 1, placeholder: '＋ ' + x.ph, maxlength: 200 }); inp.addEventListener('input', function () { autoGrow(inp); });
    function addIt() { var v = inp.value.trim(); if (!v) return; d.items.push(v); inp.value = ''; changed(); refreshEditors(); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addIt(); } });
    inp.addEventListener('paste', function (e) {
      if (x.key === 'senpai' || x.key === 'message') return;
      var t = (e.clipboardData || window.clipboardData).getData('text');
      var lines = String(t).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (lines.length < 2) return;
      e.preventDefault(); lines.forEach(function (l) { d.items.push(l.slice(0, 200)); }); inp.value = ''; changed(); refreshEditors();
      toast(lines.length + '行を、それぞれ別の項目として追加しました');
    });
    box.appendChild(h('span', { cls: 'addrow' }, inp, h('button', { type: 'button', cls: 'btn sm', text: '追加', onclick: addIt })));
    box.appendChild(h('p', { cls: 'muted small hint2', text: 'Enterで追加、Shift＋Enterで改行できます。追加したあとも、欄の中でEnterを押せば改行できます。' }));
    return box;
  }

  // ---------- 左の欄（ステップ表示：5つの手順に分ける） ----------
  var STEPS = [
    { title: '基本情報', sub: '求人票の読み取り・送付日・企業名・担当者', secs: ['imp', 'head'] },
    { title: '求人と試験', sub: '採用実績・募集・採用試験・面接', secs: ['lastYear', 'jobs', 'exam', 'points'] },
    { title: '会社と働き方', sub: '会社・勤務地・休日・給与・勤務時間', secs: ['company', 'place', 'holiday', 'salary', 'work', 'env', 'career'] },
    { title: 'アピール', sub: '向いている生徒像・当社の魅力・載せるカード', secs: ['student', 'appeal', 'cards'] },
    { title: '送付状', sub: '差出人・文章（2種類）・ZIP', secs: ['lt_info', 'lt_first', 'lt_known', 'lt_zip'] },
    { title: '仕上げ', sub: '確認・保存・PDF', secs: ['finish'] }
  ];
  var step = 0;
  // まだ入っていない必須の項目（ステップごと）
  function missing() {
    var s = state, m = [[], [], [], [], []];
    if (!s.sendDate) m[0].push(['head', '送付日']); if (!s.company) m[0].push(['head', '企業名']); if (!s.contact) m[0].push(['head', '企業の担当者']);
    if (s.lastYear.hired === '') m[1].push(['lastYear', '昨年度の採用人数']);
    s.jobs.forEach(function (j, i) { if (!j.title) m[1].push(['jobs', (i + 1) + '. 職種']); if (!j.count) m[1].push(['jobs', '募集人数']); });
    if (!s.exam.changed) m[1].push(['exam', '試験の変更']);
    if (!s.points) m[1].push(['points', '面接のポイント']); if (!s.ideal) m[1].push(['points', '求める人材']);
    if (!s.overview) m[2].push(['company', '会社概要']); if (!s.business) m[2].push(['company', '事業内容']);
    if (!s.location) m[2].push(['place', '勤務地']); if (!s.transfer.has) m[2].push(['place', '転勤']);
    if (!s.holiday.days) m[2].push(['holiday', '年間休日']); if (!s.salary.base) m[2].push(['salary', '基本給']);
    if (!s.work.shift) m[2].push(['work', '交替勤務']); if (s.work.otMonth === '') m[2].push(['work', '残業']);
    if (!s.aircon) m[2].push(['env', '冷暖房']); if (!s.foreign) m[2].push(['env', '外国籍の方の応募']); if (!s.dorm.has) m[2].push(['env', '寮・社宅']);
    if (!s.career) m[2].push(['career', 'キャリア形成']);
    if (!String(s.student || '').trim()) m[3].push(['student', '向いている生徒像']);
    var L = s.letter;
    if (!L.zip || !L.addr) m[4].push(['lt_info', '郵便番号・住所']);
    if (!L.person) m[4].push(['lt_info', '担当者の氏名']);
    if (!L.tel) m[4].push(['lt_info', 'TEL']); if (!L.mail) m[4].push(['lt_info', 'Mail']);
    if (!L.hs) m[4].push(['lt_info', '高卒入社の社員がいるか']); if (!letterTour()) m[4].push(['lt_info', '会社見学の受け入れ']);
    return m;
  }
  function stepOf(sec) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i].secs.indexOf(sec) >= 0) return i; return sec.slice(0, 2) === 'x_' ? 3 : 0; }
  function goStep(i, focusSec) {
    step = Math.max(0, Math.min(STEPS.length - 1, i)); renderEditor(); $('editor').scrollTop = 0;
    if (step === 4 && curDoc === 'sheet') setDoc('first'); else if (step < 4 && curDoc !== 'sheet') setDoc('sheet');
    if (focusSec) { var t = $('editor').querySelector('[data-sec="' + focusSec + '"]'); if (t) { t.scrollIntoView({ block: 'start' }); t.classList.add('flash'); var f = t.querySelector('input,textarea,button'); if (f) f.focus({ preventScroll: true }); } }
  }

  function cardsCtl() {
    var box = h('div', { cls: 'cardlist' });
    var onList = cardOrder().filter(function (k) { var d = state.extras[k]; return d && d.on; });
    box.appendChild(h('p', { cls: 'muted small', text: '載せるカードを選んでください。選んだ順に、シートの「当社の魅力」の下に並びます（3つまでが読みやすい目安です）。' }));
    var groups = [['company', '会社が伝えたいこと'], ['teacher', '先生が知りたいこと']];
    groups.forEach(function (g) {
      box.appendChild(h('div', { cls: 'sub-title', text: g[1] }));
      var grid = h('div', { cls: 'pick' });
      EXTRAS.filter(function (x) { return x.group === g[0]; }).forEach(function (x) {
        var d = state.extras[x.key] || { on: false, items: [] }; state.extras[x.key] = d;
        var n = onList.indexOf(x.key);
        grid.appendChild(h('button', { type: 'button', cls: 'pickb' + (d.on ? ' on' : ''), 'aria-pressed': d.on ? 'true' : 'false', onclick: function () {
          d.on = !d.on; if (d.on) { var o = cardOrder().filter(function (k) { return k !== x.key && state.extras[k] && state.extras[k].on; }); o.push(x.key); state.order = o.concat(cardOrder().filter(function (k) { return o.indexOf(k) < 0; })); }
          changed(); refreshEditors();
        } }, h('span', { cls: 'pk', text: d.on ? '✓' : '＋' }), x.title));
      });
      box.appendChild(grid);
    });
    if (onList.length) {
      box.appendChild(h('div', { cls: 'sub-title', text: '選んだカードの中身（↑↓で並べ替え）' }));
      onList.forEach(function (k, i) {
        var x = EX[k];
        box.appendChild(h('div', { cls: 'cardedit', 'data-sec': 'x_' + k },
          h('div', { cls: 'ce-head' }, h('b', { text: x.title }), h('span', { cls: 'flex1' }),
            h('button', { type: 'button', cls: 'icon', text: '↑', 'aria-label': x.title + 'を前へ', disabled: i === 0, onclick: function () { moveCard(k, -1); } }),
            h('button', { type: 'button', cls: 'icon', text: '↓', 'aria-label': x.title + 'を後ろへ', disabled: i === onList.length - 1, onclick: function () { moveCard(k, 1); } }),
            h('button', { type: 'button', cls: 'icon', text: '×', 'aria-label': x.title + 'を外す', onclick: function () { state.extras[k].on = false; changed(); refreshEditors(); toast(x.title + 'を外しました', function () { state.extras[k].on = true; changed(); refreshEditors(); }); } })),
          extraCtl(k)));
      });
    }
    return box;
  }

  function finishCtl() {
    var m = missing(), total = m.reduce(function (a, b) { return a + b.length; }, 0);
    var box = h('div', { cls: 'finish' });
    if (total) {
      box.appendChild(h('div', { cls: 'warnbox' }, h('b', { text: 'まだ入っていない項目が' + total + '件あります' }),
        h('ul', {}, m.map(function (list, si) { return list.map(function (it) { return h('li', {}, h('button', { type: 'button', cls: 'link', text: STEPS[si].title + '：' + it[1], onclick: function () { goStep(si, it[0]); } })); }); }))));
    } else box.appendChild(h('div', { cls: 'okbox', text: '必須の項目はすべて入っています。' }));
    box.appendChild(h('div', { cls: 'sub-title', text: '保存とURL' }));
    box.appendChild(h('p', { cls: 'muted small', text: '入力した内容は、自動で保存されます。あとで直すときは、このページを開いてログインしてください。' }));
    box.appendChild(h('div', { cls: 'bigbtns' },
      h('button', { type: 'button', cls: 'btn primary lg', onclick: function (e) { busy(e.currentTarget, save()); } }, '今すぐ保存する'),
      h('button', { type: 'button', cls: 'btn lg', onclick: function () { share(); } }, '閲覧用URLを見る'),
      h('button', { type: 'button', cls: 'btn primary lg', onclick: function () { pdf('all'); } }, '3枚まとめてPDFにする（印刷）'),
      h('button', { type: 'button', cls: 'btn lg', onclick: function () { pdf('one'); } }, '右に出ている1枚だけPDFにする'),
      h('button', { type: 'button', cls: 'btn lg', onclick: function () { makeZipAll(); } }, '高校ごとの送付状をZIPにまとめて作る')));
    box.appendChild(h('p', { cls: 'muted small', text: 'PDFにするときは、印刷の画面で「PDFに保存」を選んでください。用紙はA4・縦、余白は「なし」がおすすめです。3枚の中身は、①企業紹介シート ②送付状（初めての高校向け） ③送付状（関係のある高校向け）の順です。' }));
    var more = h('details', { cls: 'more' }, h('summary', { text: 'その他の操作' }), h('div', { cls: 'acc-body' },
      remote && remote.canEdit ? h('button', { type: 'button', cls: 'btn sm', text: '閲覧用URLを作り直す（今までの閲覧用URLは使えなくなります）', onclick: rotate }) : null,
      h('button', { type: 'button', cls: 'btn sm', text: 'ログアウト（共有のパソコンをお使いの場合は、使い終わったら押してください）', onclick: logout })));
    box.appendChild(more);
    return box;
  }

  function renderEditor() {
    var ed = $('editor'); ed.textContent = '';
    if (remote && !remote.canEdit) {
      ed.appendChild(h('div', { cls: 'note' }, '閲覧用のURLで開いています。内容の変更はできません。右上の「PDFにする（印刷）」で印刷できます。'));
      return;
    }
    var m = missing();
    // ステップ表示
    var nav = h('ol', { cls: 'steps', 'aria-label': '入力の手順' });
    STEPS.forEach(function (st, i) {
      var left = i < m.length ? m[i].length : 0;
      nav.appendChild(h('li', {}, h('button', { type: 'button', cls: 'stepb' + (i === step ? ' cur' : '') + (i < m.length && !left ? ' done' : ''), 'aria-current': i === step ? 'step' : null, onclick: function () { goStep(i); } },
        h('span', { cls: 'dot', text: i < m.length && !left ? '✓' : String(i + 1) }), h('span', { cls: 'st' }, st.title), left ? h('span', { cls: 'left', text: 'あと' + left + '件' }) : null)));
    });
    ed.appendChild(nav);
    var st = STEPS[step];
    var body = h('div', { cls: 'stepbody' }, h('h2', { cls: 'sh' }, st.title), h('p', { cls: 'muted small sh-sub', text: st.sub }));
    if (step < STEPS.length - 1) body.appendChild(h('p', { cls: 'tip', text: '文章の欄では、Enterで改行できます。シートでも同じ位置で改行されます。' }));
    st.secs.forEach(function (k) {
      if (k === 'cards') { body.appendChild(h('section', { cls: 'blk', 'data-sec': 'cards' }, h('h3', { text: '載せるカード' }), cardsCtl())); return; }
      if (k === 'finish') { body.appendChild(finishCtl()); return; }
      var f = FIELDS[k];
      body.appendChild(h('section', { cls: 'blk', 'data-sec': k }, h('h3', { text: f.title }), h('div', { cls: 'blk-body' }, f.ctl())));
    });
    ed.appendChild(body);
    // 下の固定ボタン（戻る・次へ）
    ed.appendChild(h('div', { cls: 'stepnav' },
      step > 0 ? h('button', { type: 'button', cls: 'btn', onclick: function () { goStep(step - 1); } }, '← 戻る') : h('span'),
      step < STEPS.length - 1 ? h('button', { type: 'button', cls: 'btn primary', onclick: function () { goStep(step + 1); } }, '次へ：' + STEPS[step + 1].title + ' →') : null));
  }

  // ---------- トースト通知・送信中ボタン ----------
  var toastTimer;
  function toast(msg, undo, isErr) {
    var t = $('toast'); t.textContent = ''; t.className = 'toast show' + (isErr ? ' err' : '');
    t.appendChild(h('span', { text: msg }));
    if (undo) t.appendChild(h('button', { type: 'button', cls: 'link', text: '元に戻す', onclick: function () { undo(); t.className = 'toast'; } }));
    clearTimeout(toastTimer); if (!isErr) toastTimer = setTimeout(function () { t.className = 'toast'; }, undo ? 6000 : 3000);
    if (isErr) t.appendChild(h('button', { type: 'button', cls: 'link', text: '閉じる', onclick: function () { t.className = 'toast'; } }));
  }
  function busy(btn, p) {
    if (!btn || !p || !p.then) return;
    var label = btn.textContent; btn.disabled = true; btn.classList.add('is-busy'); btn.textContent = '保存しています…';
    p.then(function () {}, function () {}).then(function () { btn.disabled = false; btn.classList.remove('is-busy'); btn.textContent = label; });
  }
  function renderEditorValuesOnly() {}
  function refreshEditors() {
    var y = $('editor').scrollTop; renderEditor(); $('editor').scrollTop = y;
    if ($('pop').open && popKey) fillPop(popKey);
  }

  // ---------- A4シート（確定デザイン：数字カード＋当社の魅力＋カード＋一覧表） ----------
  function val(v, unit) { v = num(v); return v ? v + (unit || '') : '—'; }
  function sel(f) { var s = joinSel(f); return s || '—'; }
  var RO = function () { return remote && !remote.canEdit; };
  function ed(key, el) { el.setAttribute('data-edit', key); if (!RO()) { el.tabIndex = 0; el.setAttribute('role', 'button'); } return el; }
  function dl(rows) { var d = h('dl', {}); rows.forEach(function (r) { if (!r) return; d.appendChild(ed(r[0], h('dt', { text: r[1] }))); d.appendChild(ed(r[0], h('dd', {}, r[2]))); }); return d; }
  function man(v) { v = String(v || '').replace(/[,，]/g, ''); if (!/^\d+$/.test(v)) return v ? { n: v, u: '' } : null; var n = Number(v); return n >= 10000 ? { n: String(Math.round(n / 1000) / 10).replace(/\.0$/, ''), u: '万円' } : { n: n.toLocaleString('ja-JP'), u: '円' }; }

  // デザイン番号（0〜24）。保存した順に、サーバーが番号を振る。保存前は社名から仮に決める
  // 1種類 = [並べ方L 0-6, 見出しH 0-4, 数字K 0-3, 表T 0-3, 枠C 0-3, 書体F 0-1, 線W 0-2, 見出し飾りA 0-3]。どの2種類も3要素以上ちがう。増やすときは tools/gen_designs.py（先頭25種類は変えない）
  var DESIGNS = [[0,0,0,0,0,0,0,0],[4,2,3,1,1,1,0,0],[6,1,1,2,2,0,0,0],[1,4,2,3,3,1,0,0],[3,3,1,0,1,0,0,0],[5,0,2,1,2,1,0,0],[2,3,0,3,3,0,0,0],[5,4,3,2,0,1,0,0],[4,1,2,0,3,0,0,0],[6,2,0,3,2,1,0,0],[2,0,3,2,1,0,0,0],[0,1,1,1,0,1,0,0],[1,4,3,0,2,0,0,0],[3,2,1,2,3,1,0,0],[1,3,2,1,0,0,0,0],[5,1,0,0,1,1,0,0],[3,2,3,3,0,0,0,0],[0,3,2,2,1,1,0,0],[5,4,1,1,3,0,0,0],[2,2,2,0,0,1,0,0],[6,0,3,0,3,1,0,0],[4,1,0,3,2,0,0,0],[6,0,1,2,1,1,0,0],[3,4,0,1,2,0,0,0],[4,3,2,3,0,1,0,0],[1,3,1,1,2,1,1,3],[6,4,0,0,3,0,2,2],[0,0,2,2,3,0,2,3],[5,3,2,0,3,1,2,1],[2,4,2,1,1,1,2,2],[4,0,0,2,2,1,2,1],[2,2,1,0,2,0,1,2],[0,3,3,3,2,0,2,2],[1,1,3,0,0,1,2,2],[1,0,1,3,0,0,2,1],[0,1,0,2,1,0,1,1],[3,4,0,3,0,1,1,3],[1,2,3,1,3,0,1,1],[5,4,0,3,1,0,2,0],[6,4,1,3,2,0,2,3],[3,1,3,2,1,0,2,3],[4,0,1,3,1,0,0,2],[5,1,2,1,0,1,1,1],[5,1,0,1,3,0,2,3],[2,0,2,0,2,0,2,0],[2,1,1,2,3,1,2,3],[6,2,2,2,1,0,1,0],[4,2,1,3,1,1,2,3],[3,4,3,3,2,1,0,1],[5,2,3,1,0,1,2,3],[4,1,3,3,3,1,0,3],[5,4,3,1,2,0,1,2],[0,1,2,2,2,1,2,2],[3,3,0,1,2,1,2,2],[5,4,0,2,3,1,1,2],[3,3,1,2,0,0,1,2],[2,4,3,1,0,0,2,0],[2,1,3,3,3,0,2,1],[5,2,2,1,1,0,2,1],[4,4,0,0,1,0,0,3],[2,4,3,3,1,0,1,3],[6,1,2,1,3,1,0,2],[5,0,2,0,0,0,1,2],[0,2,3,3,3,1,1,0],[4,2,2,3,2,1,1,2],[4,4,3,2,1,1,1,1],[6,0,2,0,1,1,1,3],[5,2,0,1,0,0,1,0],[2,0,1,0,3,0,0,1],[4,3,0,1,2,0,1,1],[1,3,0,0,3,1,0,3],[2,3,2,3,0,0,1,1],[5,2,1,2,0,0,0,1],[0,4,2,0,2,1,1,1],[5,2,3,2,3,0,2,2],[4,4,1,0,0,0,1,1],[1,0,0,3,1,1,1,1],[0,2,2,3,3,0,0,2],[0,0,3,2,2,1,0,3],[6,0,0,1,1,0,1,2],[0,2,2,2,0,1,1,3],[6,3,3,2,0,0,0,3],[2,4,2,2,2,0,0,3],[3,3,3,1,0,1,1,0],[0,2,0,0,2,1,2,3],[2,3,3,0,3,1,1,2],[2,2,0,2,0,1,2,2],[0,4,3,0,1,0,2,1],[4,3,2,0,1,0,2,2],[4,0,3,1,0,0,0,1],[3,2,1,1,1,1,1,1],[4,4,1,0,2,1,2,0],[2,3,1,1,0,1,2,1],[4,3,3,2,3,0,1,0],[6,1,0,0,2,1,1,2],[3,1,0,0,2,0,2,1],[6,3,0,0,0,1,2,0],[5,0,1,3,3,0,1,3],[2,0,3,1,2,1,1,1],[3,0,2,1,1,0,0,3]];
  var NDESIGN = DESIGNS.length;
  function designNo() {
    if (typeof state.design === 'number' && state.design >= 0) return state.design % NDESIGN;
    var t = String(state.company || ''), x = 0; for (var i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) >>> 0; return x % NDESIGN;
  }
  // 並べ方7種類：0 標準／1 左に数字とカード／2 ストーリー／3 表が先／4 数字が主役／5 右にカード／6 3段
  function assemble(c, B, L) {
    function put(el) { if (el) c.appendChild(el); }
    if (L === 5) { put(B.hero); put(B.kpi); c.appendChild(h('div', { cls: 'split' }, h('div', { cls: 'main' }, B.appeal || null, B.two), h('div', { cls: 'side' }, B.cards || null))); return; }
    if (L === 6) { put(B.hero); put(B.kpi); put(B.appeal); var cols = B.two.childNodes; c.appendChild(h('div', { cls: 'tri' }, cols[0], cols[1], h('div', { cls: 'side' }, B.cards || null))); return; }
    if (L === 1) { put(B.hero); c.appendChild(h('div', { cls: 'split' }, h('div', { cls: 'side' }, B.kpi, B.cards || null), h('div', { cls: 'main' }, B.appeal || null, B.two))); return; }
    if (L === 2) { put(B.hero); put(B.appeal); put(B.cards); put(B.kpi); put(B.two); return; }
    if (L === 3) { put(B.hero); put(B.kpi); put(B.two); put(B.appeal); put(B.cards); return; }
    if (L === 4) { c.appendChild(h('div', { cls: 'top' }, B.hero, B.kpi)); put(B.appeal); put(B.cards); put(B.two); return; }
    put(B.hero); put(B.kpi); put(B.appeal); put(B.cards); put(B.two);
  }
  function renderSheetDoc() {
    var s = state, el = $('sheet');
    var D = DESIGNS[designNo()], L = D[0];
    el.className = 'sheet L' + L + ' H' + D[1] + ' K' + D[2] + ' T' + D[3] + ' C' + D[4] + ' F' + D[5] + ' W' + D[6] + ' A' + D[7];
    el.textContent = '';
    var c = h('div', { cls: 'content' });
    el.appendChild(c);
    // 見出し
    var B = {};
    B.hero = (ed('head', h('div', { cls: 'hero' },
      h('div', {}, h('div', { cls: 't', text: '企業紹介シート' }), h('div', { cls: 'co', text: s.company || '（企業名）' }), s.areaName ? h('div', { cls: 'areaname', text: '募集エリア：' + s.areaName }) : null, s.catchcopy ? h('div', { cls: 'catch', text: s.catchcopy }) : null),
      h('div', { cls: 'meta' }, h('span', { text: '送付日　' + (fmtDate(s.sendDate) || '—') }), h('span', { text: '企業の担当者　' + (s.contact || '—') })))));
    // 数字カード
    var total = s.jobs.reduce(function (a, j) { return a + (Number(j.count) || 0); }, 0);
    var b = man(s.salary.base);
    var k = h('div', { cls: 'kpi' });
    [['jobs', '募集人数', total ? { n: String(total), u: '名' } : null], ['salary', '基本給', b], ['holiday', '年間休日', s.holiday.days ? { n: num(s.holiday.days), u: '日' } : null], ['work', '残業（月）', s.work.otMonth !== '' ? { n: num(s.work.otMonth), u: '時間' } : null]]
      .forEach(function (x) { k.appendChild(ed(x[0], h('div', {}, h('small', { text: x[1] }), h('big', {}, x[2] ? x[2].n : '—', x[2] ? h('span', { text: x[2].u }) : null)))); });
    B.kpi = k;
    // 向いている生徒像（必ず載せる）＋当社の魅力
    var stu = ed('student', h('div', { cls: 'appeal student' }, h('div', { cls: 'cap', text: '向いている生徒像' }), h('p', { text: String(s.student || '').trim() || '（未入力）' })));
    var ap = (s.appeal || []).filter(function (a) { return (a.title || '').trim() || (a.text || '').trim(); });
    var apEl = ap.length ? ed('appeal', h('div', { cls: 'appeal' }, h('div', { cls: 'cap', text: '当社の魅力' }),
        h('div', { cls: 'cols n' + ap.length }, ap.map(function (a) { return h('div', {}, a.title ? h('h4', { text: a.title }) : null, a.text ? h('p', { text: a.text }) : null); })))) : null;
    B.appeal = h('div', { cls: 'apw' }, stu, apEl);
    // 選んだカード（並び順どおり）
    var on = cardOrder().filter(function (key) { var d = s.extras[key]; return d && d.on && d.items.some(function (t) { return String(t).trim(); }); });
    if (on.length) {
      var g = h('div', { cls: 'cards' });
      var nRows = Math.ceil(on.length / 3), perRow = [], left = on.length;
      for (var r = 0; r < nRows; r++) { var k = Math.ceil(left / (nRows - r)); perRow.push(k); left -= k; }
      var spans = []; perRow.forEach(function (k) { for (var j = 0; j < k; j++) spans.push(6 / k); });
      on.forEach(function (key) {
        var x = EX[key], items = s.extras[key].items.filter(function (t) { return String(t).trim(); });
        var body;
        if (key === 'day') body = h('div', { cls: 'tl' }, items.map(function (t) { var m = /^(\d{1,2}[:：]\d{2})\s*(.*)$/.exec(t); return m ? h('div', {}, h('b', { text: m[1] }), h('span', { text: m[2] })) : h('div', {}, h('b', { text: '' }), h('span', { text: t })); }));
        else if (key === 'senpai' || key === 'message') body = h('div', { cls: 'para' }, items.map(function (t, i) { if (key !== 'senpai') return h('p', { text: t }); return h('p', {}, String(t).split(/(「[^」]*」)/).map(function (seg) { return /^「/.test(seg) ? h('b', { cls: 'qt', text: seg }) : seg; })); }));
        else if (key === 'career') body = h('div', { cls: 'st' }, items.map(function (t) { return h('div', { text: t }); }));
        else body = h('ul', {}, items.map(function (t) { return h('li', { text: t }); }));
        var cel = ed('x_' + key, h('div', { cls: 'card' }, h('h3', { text: x.title }), body)); cel.classList.add(L === 1 || L === 5 || L === 6 ? 'sp6' : 'sp' + spans[g.childNodes.length]); g.appendChild(cel);
      });
      B.cards = g;
    }
    // 一覧表（原本の必須項目）
    var ex = s.exam, w = s.work;
    var left = h('div', {}, h('h2', { text: '求人と採用試験' }), dl([
      ['lastYear', '昨年度の採用', val(s.lastYear.hired, '名') + '（男子 ' + val(s.lastYear.male, '名') + '・女子 ' + val(s.lastYear.female, '名') + '）／応募者 ' + val(s.lastYear.applicants, '名')]
    ].concat(s.jobs.map(function (j, i) {
      return ['jobs', (i + 1) + '. 職種', h('span', {}, h('b', { text: j.title || '—' }), h('br'), '募集 ' + val(j.count, '名') + '（' + (j.fumon ? '男女不問' : '男 ' + val(j.male, '名') + '・女 ' + val(j.female, '名')) + '）')];
    })).concat([
      ['exam', '昨年度からの変更', (ex.changed || '—') + (ex.changed === 'あり' && ex.changeNote ? '（' + ex.changeNote + '）' : '')],
      ['exam', '面接', sel(ex.interview)], ['exam', '適性検査', sel(ex.aptitude)], ['exam', 'その他・作文', sel(ex.other)], ['exam', '学科試験', sel(ex.academic)],
      ['points', '面接のポイント', s.points || '—'], ['points', '求める人材', s.ideal || '—']
    ])));
    var pat = joinSel(s.holiday.pattern), lg = joinSel(s.holiday.long);
    var right = h('div', {}, h('h2', { text: '会社と働き方' }), dl([
      ['company', '会社概要', s.overview || '—'], ['company', '事業内容', s.business || '—'],
      ['place', '勤務地', (s.location || '—') + '／転勤 ' + (s.transfer.has || '—') + (s.transfer.has === 'あり' && s.transfer.note ? '（' + s.transfer.note + '）' : '')],
      ['holiday', '休日', '年 ' + val(s.holiday.days, '日') + (pat ? '　' + pat : '') + (s.holiday.other ? '（' + s.holiday.other + '）' : '') + '／長期休暇：' + (lg || '—')],
      ['salary', '給与', '基本給 ' + val(s.salary.base, '円') + '／賞与 ' + (s.salary.bonus || '—') + (s.salary.other ? '／' + s.salary.other : '')],
      ['work', '勤務', '交替勤務 ' + (w.shift || '—') + (w.shift === 'あり' ? '（' + [w.shiftNote, (w.on || w.off) ? val(w.on, '勤') + val(w.off, '休') : ''].filter(Boolean).join('　') + '）' : '') + '／残業 ' + val(w.otMonth, '時間') + '／1か月・' + val(w.otDay, '時間') + '／1日'],
      ['env', '設備・住まい', '冷暖房 ' + (s.aircon || '—') + '／外国籍の方の応募 ' + ({OK:'可',NG:'要相談'}[s.foreign] || s.foreign || '—') + '／寮・社宅 ' + (s.dorm.has || '—') + (s.dorm.has === 'あり' && s.dorm.rent ? '（月 ' + num(s.dorm.rent) + '円）' : '')],
      ['career', 'キャリア形成', s.career || '—'], ['career', 'その他', s.others || '—']
    ]));
    B.two = h('div', { cls: 'two' }, left, right);
    assemble(c, B, L);
    el.appendChild(h('div', { cls: 'ft' }, h('span', { text: 'この表は、学校訪問の代わりにお送りしています。' }), h('span', { text: s.company || '' })));
    fit(el, MIN_PT, MAX_PT, 'sheet');
  }

  // ---------- 3枚の書類（①企業紹介シート ②送付状（初めて） ③送付状（関係あり）） ----------
  var DOCS = [
    { key: 'sheet', id: 'sheet', label: '① 企業紹介シート', name: '企業紹介シート' },
    { key: 'first', id: 'letterFirst', label: '② 送付状（初めての高校向け）', name: '送付状_初めての高校向け' },
    { key: 'known', id: 'letterKnown', label: '③ 送付状（関係のある高校向け）', name: '送付状_関係のある高校向け' }
  ];
  var curDoc = 'sheet';
  var overMsg = {};
  function docWrap(key) { return document.querySelector('.paper-wrap[data-doc="' + key + '"]'); }
  function setDoc(key) {
    curDoc = key;
    DOCS.forEach(function (d) { docWrap(d.key).classList.toggle('act', d.key === key); });
    renderDocTabs(); updateOverflow(); scalePaper();
  }
  function renderDocTabs() {
    var t = $('doctabs'); t.textContent = '';
    DOCS.forEach(function (d) {
      t.appendChild(h('button', { type: 'button', cls: 'segb' + (d.key === curDoc ? ' on' : ''), 'aria-pressed': d.key === curDoc ? 'true' : 'false', text: d.label, onclick: function () { setDoc(d.key); } }));
    });
  }
  function updateOverflow() { var o = $('overflow'), m = overMsg[curDoc]; o.hidden = !m; o.textContent = m || ''; }
  function renderSheet() {
    renderSheetDoc(); renderLetter('first', $('letterFirst')); renderLetter('known', $('letterKnown'));
    updateOverflow(); scalePaper();
  }

  // ---------- 送付状 ----------
  function letterTour() { var t = state.letter.tour; if (t) return t; var d = state.extras.kengaku; return d && d.on && d.items.length ? 'はい' : ''; }
  function reiwaDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return '令和　年　月　日';
    var d = new Date(s + 'T00:00:00');
    return '令和' + (d.getFullYear() - 2018) + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD[d.getDay()] + '）';
  }
  // ---------- 送付状の文章：言い回しの型（web/letters.js）から、企業ごとに組み立てる ----------
  var SLOTS = [['title', '件名'], ['open', 'あいさつ'], ['purpose', '来意（なぜ送るか）'], ['intro', '会社の紹介'], ['sheet', '企業紹介シートの案内'], ['tour', '見学・お問い合わせ'], ['close', '結び']];
  var TONES = [['', 'おまかせ'], ['F', 'ていねい'], ['W', 'やわらかい'], ['C', '簡潔']];
  function mix(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return n >>> 0; }
  function hashStr(t) { var x = 5381; for (var i = 0; i < t.length; i++) x = (Math.imul(x, 33) + t.charCodeAt(i)) | 0; return x >>> 0; }
  function toneOf(kind) { return state.letter.lt[kind].tone || ['F', 'W', 'C'][designNo() % 3]; }
  // 言い回しの候補から1つ選ぶ（企業のデザイン番号から決まる。「別の言い回し」を押すと1つずつずれる）
  function pickV(kind, slot, comp, group) {
    var T = window.KT_LT[kind], arr = group ? (T[comp][toneOf(kind)] || T[comp].F) : T[comp];
    var sh = state.letter.lt[kind].shift[slot] || 0;
    return arr[(mix(designNo() * 977 + hashStr(kind + comp)) + sh) % arr.length];
  }
  var SEASON = { 1: '厳寒', 2: '立春', 3: '早春', 4: '春暖', 5: '新緑', 6: '初夏', 7: '盛夏', 8: '残暑', 9: '初秋', 10: '秋冷', 11: '晩秋', 12: '師走' };
  var SG = { F: '貴校におかれましては、ますますご清栄のこととお慶び申し上げます。', W: '貴校におかれましては、お健やかにお過ごしのことと存じます。', C: '貴校のご清栄をお慶び申し上げます。' };
  function fillLt(t, tone) {
    var s = state, L = s.letter, m = /^\d{4}-(\d{2})-\d{2}$/.exec(s.sendDate || '');
    var sg = (m ? SEASON[Number(m[1])] + 'の候、' : '') + (SG[tone] || SG.F);
    var hired = Number(String(s.lastYear.hired || '').replace(/[,，]/g, '')) || 0;
    return t.replace(/\{sg\}/g, sg).replace(/\{co\}/g, s.company || '（企業名）').replace(/\{person\}/g, L.person || '（担当者名）')
      .replace(/\{biz\}/g, String(s.business || '').trim() || '（事業内容）').replace(/\{hired\}/g, hired + '⁠');
  }
  function autoSlot(kind, slot) {
    var s = state, L = s.letter, hired = Number(String(s.lastYear.hired || '').replace(/[,，]/g, '')) || 0, t = '';
    var firstCo = kind === 'first' && L.hs === 'いいえ' && String(s.lastYear.hired).trim() !== '' && hired === 0;   // 高卒の社員がいない・昨年度の高校新卒の採用が0と入力、のときだけ「初めて」と書く（初めて送る高校向けのみ）
    if (slot === 'title') t = pickV(kind, slot, 'title', false);
    else if (slot === 'open') t = pickV(kind, slot, 'open', true);
    else if (slot === 'purpose') t = pickV(kind, slot, 'purpose', true) + (firstCo ? pickV(kind, slot, 'firstCo', true) : '');
    else if (slot === 'intro') t = pickV(kind, slot, 'intro', true) + (kind === 'first' ? (L.hs === 'はい' ? pickV(kind, slot, 'hs', true) : '') : (hired ? pickV(kind, slot, 'hired', true) : ''));
    else if (slot === 'sheet') t = pickV(kind, slot, 'sheet', true);
    else if (slot === 'tour') t = letterTour() === 'はい' ? pickV(kind, slot, 'tour', true) : pickV(kind, slot, 'notour', true);
    else if (slot === 'close') t = pickV(kind, slot, 'close', true);
    return fillLt(t, toneOf(kind));
  }
  function slotText(kind, slot) { var e = state.letter.lt[kind].text[slot]; return typeof e === 'string' ? e : autoSlot(kind, slot); }

  // ---------- 求人票から自動入力（AI：Claude。読み取った結果は、確かめてから入れる） ----------
  var IMP_ERR = {
    ai_not_ready: '求人票の読み取りは、まだ使えるように設定されていません。高卒採用バンクの担当者へご連絡ください',
    ai_busy: '読み取りが混み合っているか、回数の上限に達しました。しばらく待ってから、もう一度お試しください',
    ai_failed: '求人票を読み取れませんでした。ファイルを変えるか、しばらくしてからもう一度お試しください',
    ai_refused: 'この求人票は読み取れませんでした。手入力してください',
    bad_file: 'このファイルは読み取れません。PDF（1つ）か、写真（JPEG・PNG、5枚まで）を選んでください',
    too_large: 'ファイルが大きすぎます。8MB以下のPDF、または写真（JPEG・PNG）を選んでください',
    not_found: 'ログインの期限が切れました。もう一度ログインしてください', forbidden: '閲覧用の画面からは、使えません',
    no_api: '保存先がまだ設定されていません'
  };
  function fileB64(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var m = /^data:([^;]*);base64,(.*)$/.exec(String(r.result)); m ? res(m[2]) : rej(new Error('bad_file')); };
      r.onerror = function () { rej(new Error('bad_file')); }; r.readAsDataURL(file);
    });
  }
  // 写真は、長いほうを2000px以内にして、JPEGにする（送る量を小さくする）
  function shrinkPhoto(file) {
    if (!window.createImageBitmap) return Promise.reject(new Error('bad_file'));
    return createImageBitmap(file).then(function (bm) {
      var k = Math.min(1, 2000 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height);
      var m = /^data:image\/jpeg;base64,(.*)$/.exec(c.toDataURL('image/jpeg', 0.85));
      if (!m) throw new Error('bad_file');
      return { mime: 'image/jpeg', data: m[1] };
    }, function () { throw new Error('bad_file'); });
  }
  function readFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return Promise.reject(new Error('bad_file'));
    var pdfs = files.filter(function (f) { return f.type === 'application/pdf' || /\.pdf$/i.test(f.name); });
    if (pdfs.length) {
      if (files.length > 1) return Promise.reject(new Error('bad_file'));
      if (files[0].size > 8 * 1024 * 1024) return Promise.reject(new Error('too_large'));
      return fileB64(files[0]).then(function (d) { return [{ mime: 'application/pdf', data: d }]; });
    }
    if (files.length > 5) return Promise.reject(new Error('bad_file'));
    return Promise.all(files.map(function (f) { return /^image\//.test(f.type) ? shrinkPhoto(f) : Promise.reject(new Error('bad_file')); }));
  }
  function putPath(path, v) { var ks = path.split('.'), o = state; for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; }
  function chipAdd(f, names, replace) {
    if (replace) f.sel = [];
    names.forEach(function (v) { if (f.opts.indexOf(v) < 0) f.opts.push(v); if (f.sel.indexOf(v) < 0) f.sel.push(v); });
    f.sel.sort(function (a, b) { return f.opts.indexOf(a) - f.opts.indexOf(b); });
  }
  // 読み取った結果を、「入れる項目の一覧」にする（いま開いているエリアの、空の欄だけが、はじめからチェックされる）
  function impItems(f) {
    var it = [];
    function str(label, val, path, unit) { if (!val) return; var cur = String(get(path) || '').trim(); it.push({ label: label, text: (unit && /^\d+$/.test(val) ? Number(val).toLocaleString('ja-JP') : val) + (unit || ''), has: !!cur, apply: function () { putPath(path, val); } }); }
    function chip(label, names, path) { if (!names || !names.length) return; var fld = get(path); it.push({ label: label, text: names.join('・'), has: fld.sel.length > 0, apply: function () { chipAdd(fld, names, true); } }); }
    if (f.jobs && f.jobs.length) it.push({ label: '募集職種・人数', text: f.jobs.map(function (j) { return (j.title || '（職種名なし）') + (j.count ? ' ' + j.count + '名' : '') + (j.fumon ? '（男女不問）' : (j.male || j.female) ? '（男 ' + (j.male || '0') + '名・女 ' + (j.female || '0') + '名）' : ''); }).join('／'),
      has: state.jobs.some(function (j) { return j.title || j.count; }),
      apply: function () { state.jobs = f.jobs.map(function (j) { return { title: j.title, count: j.count, male: j.fumon ? '' : (j.male || ''), female: j.fumon ? '' : (j.female || ''), fumon: !!j.fumon }; }); } });
    str('企業の担当者', f.contact, 'contact');
    str('会社概要', f.overview, 'overview'); str('事業内容', f.business, 'business'); str('勤務地', f.location, 'location');
    str('転勤', f.transfer_has, 'transfer.has'); str('転勤の内容', f.transfer_note, 'transfer.note');
    str('年間休日', f.holiday_days, 'holiday.days', '日'); chip('休みの曜日', f.holiday_pattern, 'holiday.pattern'); str('休日のその他', f.holiday_other, 'holiday.other'); chip('長期休暇', f.holiday_long, 'holiday.long');
    str('基本給', f.salary_base, 'salary.base', '円'); str('賞与', f.salary_bonus, 'salary.bonus'); str('給与のその他', f.salary_other, 'salary.other');
    str('交替勤務', f.shift_has, 'work.shift'); str('交替勤務の内容', f.shift_note, 'work.shiftNote'); str('残業（月）', f.ot_month, 'work.otMonth', '時間'); str('残業（1日）', f.ot_day, 'work.otDay', '時間');
    str('冷暖房', f.aircon, 'aircon'); str('外国籍の方の応募', f.foreign, 'foreign'); str('寮・社宅', f.dorm_has, 'dorm.has'); str('寮・社宅の月額', f.dorm_rent, 'dorm.rent', '円');
    chip('面接', f.exam_interview, 'exam.interview'); chip('適性検査', f.exam_aptitude, 'exam.aptitude'); chip('その他・作文', f.exam_other, 'exam.other'); chip('学科試験', f.exam_academic, 'exam.academic');
    str('その他の条件', f.others, 'others');
    var L = state.letter, sender = [['郵便番号', f.zip, 'zip'], ['住所', f.addr, 'addr'], ['担当者', f.person, 'person'], ['TEL', f.tel, 'tel'], ['Mail', f.mail, 'mail']].filter(function (x) { return x[1]; });
    if (sender.length) it.push({ label: '差出人（送付状）', text: sender.map(function (x) { return x[0] + '：' + x[1]; }).join('　'), has: sender.some(function (x) { return String(L[x[2]] || '').trim(); }),
      apply: function () { sender.forEach(function (x) { L[x[2]] = x[1]; }); } });
    return it;
  }
  function showImport(f) {
    var dlg = $('impDlg'), body = $('impBody'), items = impItems(f); body.textContent = '';
    body.appendChild(h('h3', { text: '求人票から読み取りました' }));
    if (!items.length) {
      body.appendChild(h('p', { cls: 'small', text: 'この求人票からは、入れられる項目が見つかりませんでした。手入力してください。' }));
      body.appendChild(h('div', { cls: 'pop-foot' }, h('button', { type: 'button', cls: 'btn primary', text: '閉じる', onclick: function () { dlg.close(); } })));
    } else {
      body.appendChild(h('p', { cls: 'small', text: '読み取りには、間違いが含まれることがあります。内容を確かめてから、入れる項目にチェックを付けてください。「いまの入力あり」の項目は、チェックを付けると上書きされます。' }));
      var list = h('div', { cls: 'imp-list' }), boxes = [];
      items.forEach(function (x) {
        var cb = h('input', { type: 'checkbox' }); cb.checked = !x.has; boxes.push(cb);
        list.appendChild(h('label', { cls: 'imp-row' + (x.has ? ' has' : '') }, cb, h('span', { cls: 'imp-l', text: x.label }), h('span', { cls: 'imp-v', text: x.text }), x.has ? h('span', { cls: 'imp-tag', text: 'いまの入力あり' }) : null));
      });
      body.appendChild(list);
      body.appendChild(h('p', { cls: 'muted small', text: 'いま開いているエリア（' + areaLabel(cur) + '）に入ります。向いている生徒像・当社の魅力・載せるカードなどは、手入力です。' }));
      body.appendChild(h('div', { cls: 'pop-foot' },
        h('button', { type: 'button', cls: 'btn', text: 'やめる', onclick: function () { dlg.close(); } }),
        h('button', { type: 'button', cls: 'btn primary', text: 'チェックした項目を入れる', onclick: function () {
          var n = 0; items.forEach(function (x, i) { if (boxes[i].checked) { x.apply(); n++; } });
          dlg.close(); if (n) { changed(); refreshEditors(); toast(n + '件の項目を入れました。内容を確かめてください'); } else toast('入れる項目がありませんでした');
        } })));
    }
    if (!dlg.open) dlg.showModal();
  }
  var impBusy = false;
  function importCtl() {
    var box = h('div', { cls: 'importbox' });
    box.appendChild(h('p', { cls: 'small', text: '求人票（PDFか写真）がある企業は、読み取って、入力欄に入れられます。ない企業は、この欄を使わず、すべて手入力してください。' }));
    box.appendChild(h('ul', { cls: 'muted small imp-notes' },
      h('li', { text: '求人票は、読み取りのために、AnthropicのAI（Claude）に送られます。応募者の氏名など、個人情報の入った書類は入れないでください。' }),
      h('li', { text: '読み取りには、間違いが含まれることがあります。入れる前に、内容を確かめる画面が出ます。' }),
      h('li', { text: '入るのは、募集職種・勤務地・休日・給与・勤務時間・採用試験・送付状の差出人などです。昨年度の採用状況・向いている生徒像・当社の魅力・「載せるカード」の欄は、手入力です。' })));
    var inp = h('input', { type: 'file', accept: 'application/pdf,image/*', multiple: 'multiple', cls: 'in', 'aria-label': '求人票のファイル' });
    var msg = h('p', { cls: 'small imp-msg', 'aria-live': 'polite' });
    var go = h('button', { type: 'button', cls: 'btn primary', text: '求人票を読み取る' });
    go.addEventListener('click', function () {
      if (impBusy) return; msg.textContent = '';
      if (!remote || !remote.canEdit) { msg.textContent = 'ログインしてから使えます。'; return; }
      if (!inp.files || !inp.files.length) { msg.textContent = '求人票のファイル（PDFか写真）を選んでください。'; return; }
      impBusy = true; go.disabled = true; msg.textContent = '読み取っています…（30秒〜1分ほどかかります。画面はそのままでお待ちください）';
      readFiles(inp.files).then(function (files) { return api({ action: 'extract', id: remote.id, key: remote.key, files: files }); })
        .then(function (j) { msg.textContent = ''; inp.value = ''; showImport(j.fields || {}); },
          function (e) { msg.textContent = IMP_ERR[e.message] || IMP_ERR.ai_failed; })
        .then(function () { impBusy = false; go.disabled = false; });
    });
    box.appendChild(h('div', { cls: 'imp-ctl' }, inp, go)); box.appendChild(msg);
    return box;
  }

  // ---------- 送付状と企業紹介シートを、ZIPにまとめる（高校名は、どの書類にも書かない） ----------
  function zipCtl() {
    var box = h('div', { cls: 'schools' });
    box.appendChild(h('p', { cls: 'muted small', text: '高校名は、送付状にも企業紹介シートにも書きません。宛先は「進路指導ご担当者様」だけです。' }));
    box.appendChild(h('button', { type: 'button', cls: 'btn primary lg', onclick: function () { makeZipAll(); } }, '送付状と企業紹介シートを、ZIPにまとめて作る'));
    box.appendChild(h('p', { cls: 'muted small', text: 'ZIPの中身：エリアごとに、送付状（初めての高校向け）、送付状（関係のある高校向け）、企業紹介シートのPDFが1つずつ入ります。エリアが1つなら3つです。ZIPは、お使いのパソコンの中だけで作られます（サーバーには送りません）。Google Chrome か Microsoft Edge で作ってください。' }));
    return box;
  }
  function safeName(t) { return String(t).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, '').slice(0, 60); }
  function ymd() { var d = new Date(); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  var zipBusy = false, zipCancel = false;
  function makeZipAll() {
    if (zipBusy) return;
    var keep = cur, left = 0;
    areas.forEach(function (x, i) { useArea(i); var m = missing(); left += m[4].length + m[3].length; });
    useArea(keep);
    if (left && !confirm('まだ入っていない項目が' + left + '件あります（送付状の差出人など）。このまま作りますか。')) return;
    if (!window.KT_ZIP) { toast('ZIPの部品が読み込めていません。ページを開き直してください', null, true); return; }
    var Z = window.KT_ZIP, total = areas.length * 3, nth = 0;
    var dlg = $('zipDlg'), body = $('zipBody'); body.textContent = '';
    var bar = h('div', { cls: 'bar' }, h('i')), msg = h('p', { cls: 'small', text: '準備しています…' }), foot = h('div', { cls: 'pop-foot' });
    var cancel = h('button', { type: 'button', cls: 'btn', text: '中止する', onclick: function () { zipCancel = true; } }); foot.appendChild(cancel);
    body.appendChild(h('h3', { text: 'ZIPを作っています' })); body.appendChild(bar); body.appendChild(msg); body.appendChild(foot);
    dlg.oncancel = function (e) { e.preventDefault(); };
    if (!dlg.open) dlg.showModal();
    zipBusy = true; zipCancel = false; Z.resetCss();
    var batch = $('letterBatch'), files = [], names = {}, many = areas.length > 1;
    function tick(text) { bar.firstChild.style.width = Math.round(100 * nth / (total + 1)) + '%'; msg.textContent = text; nth++; return new Promise(function (r) { setTimeout(r, 20); }); }
    function fname(base) { var n = base, k = 2; while (names[n]) n = base + '_' + (k++); names[n] = 1; return n + '.pdf'; }
    function restore() { useArea(keep); renderSheet(); }
    function fail(e) {
      zipBusy = false; body.textContent = ''; body.appendChild(h('h3', { text: 'ZIPを作れませんでした' }));
      body.appendChild(h('p', { cls: 'small', text: e && e.message === 'cancel' ? '中止しました。' : (e && e.userMsg) ? e.message : 'お使いのブラウザでは、画面から画像を作れませんでした。Google Chrome か Microsoft Edge でお試しください。（' + (e && e.message ? e.message : '') + '）' }));
      body.appendChild(h('div', { cls: 'pop-foot' }, h('button', { type: 'button', cls: 'btn primary', text: '閉じる', onclick: function () { dlg.close(); } })));
    }
    function userErr(t) { var e = new Error(t); e.userMsg = true; return e; }
    var co = safeName(areas[0].company || '企業'), chain = Promise.resolve();
    areas.forEach(function (ar, i) {
      var lab = many ? '（' + areaLabel(i) + '）' : '', pre = co + (many ? '_' + (safeName(ar.areaName) || 'エリア' + (i + 1)) : '');
      chain = chain.then(function () {
        if (zipCancel) throw new Error('cancel');
        useArea(i); renderSheetDoc();
        if (overMsg.sheet) throw userErr((many ? '「' + areaLabel(i) + '」の' : '') + overMsg.sheet);
        return tick('企業紹介シート' + lab + 'を作っています…').then(function () { return Z.rasterize($('sheet'), 2); });
      }).then(function (r) {
        files.push({ name: fname(pre + '_企業紹介シート'), data: Z.makePdf(r.bytes, r.w, r.h) });
      });
      [['first', '初めて', '初めての高校向け'], ['known', '既存', '関係のある高校向け']].forEach(function (k) {
        chain = chain.then(function () {
          if (zipCancel) throw new Error('cancel');
          return tick('送付状' + lab + '（' + k[2] + '）を作っています…');
        }).then(function () {
          useArea(i); renderLetter(k[0], batch);
          if (overMsg.batch) throw userErr((many ? '「' + areaLabel(i) + '」の' : '') + '送付状の文章が長く、A4に収まりません。文章を短くしてください');
          return Z.rasterize(batch, 2);
        }).then(function (r) {
          files.push({ name: fname(pre + '_送付状_' + k[1]), data: Z.makePdf(r.bytes, r.w, r.h) });
        });
      });
    });
    chain.then(function () {
      restore();
      var blob = Z.makeZip(files), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = co + '_送付状と企業紹介シート_' + ymd() + '.zip';
      document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      zipBusy = false; window.__lastZip = blob;
      body.textContent = ''; body.appendChild(h('h3', { text: 'ZIPを作りました' }));
      body.appendChild(h('p', { cls: 'small', text: (many ? areas.length + 'エリアぶんの' : '') + '送付状2種類と企業紹介シートを、ZIPにまとめました。ダウンロードのフォルダをご確認ください。' }));
      body.appendChild(h('p', { cls: 'muted small', text: a.download }));
      body.appendChild(h('div', { cls: 'pop-foot' }, h('button', { type: 'button', cls: 'btn primary', text: '閉じる', onclick: function () { dlg.close(); } })));
    }).catch(function (e) { restore(); fail(e); });
  }

  // 文章の編集：段落ごとのカード。「別の言い回し」で型から選び直せて、自由に書き直すこともできる
  function letterBodyCtl(kind) {
    var lt = state.letter.lt[kind], box = h('div', { cls: 'ltedit' });
    box.appendChild(h('p', { cls: 'muted small', text: (kind === 'known' ? 'これまでに求人票を出した・採用実績のある高校など、関わりのある高校に送る文面です。' : '初めて求人を出す高校に送る文面です。') + '「拝啓」と「敬具」は自動で付きます。' }));
    var tones = h('div', { cls: 'seg' });
    TONES.forEach(function (t) { tones.appendChild(h('button', { type: 'button', cls: 'segb' + (lt.tone === t[0] ? ' on' : ''), text: t[1], onclick: function () { lt.tone = t[0]; changed(); refreshEditors(); } })); });
    box.appendChild(row('文体', tones));
    box.appendChild(h('div', { cls: 'ltbtns' },
      h('button', { type: 'button', cls: 'btn sm', text: '↻ 全体を別の言い回しにする', onclick: function () { SLOTS.forEach(function (x) { if (typeof lt.text[x[0]] !== 'string') lt.shift[x[0]] = (lt.shift[x[0]] || 0) + 1; }); changed(); refreshEditors(); } }),
      h('button', { type: 'button', cls: 'btn sm ghost', text: '手直しをすべて消す', onclick: function () { lt.text = {}; changed(); refreshEditors(); toast('自動の文章に戻しました'); } })));
    SLOTS.forEach(function (x) {
      var slot = x[0], edited = typeof lt.text[slot] === 'string';
      var ta = h('textarea', { cls: 'in grow', rows: slot === 'title' ? 1 : 3, maxlength: 600 }); ta.value = slotText(kind, slot); setTimeout(function () { autoGrow(ta); }, 0);
      ta.addEventListener('input', function () { lt.text[slot] = ta.value; autoGrow(ta); changed(); card.classList.add('edited'); });
      var card = h('div', { cls: 'ltcard' + (edited ? ' edited' : ''), 'data-sec': 'lt_' + kind + '_' + slot },
        h('div', { cls: 'ce-head' }, h('b', { text: x[1] }), h('span', { cls: 'ltmark', text: edited ? '手直し済み' : '' }), h('span', { cls: 'flex1' }),
          h('button', { type: 'button', cls: 'btn sm', text: '↻ 別の言い回し', title: '同じ内容で、別の書き方にします', onclick: function () { lt.text[slot] = null; delete lt.text[slot]; lt.shift[slot] = (lt.shift[slot] || 0) + 1; changed(); refreshEditors(); } }),
          edited ? h('button', { type: 'button', cls: 'btn sm ghost', text: '元に戻す', onclick: function () { delete lt.text[slot]; changed(); refreshEditors(); } }) : null),
        ta);
      box.appendChild(card);
    });
    return box;
  }
  function renderLetter(kind, el) {
    var s = state, L = s.letter, D = DESIGNS[designNo()];
    var LL = (D[0] + D[2]) % 4;
    el.className = 'sheet letter LL' + LL + ' H' + D[1] + ' T' + D[3] + ' C' + D[4] + ' F' + D[5] + ' W' + D[6] + ' A' + D[7]; 
    el.textContent = '';
    var c = h('div', { cls: 'content' }); el.appendChild(c);
    // ルール：差出人の郵便番号・住所・担当者・TEL・Mail は、それぞれ必ず1行に収める（途中で折り返さない）
    var lines = [L.zip ? '〒' + L.zip : '', L.addr, L.person, L.tel ? 'TEL：' + L.tel : '', L.mail ? 'Mail：' + L.mail : ''].filter(Boolean);
    function from() { return lines.map(function (t) { return h('span', { cls: 'nb', text: t }); }); }
    var hero = ed('lt_info', h('div', { cls: 'hero' }, h('div', {}, h('div', { cls: 't', text: '送付状' }), h('div', { cls: 'co', text: s.company || '（企業名）' }), s.areaName ? h('div', { cls: 'areaname', text: s.areaName }) : null), h('div', { cls: 'meta' }, from())));
    var fromBox = ed('lt_info', h('div', { cls: 'lt-from' }, h('b', { text: s.company || '（企業名）' }), s.areaName ? h('span', { cls: 'nb', text: s.areaName }) : null, from()));
    var to = h('div', { cls: 'lt-to' }, h('div', { text: '進路指導ご担当者様' }));
    var date = ed('head', h('div', { cls: 'lt-date', text: reiwaDate(s.sendDate) }));
    var title = ed('lt_' + kind, h('div', { cls: 'lt-title' }, h('span', { text: slotText(kind, 'title') })));
    var paras = SLOTS.slice(1).map(function (x) { return slotText(kind, x[0]).replace(/^\s+|\s+$/g, ''); }).filter(Boolean);
    var body = ed('lt_' + kind, h('div', { cls: 'lt-body' }, paras.map(function (t, i) { return h('p', { text: (i === 0 ? '拝啓　' : '') + t }); })));
    var end = h('div', { cls: 'lt-end', text: '敬具' });
    if (LL === 0) { c.appendChild(hero); c.appendChild(h('div', { cls: 'lt-row' }, to, date)); c.appendChild(title); c.appendChild(body); c.appendChild(end); }
    else if (LL === 1) { c.appendChild(date); c.appendChild(to); c.appendChild(fromBox); c.appendChild(title); c.appendChild(body); c.appendChild(end); }
    else if (LL === 2) { c.appendChild(date); c.appendChild(to); c.appendChild(title); c.appendChild(body); c.appendChild(end); c.appendChild(hero); hero.classList.add('lt-foot'); }
    else { c.appendChild(h('div', { cls: 'lt-row lt-row3' }, to, fromBox)); c.appendChild(date); c.appendChild(title); c.appendChild(body); c.appendChild(end); }
    fit(el, 9, 13.5, el.id === 'letterBatch' ? 'batch' : kind);
  }

  // 右のプレビューを、枠の幅に合わせて縮めて全体を見せる
  var zoomFit = true;
  function scalePaper() {
    var stage = $('stage'), bar = stage.querySelector('.stagebar');
    var availW = stage.clientWidth - 32, availH = stage.clientHeight - (bar ? bar.offsetHeight : 0) - 40;
    DOCS.forEach(function (d) {
      var el = $(d.id), wrap = el.parentNode;
      var sc = zoomFit ? Math.min(1, availW / el.offsetWidth, Math.max(0.45, availH / el.offsetHeight)) : 1;
      el.style.transform = 'scale(' + sc + ')'; el.style.transformOrigin = 'top left';
      wrap.style.width = (el.offsetWidth * sc) + 'px'; wrap.style.height = (el.offsetHeight * sc) + 'px';
    });
    var z = $('zoomBtn'); if (z) z.textContent = zoomFit ? '実際の大きさで見る' : '全体を見る';
  }
  // 文字の大きさを自動で決めて、A4をちょうど埋める（下限を下回るときは削る候補を出す）
  var MIN_PT = 7.6, MAX_PT = 12;
  function fit(el, minPt, maxPt, key) {
    var c = el.querySelector('.content'), f = el.querySelector('.ft');
    var cs = getComputedStyle(el), mm = el.offsetWidth / 210;
    var avail = 297 * mm - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (f ? f.offsetHeight : 0) - 2 * mm;
    var lo = minPt, hi = maxPt;
    el.style.fontSize = lo + 'pt';
    if (c.scrollHeight > avail) {
      el.classList.add('is-over');
      overMsg[key] = key === 'sheet' ? '企業紹介シート：文字を最小にしてもA4片面からはみ出しています。「当社の魅力」やカードの文章を短くするか、カードを減らしてください。'
        : (key === 'first' ? '送付状（初めての高校向け）' : '送付状（関係のある高校向け）') + '：文字を最小にしてもA4片面からはみ出しています。文章を短くしてください。';
      return;
    }
    for (var i = 0; i < 16; i++) { var m = (lo + hi) / 2; el.style.fontSize = m + 'pt'; if (c.scrollHeight <= avail) lo = m; else hi = m; }
    el.style.fontSize = lo + 'pt';
    // ルール：会社名・宛先・郵便番号・住所・担当者・TEL・Mail は必ず1行。横にはみ出す項目だけ、その項目の文字を小さくして収める
    el.querySelectorAll('.nb, .hero .co').forEach(function (n) {
      n.style.fontSize = '';
      var box = n.classList.contains('nb') ? n.parentElement : n, sc = 1;
      var w = function () { return n.classList.contains('nb') ? n.getBoundingClientRect().width : n.scrollWidth; };
      while (w() > box.clientWidth + 0.5 && sc > 0.45) { sc -= 0.03; n.style.fontSize = sc + 'em'; }
    });
    // 項目を小さくした分で縦がはみ出していないか、もう一度確かめる
    if (c.scrollHeight > avail) { for (var j = 0; j < 12 && c.scrollHeight > avail && lo > minPt; j++) { lo = Math.max(minPt, lo - 0.2); el.style.fontSize = lo + 'pt'; } }
    overMsg[key] = ''; el.classList.remove('is-over');
  }

  // ---------- シートを押して、その場で直す ----------
  var popKey = null;
  function fillPop(key) {
    var b = $('popBody'); b.textContent = '';
    if (key.slice(0, 2) === 'x_') {
      var x = EX[key.slice(2)];
      b.appendChild(h('h3', { text: x.title }));
      b.appendChild(extraCtl(x.key));
      b.appendChild(h('button', { type: 'button', cls: 'btn sm ghost', text: 'この項目をシートから外す', onclick: function () { state.extras[x.key].on = false; changed(); refreshEditors(); $('pop').close(); } }));
    } else {
      b.appendChild(h('h3', { text: FIELDS[key].title }));
      add(b, FIELDS[key].ctl());
    }
  }
  function openPop(key) {
    if (remote && !remote.canEdit) return;
    popKey = key; fillPop(key); $('pop').showModal();
  }
  $('pop').addEventListener('close', function () { popKey = null; refreshEditors(); });
  $('stage').addEventListener('click', function (e) { var t = e.target.closest('.sheet [data-edit]'); if (t) openPop(t.getAttribute('data-edit')); });
  $('stage').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.closest('.sheet')) { var t = e.target.closest('[data-edit]'); if (t) { e.preventDefault(); openPop(t.getAttribute('data-edit')); } } });

  // ---------- 保存・共有（Apps Script） ----------
  function status(t) { $('status').textContent = t || ''; }
  function savedAt() { var d = new Date(); return '保存済み ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function api(body) {
    if (!window.KT_API) return Promise.reject(new Error('no_api'));
    return fetch(window.KT_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || 'error'); return j; });
  }
  var ERR = { no_api: '保存先がまだ設定されていません（下書きはこのブラウザに残っています）', busy: '混み合っています。少し待ってからもう一度お試しください', too_large: '入力が長すぎて保存できません。文章を短くしてからもう一度お試しください', not_found: 'ログインの期限が切れました。もう一度ログインしてください', login_failed: 'ログインIDまたはパスワードが違います。もう一度ご確認ください。', locked: '何度も間違えたため、15分間ログインできません。15分たってから、もう一度お試しください', id_taken: 'このメールアドレスは登録済みです。「2回目から（ログイン）」のタブからログインしてください', bad_id: 'ログインIDには、メールアドレスを入力してください', bad_pw: 'パスワードは8文字以上にしてください', forbidden: '閲覧用のURLでは保存できません', no_company: '企業名を入力してください' };
  function errMsg(e) { return ERR[e.message] || '保存できませんでした。通信状況を確かめて、もう一度お試しください'; }
  function setHash(id, key) { history.replaceState(null, '', location.pathname + '#e=' + id + '.' + key); }

  function save(quiet) {
    if (!remote) { showStart(); return Promise.reject(new Error('no_start')); }
    if (!remote.canEdit) return Promise.resolve();
    clearTimeout(autoT);
    status('保存しています…');
    return api({ action: 'update', id: remote.id, key: remote.key, data: docData() })
      .then(function () { dirty = false; status(savedAt()); if (!quiet) toast('保存しました'); }, function (e) { if (e.message === 'not_found') { try { sessionStorage.removeItem(SESS); } catch (_) {} remote = null; urlBar(); toast('別のパソコンでログインされたため、この画面からはログアウトしました。入力した内容は保存されています。もう一度ログインしてください', null, true); showStart('login'); throw e; } status('保存できませんでした。通信を確認して、もう一度お試しください'); toast(errMsg(e), null, true); throw e; });
  }
  // 最初に、ログイン（高卒採用バンクがお伝えしたIDとパスワード。企業の自己登録はできない）
  function showStart() {
    var d = $('startDlg'), body = $('startBody');
    body.textContent = '';
    var msg = h('p', { cls: 'err small', 'aria-live': 'polite' });
    function field(label, attrs) { var i = h('input', attrs); i.className = 'in'; return { el: h('label', { cls: 'fld' }, h('span', { cls: 'lbl', text: label }), i), i: i }; }
    body.appendChild(h('h3', { text: '求人対応表をつくる' }));
    body.appendChild(h('p', { cls: 'small', text: '高卒採用バンクからお伝えした、ログインIDとパスワードを入力してください。' }));
    var id = field('ログインID', { type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
    var pw = field('パスワード', { type: 'password', autocomplete: 'current-password' });
    [id, pw].forEach(function (f) { body.appendChild(f.el); });
    body.appendChild(h('p', { cls: 'muted small', text: '忘れたときは、高卒採用バンクの担当者へご連絡ください。' }));
    var go = h('button', { type: 'button', cls: 'btn primary lg', text: 'ログイン' });
    body.appendChild(msg);
    body.appendChild(h('div', { cls: 'pop-foot' }, go));
    function done(j) {
      remote = { id: j.id, key: j.editKey, viewKey: j.viewKey || '', canEdit: true, loginId: id.i.value.trim() };
      loadDoc(j.data); dirty = false;
      clearDraft(); saveSess(); history.replaceState(null, '', location.pathname);
      d.close(); renderAll(); urlBar(); status(savedAt());
    }
    function submit() {
      msg.textContent = '';
      if (!id.i.value.trim()) { msg.textContent = 'ログインIDを入力してください'; id.i.focus(); return; }
      if (!pw.i.value) { msg.textContent = 'パスワードを入力してください'; pw.i.focus(); return; }
      go.disabled = true; msg.textContent = 'ログインしています…';
      api({ action: 'login', loginId: id.i.value.trim(), password: pw.i.value }).then(function (j) { done(j); }, function (e) { msg.textContent = errMsg(e); }).then(function () { go.disabled = false; });
    }
    go.onclick = submit;
    body.onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT') { e.preventDefault(); submit(); } };
    d.oncancel = function (e) { e.preventDefault(); };
    if (!d.open) d.showModal();
    setTimeout(function () { id.i.focus(); }, 50);
  }
  function logout() {
    var fin = function () {
      try { sessionStorage.removeItem(SESS); } catch (_) {}
      clearDraft(); remote = null; resetDoc(); dirty = false; step = 0;
      history.replaceState(null, '', location.pathname); renderAll(); urlBar(); status(''); showStart();
    };
    if (dirty && remote && remote.canEdit) save(true).then(fin, fin); else fin();
  }
  // 画面を閉じる・別の画面に切り替えるときに、まだ送っていない内容をすぐ送る
  function flush() {
    if (!dirty || !remote || !remote.canEdit || !window.KT_API) return;
    clearTimeout(autoT);
    try { sessionStorage.setItem('kt_pending', JSON.stringify({ id: remote.id, data: docData() })); } catch (_) {}
    try { fetch(window.KT_API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'update', id: remote.id, key: remote.key, data: docData() }), credentials: 'omit', referrerPolicy: 'no-referrer' }); dirty = false; } catch (_) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);
  function urls() {
    var base = location.origin + location.pathname;
    return { edit: base + '#e=' + remote.id + '.' + remote.key, view: remote.viewKey ? base + '#v=' + remote.id + '.' + remote.viewKey : '' };
  }
  // コピー：まず通常の方法、だめなら古い方法（選んでコピー）。それでもだめなら、URLを選んだ状態にして手でコピーしてもらう
  function copy(url, input) {
    function ok() { toast('URLをコピーしました'); }
    function fallback() {
      var done = false, host = document.querySelector('dialog[open]') || document.body, t = document.createElement('textarea');
      t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:0;top:0;opacity:0;width:1px;height:1px';
      host.appendChild(t); t.select(); t.setSelectionRange(0, url.length);
      try { done = document.execCommand('copy'); } catch (_) {}
      host.removeChild(t);
      if (done) ok();
      else { if (input) { input.focus(); input.select(); } toast('自動でコピーできませんでした。URLを選んだので、Ctrl＋C（Macは⌘＋C）でコピーしてください', null, true); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fallback); else fallback();
  }
  // 画面の上に、ログイン中の企業と保存のようすを出す
  function urlBar() {
    var el = $('urlbar'); el.textContent = '';
    if (!remote || !remote.canEdit) { el.hidden = true; return; }
    el.hidden = false;
    el.appendChild(h('span', { cls: 'ub-l', text: (state.company || '貴社') + '　でログイン中' }));
    el.appendChild(h('span', { cls: 'ub-u', text: (remote.loginId ? 'ID：' + remote.loginId + '　' : '') + '入力した内容は自動で保存されます' }));
    el.appendChild(h('button', { type: 'button', cls: 'btn sm', text: '閲覧用URL', onclick: function () { share(); } }));
    el.appendChild(h('button', { type: 'button', cls: 'btn sm', text: 'ログアウト', onclick: logout }));
  }
  function rotate() {
    if (!confirm('今までの閲覧用URLが使えなくなります。よろしいですか。')) return;
    api({ action: 'rotate', id: remote.id, key: remote.key }).then(function (j) {
      remote.key = j.editKey; remote.viewKey = j.viewKey; saveSess();
      urlBar(); status('閲覧用URLを作り直しました'); share();
    }, function (e) { status(errMsg(e)); });
  }
  function share(first) {
    if (!remote) { showStart(); return; }
    var u = urls(), b = $('shareBody'); b.textContent = '';
    if (first) {
      b.appendChild(h('h3', { text: '登録できました' }));
      b.appendChild(h('p', { cls: 'small', text: '入力した内容は自動で保存されます。途中でパソコンを閉じても大丈夫です。続きは、このページを開いて、登録したメールアドレスとパスワードでログインしてください。' }));
    } else b.appendChild(h('h3', { text: '閲覧用URL' }));
    if (u.view) {
      var i = h('input', { cls: 'in', readonly: true }); i.value = u.view; i.addEventListener('focus', function () { i.select(); }); i.addEventListener('click', function () { i.select(); });
      b.appendChild(h('div', { cls: 'share' }, h('b', { text: '閲覧用URL（社内の確認・回覧用）' }), h('div', { cls: 'exrow' }, i, h('button', { type: 'button', cls: 'btn sm', text: 'コピー', onclick: function () { copy(u.view, i); } })), h('p', { cls: 'muted small', text: '見るだけのURLです。ログインしなくても開けますが、内容は変えられません。社外には渡さないでください。' })));
    } else b.appendChild(h('p', { cls: 'muted small', text: '閲覧用URLは、「その他の操作」の「閲覧用URLを作り直す」を押すと出せます。' }));
    $('shareDlg').showModal();
  }
  function pdf(mode) {
    mode = mode === 'one' ? 'one' : 'all';
    var d = DOCS.filter(function (x) { return x.key === curDoc; })[0];
    var hs = location.hash, b = document.body;
    document.title = (mode === 'all' ? '紹介シートと送付状' : d.name) + '_' + (state.company || '') + '_' + (state.sendDate || '');
    b.classList.add('print-' + mode); history.replaceState(null, '', location.pathname);
    window.print();
    b.classList.remove('print-' + mode); if (hs) history.replaceState(null, '', location.pathname + hs); document.title = '求人対応表メーカー';
  }
  $('btnSave').addEventListener('click', function (e) { var p = save(); busy(e.currentTarget, p); p.catch(function () {}); });
  $('btnShare').addEventListener('click', function () { share(); });
  $('btnPdf').addEventListener('click', function () { pdf('one'); });
  $('btnPdfAll').addEventListener('click', function () { pdf('all'); });
  window.addEventListener('beforeunload', function (e) { if (dirty && remote && remote.canEdit) { save(true); e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', scalePaper);
  $('zoomBtn').addEventListener('click', function () { zoomFit = !zoomFit; scalePaper(); });


  // ---------- 募集エリアの切り替え・追加・削除 ----------
  function areaLabel(i) { return String(areas[i].areaName || '').trim() || 'エリア' + (i + 1); }
  function leftOfArea(i) { var keep = state; state = areas[i]; var n = missing().reduce(function (a, x) { return a + x.length; }, 0); state = keep; return n; }
  var tabEls = [];
  function tabText(i) { var n = leftOfArea(i); return areaLabel(i) + (n ? '（未入力あと' + n + '件）' : '（入力済み）'); }
  function updateAreaTabs() { tabEls.forEach(function (b, i) { if (b && areas[i]) b.textContent = tabText(i); }); var nm = $('areaName'); if (nm) nm.classList.toggle('warn', areas.length > 1 && !String(state.areaName || '').trim()); }
  function switchArea(i) { if ($('pop').open) $('pop').close(); useArea(i); renderAll(); }
  function addArea() {
    if (areas.length >= AREA_MAX) { toast('エリアは' + AREA_MAX + 'こまで作れます', null, true); return; }
    var copy = JSON.parse(JSON.stringify(state)); copy.areaName = '';
    if (JSON.stringify(docData()).length + JSON.stringify(copy).length > DOC_LIMIT) { toast('これ以上は保存できる量を超えるため、エリアを増やせません。入力した文章を短くするか、高卒採用バンクの担当者に別のIDの発行を依頼してください', null, true); return; }
    areas.push(copy); useArea(areas.length - 1); changed(); renderAll();
    toast('いまのエリアをコピーして、新しいエリアを作りました。エリア名を入れて、違う所を直してください');
    var nm = $('areaName'); if (nm) nm.focus();
  }
  function removeArea() {
    if (areas.length < 2) return;
    if (!confirm('「' + areaLabel(cur) + '」を削除します。このエリアの入力内容は元に戻せません。よろしいですか。')) return;
    areas.splice(cur, 1); useArea(Math.min(cur, areas.length - 1)); changed(); renderAll();
  }
  function renderAreaBar() {
    var bar = $('areabar'); if (!bar) return; bar.textContent = ''; tabEls = [];
    var ro = RO(), many = areas.length > 1;
    bar.appendChild(h('b', { cls: 'ab-title', text: '募集エリア' }));
    var tabs = h('div', { cls: 'seg ab-tabs', role: 'group', 'aria-label': '募集エリアの切り替え' });
    areas.forEach(function (a, i) {
      var b = h('button', { type: 'button', cls: 'segb' + (i === cur ? ' on' : ''), 'aria-pressed': i === cur ? 'true' : 'false', onclick: function () { switchArea(i); } }); b.textContent = tabText(i); tabEls.push(b); tabs.appendChild(b);
    });
    bar.appendChild(tabs);
    if (!ro) {
      bar.appendChild(h('button', { type: 'button', cls: 'btn sm', text: '＋ エリアを追加（いまのエリアをコピー）', onclick: addArea }));
      var nm = h('input', { type: 'text', id: 'areaName', cls: 'in ab-name', maxlength: 30, placeholder: many ? 'このエリアの名前（例：仙台営業所）' : 'エリア名（エリアが1つだけなら空欄でOK）', 'aria-label': 'このエリアの名前' });
      nm.value = state.areaName || '';
      nm.addEventListener('input', function () { state.areaName = nm.value; changed(); });
      bar.appendChild(nm);
      if (many) bar.appendChild(h('button', { type: 'button', cls: 'btn sm danger', text: 'このエリアを削除', onclick: removeArea }));
    }
    if (many) bar.appendChild(h('p', { cls: 'muted small ab-note', text: 'エリアごとに、企業紹介シートと送付状2種類を作ります。いま開いているのは「' + areaLabel(cur) + '」です。ZIPには、全エリアぶんが入ります。' }));
    $('btnPdfAll').textContent = many ? 'このエリアの3枚をPDF' : '3枚まとめてPDF';
    updateAreaTabs();
  }
  function renderAll() { renderEditor(); renderSheet(); renderDocTabs(); renderAreaBar(); }

  // ---------- 起動 ----------
  if (window.top !== window.self) { document.body.textContent = 'このページは単独で開いてください。'; return; }
  function boot() {
    var m = /^#([ev])=([0-9a-f]{24})\.([0-9a-f]{32})$/.exec(location.hash);
    if (m) {
      status('読み込んでいます…');
      api({ action: 'get', id: m[2], key: m[3] }).then(function (j) {
        loadDoc(j.data);
        remote = { id: m[2], key: m[3], canEdit: j.canEdit && m[1] === 'e', viewKey: m[1] === 'v' ? m[3] : (j.viewKey || '') };
        if (!remote.canEdit) document.body.classList.add('view-only');
        renderAll(); urlBar(); status(remote.canEdit ? '' : '閲覧用');
      }, function (e) { status(errMsg(e)); renderAll(); });
    } else {
      var ss = null; try { ss = JSON.parse(sessionStorage.getItem(SESS) || 'null'); } catch (_) {}
      if (ss && ss.id) {
        status('読み込んでいます…');
        api({ action: 'get', id: ss.id, key: ss.key }).then(function (j) {
          remote = { id: ss.id, key: ss.key, canEdit: !!j.canEdit, viewKey: j.viewKey || ss.viewKey, loginId: ss.loginId };
          var pend = null; try { pend = JSON.parse(sessionStorage.getItem('kt_pending') || 'null'); sessionStorage.removeItem('kt_pending'); } catch (_) {}
          loadDoc(pend && pend.id === ss.id ? pend.data : j.data); renderAll(); urlBar(); status('');
          if (pend && pend.id === ss.id && remote.canEdit) save(true).catch(function () {});
        }, function () { try { sessionStorage.removeItem(SESS); } catch (_) {} loadDraft(); renderAll(); urlBar(); showStart('login'); });
      } else { loadDraft(); renderAll(); urlBar(); showStart('login'); }
    }
  }
  boot();
})();
