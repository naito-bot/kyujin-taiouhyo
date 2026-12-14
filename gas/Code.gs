/**
 * 求人対応表 保存窓口（高卒採用バンク）
 * - 企業のブラウザからは、この窓口だけを通す。シートは非公開のまま。
 * - 1件の取得には「ID＋鍵」が必要。鍵はシートにハッシュだけ保存。
 * - 企業の登録は弊社だけ（admin_create）。弊社がIDとパスワードを発行して企業へ伝える。企業向けの画面から登録はできない。
 * - 一覧は、管理者パスワードを知っている弊社だけが取り出せる（admin_list）。企業向けの画面からは一覧を取れない。
 */
var SHEET_NAME = '回答データ';
var HEADERS = ['ID','企業名','企業の担当者','送付日','作成日時','更新日時','更新回数','編集鍵ハッシュ','閲覧鍵ハッシュ','内容(JSON)','ログインIDハッシュ','パスワードハッシュ','ソルト','失敗回数','ロック期限','閲覧鍵の種','閲覧用URL','ログインID(表示用)','パスワード(暗号)'];
var VIEW_BASE = 'https://naito-bot.github.io/kyujin-taiouhyo/';
var MAX_BYTES = 45000;
var MAX_ROWS = 5000;

function props_(){ return PropertiesService.getScriptProperties(); }

function out_(obj){
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function rand_(bytes){
  var s=''; for (var i=0;i<bytes;i++){ s += ('0'+Math.floor(Math.random()*256).toString(16)).slice(-2); }
  // Utilities.getUuid は暗号的乱数。混ぜて強める
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s + Utilities.getUuid() + Utilities.getUuid() + Date.now())
    .slice(0, bytes).map(function(b){ return ('0'+(b&255).toString(16)).slice(-2); }).join('');
}

function hash_(key){
  var pepper = props_().getProperty('PEPPER');
  var d = Utilities.computeHmacSha256Signature(key, pepper);
  return d.map(function(b){ return ('0'+(b&255).toString(16)).slice(-2); }).join('');
}

function safeEq_(a,b){
  if (typeof a!=='string'||typeof b!=='string'||a.length!==b.length) return false;
  var r=0; for (var i=0;i<a.length;i++){ r |= a.charCodeAt(i)^b.charCodeAt(i); } return r===0;
}

function sheet_(){
  var id = props_().getProperty('SHEET_ID');
  if (!id) throw new Error('not_ready');
  var sh = SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
  // 「閲覧用URL」の列（17列目）が無い古いシートでも動くように、足りない列を足す
  if (sh.getMaxColumns() < HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEADERS.length - sh.getMaxColumns());
  return sh;
}

function findRow_(sh, id){
  if (!/^[0-9a-f]{24}$/.test(id)) return 0;
  var f = sh.getRange('A:A').createTextFinder(id).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}

function rate_(bucket, limit, sec){
  var c = CacheService.getScriptCache();
  var k = 'rl_'+bucket; var n = Number(c.get(k)||0);
  if (n >= limit) return false;
  c.put(k, String(n+1), sec); return true;
}

// 文字列をセルに書く前に、数式として解釈されないようにする
function cell_(v){
  v = String(v==null?'':v).slice(0,200);
  return /^[=+\-@\t\r]/.test(v) ? "'"+v : v;
}

function validate_(data){
  if (!data || typeof data!=='object' || Array.isArray(data)) throw new Error('bad_data');
  var s = JSON.stringify(data);
  if (s.length > MAX_BYTES) throw new Error('too_large');
  return s;
}

