/**
 * 求人対応表 保存窓口（高卒採用バンク）
 * - 企業のブラウザからは、この窓口だけを通す。シートは非公開のまま。
 * - 1件の取得には「ID＋鍵」が必要。鍵はシートにハッシュだけ保存。
 * - 一覧・検索の口は外向きに作らない。
 */
var SHEET_NAME = '回答データ';
var HEADERS = ['ID','企業名','企業の担当者','送付日','作成日時','更新日時','更新回数','編集鍵ハッシュ','閲覧鍵ハッシュ','内容(JSON)'];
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
  return SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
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
// 閲覧用の鍵は編集用の鍵から作る（編集用URLを持つ人は、いつでも閲覧用URLを出せる。逆はできない）
function viewKeyOf_(ek){ return hash_('view:' + ek).slice(0, 32); }

function doGet(){ return out_({ ok:true, service:'kyujin-taiouhyo' }); }

function doPost(e){
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || e.postData.contents.length > MAX_BYTES + 2000) return out_({ok:false,error:'too_large'});
    var req = JSON.parse(e.postData.contents);
    if (!rate_('all', 3000, 60)) return out_({ok:false,error:'busy'});
    var sh = sheet_();
    var act = req.action;

    if (act === 'start' || act === 'create'){
      if (!rate_('create', 60, 3600)) return out_({ok:false,error:'busy'});
      if (sh.getLastRow() >= MAX_ROWS) return out_({ok:false,error:'busy'});
      var json = validate_(req.data);
      var norm = normCo_(req.data.company);
      if (!norm) return out_({ok:false,error:'no_company'});
      var pool = Math.floor(Number(req.pool)); if (!(pool >= 1 && pool <= 1000)) pool = 25;
      var id = rand_(12), ek = rand_(16), vk = viewKeyOf_(ek), now = new Date();
      lock.waitLock(10000);
      var design = designFor_(norm, pool);
      var obj = JSON.parse(json); obj.design = design; json = JSON.stringify(obj);
      sh.appendRow([id, cell_(req.data.company), cell_(req.data.contact), cell_(req.data.sendDate), now, now, 1, hash_(ek), hash_(vk), json]);
      return out_({ok:true, id:id, editKey:ek, viewKey:vk, design:design});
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
      if (canEdit){ var v = viewKeyOf_(key); if (safeEq_(hash_(v), String(vals[8]))) r.viewKey = v; }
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
      var ek2 = rand_(16), vk2 = viewKeyOf_(ek2);
      lock.waitLock(10000);
      sh.getRange(row,8,1,2).setValues([[hash_(ek2), hash_(vk2)]]);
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