// 企業名をそろえる：全角半角・空白・「株式会社」などの法人の種類を除いて比べる
var CORP_ = ['特定非営利活動法人','一般社団法人','一般財団法人','公益社団法人','公益財団法人','社会福祉法人','医療法人社団','医療法人財団','医療法人','学校法人','宗教法人','農事組合法人','協同組合','株式会社','有限会社','合同会社','合資会社','合名会社','NPO法人','(株)','(有)','(同)','(社)','(財)','(医)','(福)','(学)'];
function normCo_(name){
  var s = String(name||'').normalize('NFKC').toLowerCase().replace(/[\s　]+/g,'');
  CORP_.forEach(function(w){ s = s.split(w.toLowerCase()).join(''); });
  s = s.replace(/,?(co\.?,?ltd\.?|inc\.?|ltd\.?|llc\.?|corp\.?|corporation)$/,'');
  return s.replace(/^[,.・]+|[,.・]+$/g,'');
}
// デザイン番号：同じ企業（そろえた名前が同じ）には前と同じ番号。初めての企業には順番に振る
// pool は画面側のデザインの数。数を増やしても、すでに振った企業の番号は変わらない
function designFor_(norm, pool){
  var p = props_(), k = 'co_' + hash_('co:' + norm).slice(0, 40);
  var had = p.getProperty(k);
  if (had !== null && had !== '') return Number(had);
  var seq = Number(p.getProperty('SEQ') || 0);
  var d = seq % pool;
  p.setProperty('SEQ', String(seq + 1));
  p.setProperty(k, String(d));
  return d;
}
// 閲覧用の鍵は「閲覧鍵の種」から作る（ログインした人は、いつでも閲覧用URLを出せる。秘密の値がないと作れない）
function viewKeyOf_(seed){ return hash_('view:' + seed).slice(0, 32); }
// 閲覧用URL（スプレッドシートと管理ページに載せる）。鍵が合わないときは空
function viewUrl_(id, seed, viewHash){
  var vk = viewKeyOf_(String(seed || id));
  return safeEq_(hash_(vk), String(viewHash)) ? VIEW_BASE + '#v=' + id + '.' + vk : '';
}
// ログインID（メールアドレス）をそろえる
function loginId_(v){
  v = String(v||'').normalize('NFKC').trim().toLowerCase();
  if (/^[a-z0-9][a-z0-9-]{3,39}$/.test(v)) return v;   // 弊社が発行するID
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v) ? v : '';   // 以前に自分で登録した企業のメールアドレス
}
// パスワードは元に戻せない形で保存する（ソルト＋秘密の値で何度も混ぜる）
function pwHash_(pw, salt){
  var pepper = props_().getProperty('PEPPER'), h = salt + ':' + pw;
  for (var i = 0; i < 300; i++){
    h = Utilities.computeHmacSha256Signature(h + ':' + pw, pepper + salt).map(function(b){ return ('0'+(b&255).toString(16)).slice(-2); }).join('');
  }
  return h;
}
// 弊社が発行したパスワードは、管理ページで見せられるように、秘密の値で暗号化して保存する（ASCIIのみ）
function pwKey_(salt, n){
  var d = Utilities.computeHmacSha256Signature('pwenc:' + salt, props_().getProperty('PEPPER') + 'enc');
  var out = []; for (var i = 0; i < n; i++) out.push(d[i % d.length] & 255); return out;
}
function pwEnc_(pw, salt){
  if (!/^[\x21-\x7e]{1,60}$/.test(pw)) return '';
  var k = pwKey_(salt, pw.length);
  return pw.split('').map(function(c, i){ return ('0' + ((c.charCodeAt(0) ^ k[i]) & 255).toString(16)).slice(-2); }).join('');
}
function pwDec_(hex, salt){
  hex = String(hex || ''); if (!hex || hex.length % 2) return '';
  var n = hex.length / 2, k = pwKey_(salt, n), o = '';
  for (var i = 0; i < n; i++) o += String.fromCharCode(parseInt(hex.substr(i * 2, 2), 16) ^ k[i]);
  return o;
}
// 発行するIDとパスワード（読み間違えやすい文字 0 o 1 l i は使わない）
var ISSUE_CH_ = 'abcdefghjkmnpqrstuvwxyz23456789';
function issue_(n){
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rand_(16) + Utilities.getUuid() + Date.now());
  var o = ''; for (var i = 0; i < n; i++) o += ISSUE_CH_.charAt((b[i] & 255) % ISSUE_CH_.length);
  return o;
}
function issuePw_(){ var p = issue_(12); return p.slice(0,4) + '-' + p.slice(4,8) + '-' + p.slice(8,12); }
function issueId_(sh){
  for (var t = 0; t < 20; t++){
    var id = issue_(8);
    if (!findBy_(sh, 11, hash_('id:' + id))) return id;
  }
  throw new Error('server_error');
}
function findBy_(sh, col, val){
  if (!val || sh.getLastRow() < 2) return 0;
  var f = sh.getRange(2, col, sh.getLastRow()-1, 1).createTextFinder(val).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
/**
 * パスワードを忘れた企業のために、弊社でパスワードを設定し直す（エディタから実行）
 * 例：resetPassword('tanaka@example.co.jp', 'Mirai2026xx') → 企業へ新しいパスワードを伝える
 */
function resetPassword(loginId, newPassword){
  var lid = loginId_(loginId); if (!lid) throw new Error('メールアドレスの形が正しくありません');
  if (String(newPassword||'').length < 8) throw new Error('パスワードは8文字以上');
  var sh = sheet_(), row = findBy_(sh, 11, hash_('id:' + lid));
  if (!row) throw new Error('このIDは登録されていません');
  var salt = rand_(16);
  sh.getRange(row, 12, 1, 4).setValues([[pwHash_(newPassword, salt), salt, 0, '']]);
  sh.getRange(row, 19).setValue(pwEnc_(String(newPassword), salt));
  sh.getRange(row, 8).setValue(hash_(rand_(16)));
  Logger.log('設定し直しました：' + sh.getRange(row, 2).getValue());
}
/** シートの見出しを最新にする（エディタから1回だけ実行） */
function upgradeHeaders(){
  var sh = sheet_();
  sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.getRange('K:P').setNumberFormat('@');
  sh.setColumnWidth(17, 420);
  sh.hideColumns(19, 1);
  sh.hideColumns(11, 3); sh.hideColumns(16, 1);
}

/**
 * 管理者パスワードを決める（エディタから1回だけ実行。12文字以上）
 * 例：setAdminPassword('ここに長いパスワード')  ※実行したら、この行の中身は消しておく
 * パスワードは元に戻せない形（ソルト＋秘密の値で何度も混ぜたハッシュ）でスクリプトのプロパティに保存する
 */
function setAdminPassword(newPassword){
  if (String(newPassword||'').length < 12) throw new Error('管理者パスワードは12文字以上にしてください');
  var salt = rand_(16);
  props_().setProperties({ ADMIN_SALT: salt, ADMIN_HASH: pwHash_(String(newPassword), salt) });
  Logger.log('管理者パスワードを設定しました');
}
function adminOk_(pw){
  var p = props_(), salt = p.getProperty('ADMIN_SALT'), want = p.getProperty('ADMIN_HASH');
  if (!salt || !want) return 'not_ready';
  pw = String(pw||'');
  if (pw.length < 12 || pw.length > 200 || !safeEq_(pwHash_(pw, salt), want)) { Utilities.sleep(400); return 'forbidden'; }
  return '';
}
function t_(v, n){ return String(v==null?'':v).slice(0, n||80); }
// 画面の「まだ入っていない必須の項目」と同じ数え方（web/app.js の missing）
function leftCount_(s){
  var n = 0, L = s.letter || {}, ly = s.lastYear || {}, ex = s.exam || {}, tr = s.transfer || {}, ho = s.holiday || {}, sa = s.salary || {}, wk = s.work || {}, dm = s.dorm || {};
  function no(v){ return !v; }
  if (no(s.sendDate)) n++; if (no(s.company)) n++; if (no(s.contact)) n++;
  if (ly.hired === '' || ly.hired == null) n++;
  (s.jobs || []).forEach(function(j){ if (no(j.title)) n++; if (no(j.count)) n++; });
  if (no(ex.changed)) n++; if (no(s.points)) n++; if (no(s.ideal)) n++;
  if (no(s.overview)) n++; if (no(s.business)) n++; if (no(s.location)) n++; if (no(tr.has)) n++;
  if (no(ho.days)) n++; if (no(sa.base)) n++; if (no(wk.shift)) n++; if (wk.otMonth === '' || wk.otMonth == null) n++;
  if (no(s.aircon)) n++; if (no(s.foreign)) n++; if (no(dm.has)) n++; if (no(s.career)) n++;
  if (!String(s.student||'').trim()) n++;
  if (no(L.zip) || no(L.addr)) n++; if (no(L.person)) n++; if (no(L.tel)) n++; if (no(L.mail)) n++; if (no(L.hs)) n++;
  var ke = (s.extras || {}).kengaku, tour = L.tour || (ke && ke.on && ke.items && ke.items.length ? 'はい' : '');
  if (no(tour)) n++;
  return n;
}
// 管理ページに出す、企業ごとのまとめ
function summary_(json){
  var s; try { s = JSON.parse(json); } catch(e){ return { left: -1 }; }
  var L = s.letter || {}, jobs = (s.jobs || []).filter(function(j){ return j.title || j.count; });
  var more = Array.isArray(s.moreAreas) ? s.moreAreas.filter(function(x){ return x && typeof x === 'object'; }).slice(0, 40) : [];
  var left = leftCount_(s); more.forEach(function(x){ left += leftCount_(x); });
  return {
    left: left,
    areas: 1 + more.length,
    areaNames: [s].concat(more).map(function(x){ return t_(x.areaName, 30); }),
    jobs: jobs.slice(0, 6).map(function(j){ return t_(j.title, 40) + (j.count ? '（' + t_(j.count, 12) + '）' : ''); }),
    person: t_(L.person, 40), tel: t_(L.tel, 30), mail: t_(L.mail, 80),
    addr: t_((L.zip ? '〒' + L.zip + ' ' : '') + (L.addr || ''), 120),
    hs: t_(L.hs, 10), tour: t_(L.tour, 10),
    lastYear: (s.lastYear && s.lastYear.hired !== '' && s.lastYear.hired != null) ? t_(s.lastYear.hired, 10) : '',
    catchcopy: t_(s.catchcopy, 60), student: t_(s.student, 120),
    base: t_((s.salary || {}).base, 30), days: t_((s.holiday || {}).days, 10),
    location: t_(s.location, 60)
  };
}
function d_(v){ return v instanceof Date ? Utilities.formatDate(v, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm') : t_(v, 30); }
/**
 * シートの「閲覧用URL」の列を、全企業ぶん埋める（エディタから実行しても、管理ページを開いても埋まる）
 */
function fillViewUrls(){
  var sh = sheet_(), n = sh.getLastRow() - 1;
  if (!sh.getRange(1,17).getValue()) sh.getRange(1,17).setValue(HEADERS[16]).setFontWeight('bold');
  if (n < 1) return 0;
  var v = sh.getRange(2,1,n,17).getValues(), outv = [], c = 0;
  v.forEach(function(r){
    var u = String(r[16] || '');
    if (!u && r[0]) { u = viewUrl_(String(r[0]), r[15], r[8]); if (u) c++; }
    outv.push([u]);
  });
  if (c) sh.getRange(2,17,n,1).setValues(outv);
  return c;
}

function doGet(){ return out_({ ok:true, service:'kyujin-taiouhyo' }); }

function doPost(e){
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || e.postData.contents.length > MAX_BYTES + 2000) return out_({ok:false,error:'too_large'});
    var req = JSON.parse(e.postData.contents);
    if (!rate_('all', 3000, 60)) return out_({ok:false,error:'busy'});
    var sh = sheet_();
    var act = req.action;

    if (act === 'register') return out_({ok:false,error:'closed'});   // 企業の自己登録は受け付けない（弊社が発行する）
    if (act === 'admin_create' || act === 'admin_reissue'){
      var bad2 = adminOk_(req.adminPassword); if (bad2) return out_({ok:false,error:bad2});
      if (!rate_('issue', 600, 3600)) return out_({ok:false,error:'busy'});
      lock.waitLock(10000);
      var pw3 = issuePw_(), lid3 = issueId_(sh), salt3 = rand_(16), enc3 = pwEnc_(pw3, salt3), idh3 = hash_('id:' + lid3), now3 = new Date();
      if (act === 'admin_create'){
        if (sh.getLastRow() >= MAX_ROWS) return out_({ok:false,error:'busy'});
        var company = String(req.company||'').replace(/[\r\n]+/g,' ').trim().slice(0,80);
        var norm3 = normCo_(company); if (!norm3) return out_({ok:false,error:'no_company'});
        var pool3 = Math.floor(Number(req.pool)); if (!(pool3 >= 1 && pool3 <= 1000)) pool3 = 100;
        var design3 = designFor_(norm3, pool3);
        var id3 = rand_(12), seed3 = rand_(16), vk3b = viewKeyOf_(seed3);
        if (!sh.getRange(1,11).getValue()) sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
        sh.appendRow([id3, cell_(company), '', '', now3, now3, 1, hash_(rand_(16)), hash_(vk3b), JSON.stringify({v:1, company:company, design:design3}), idh3, pwHash_(pw3, salt3), salt3, 0, '', seed3, VIEW_BASE + '#v=' + id3 + '.' + vk3b, lid3, enc3]);
        return out_({ok:true, id:id3, company:company, loginId:lid3, password:pw3, design:design3});
      }
      var rowR = findRow_(sh, String(req.id||'')); if (!rowR) return out_({ok:false,error:'not_found'});
      sh.getRange(rowR, 11, 1, 5).setValues([[idh3, pwHash_(pw3, salt3), salt3, 0, '']]);
      sh.getRange(rowR, 8).setValue(hash_(rand_(16)));   // いま開いている編集の画面は閉じる
      sh.getRange(rowR, 18, 1, 2).setValues([[lid3, enc3]]);
      return out_({ok:true, id:String(req.id), company:String(sh.getRange(rowR,2).getValue()), loginId:lid3, password:pw3});
    }
    if (act === 'login'){
      if (!rate_('login', 600, 3600)) return out_({ok:false,error:'busy'});
      var lid2 = loginId_(req.loginId), pw2 = String(req.password||'');
      var r0 = lid2 ? findBy_(sh, 11, hash_('id:' + lid2)) : 0;
      if (!r0) { Utilities.sleep(400); return out_({ok:false,error:'login_failed'}); }
      lock.waitLock(10000);
      var v0 = sh.getRange(r0,1,1,HEADERS.length).getValues()[0];
      var until = v0[14] ? new Date(v0[14]).getTime() : 0;
      if (until > Date.now()) return out_({ok:false,error:'locked'});
      if (!safeEq_(pwHash_(pw2, String(v0[12])), String(v0[11]))){
        var n = Number(v0[13]||0) + 1;
        sh.getRange(r0,14,1,2).setValues([[n >= 5 ? 0 : n, n >= 5 ? new Date(Date.now() + 15*60*1000) : '']]);
        Utilities.sleep(400);
        return out_({ok:false,error: n >= 5 ? 'locked' : 'login_failed'});
      }
      // ログインのたびに新しい鍵を出す（前の鍵は使えなくなる）
      var ek3 = rand_(16);
      sh.getRange(r0,8).setValue(hash_(ek3));
      sh.getRange(r0,14,1,2).setValues([[0, '']]);
      var vk3 = viewKeyOf_(String(v0[15] || v0[0]));
      return out_({ok:true, id:String(v0[0]), editKey:ek3, viewKey: safeEq_(hash_(vk3), String(v0[8])) ? vk3 : '', data:JSON.parse(v0[9])});
    }

    if (act === 'admin_list'){
      var bad = adminOk_(req.adminPassword); if (bad) return out_({ok:false,error:bad});
      fillViewUrls();
      var nn = sh.getLastRow() - 1, list = [];
      if (nn >= 1){
        sh.getRange(2,1,nn,19).getValues().forEach(function(r){
          if (!r[0]) return;
          var sm = summary_(String(r[9]));
          var dz = 0; try { dz = JSON.parse(String(r[9])).design; } catch(e){}
          list.push({ id:String(r[0]), company:t_(r[1],80), contact:t_(r[2],80), sendDate:d_(r[3]), created:d_(r[4]), updated:d_(r[5]), count:Number(r[6]||0), design:(dz>=0?dz:null), url:String(r[16]||''), loginId:String(r[17]||''), password:(r[18] ? pwDec_(String(r[18]), String(r[12])) : ''), s:sm });
        });
      }
      return out_({ok:true, list:list, at:d_(new Date())});
    }

    var id2 = String(req.id||''), key = String(req.key||'');
    if (!rate_('id_'+id2, 120, 600)) return out_({ok:false,error:'busy'});
    var row = findRow_(sh, id2);
    if (!row || !/^[0-9a-f]{32}$/.test(key)) { Utilities.sleep(300); return out_({ok:false,error:'not_found'}); }
    var vals = sh.getRange(row,1,1,HEADERS.length).getValues()[0];
    var h = hash_(key);
    var canEdit = safeEq_(h, String(vals[7])), canView = canEdit || safeEq_(h, String(vals[8]));
    if (!canView){ Utilities.sleep(300); return out_({ok:false,error:'not_found'}); }

    if (act === 'get'){
      var r = {ok:true, data:JSON.parse(vals[9]), canEdit:canEdit};
      if (canEdit){ var v = viewKeyOf_(String(vals[15] || id2)); if (safeEq_(hash_(v), String(vals[8]))) r.viewKey = v; }
      return out_(r);
    }
    if (!canEdit) return out_({ok:false,error:'forbidden'});

    if (act === 'update'){
      var json2 = validate_(req.data);
      lock.waitLock(10000);
      sh.getRange(row,2,1,3).setValues([[cell_(req.data.company), cell_(req.data.contact), cell_(req.data.sendDate)]]);
      sh.getRange(row,6,1,2).setValues([[new Date(), Number(vals[6]||0)+1]]);
      sh.getRange(row,10).setValue(json2);
      return out_({ok:true});
    }
    if (act === 'rotate'){
      var ek2 = rand_(16), seed2 = rand_(16), vk2 = viewKeyOf_(seed2);
      lock.waitLock(10000);
      sh.getRange(row,8,1,2).setValues([[hash_(ek2), hash_(vk2)]]);
      sh.getRange(row,16).setValue(seed2);
      sh.getRange(row,17).setValue(VIEW_BASE + '#v=' + id2 + '.' + vk2);
      return out_({ok:true, editKey:ek2, viewKey:vk2});
    }
    return out_({ok:false,error:'bad_action'});
  } catch (err) {
    return out_({ok:false,error: /^(not_ready|bad_data|too_large)$/.test(err.message)? err.message : 'server_error'});
  } finally {
    try { lock.releaseLock(); } catch(_){}
  }
}

/*
 * 初期設定（共有ドライブとシートの作成）は 2026-12 に済み。
 * 権限をスプレッドシートだけに絞ったため、作成用の関数は削除した。
 * 社内メンバーの追加は、Google ドライブの画面から共有ドライブに追加する。
 */
