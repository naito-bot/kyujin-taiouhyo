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

function doGet(){ return out_({ ok:true, service:'kyujin-taiouhyo' }); }

function doPost(e){
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || e.postData.contents.length > MAX_BYTES + 2000) return out_({ok:false,error:'too_large'});
    var req = JSON.parse(e.postData.contents);
    if (!rate_('all', 3000, 60)) return out_({ok:false,error:'busy'});
    var sh = sheet_();
    var act = req.action;

    if (act === 'create'){
      if (req.consent !== true) return out_({ok:false,error:'consent_required'});
      if (!rate_('create', 30, 3600)) return out_({ok:false,error:'busy'});
      if (sh.getLastRow() >= MAX_ROWS) return out_({ok:false,error:'busy'});
      var json = validate_(req.data);
      var id = rand_(12), ek = rand_(16), vk = rand_(16), now = new Date();
      lock.waitLock(10000);
      var design = (sh.getLastRow() - 1) % 50;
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
      return out_({ok:true, data:JSON.parse(vals[9]), canEdit:canEdit});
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
      var ek2 = rand_(16), vk2 = rand_(16);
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

/**
 * 初期設定（エディタから1回だけ手動実行）
 * 共有ドライブ「求人対応表_回答データ」と回答シートを作り、外部共有を禁止する。
 */
function setup(){
  var p = props_();
  if (!p.getProperty('PEPPER')) p.setProperty('PEPPER', rand_(32));
  if (p.getProperty('SHEET_ID')) { Logger.log('作成済み: ' + p.getProperty('SHEET_ID')); return; }
  var drive = Drive.Drives.create({ name: '求人対応表_回答データ' }, Utilities.getUuid());
  Drive.Drives.update({ restrictions: { domainUsersOnly: true, driveMembersOnly: true, copyRequiresWriterPermission: true } }, drive.id, { useDomainAdminAccess: false });
  var ss = SpreadsheetApp.create('求人対応表_回答データ');
  Drive.Files.update({}, ss.getId(), null, { addParents: drive.id, removeParents: DriveApp.getRootFolder().getId(), supportsAllDrives: true });
  var sh = ss.getSheets()[0].setName(SHEET_NAME);
  ['A:A','H:H','I:I','J:J'].forEach(function(a){ sh.getRange(a).setNumberFormat('@'); });
  sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.hideColumns(8, 2);
  var prot = sh.getRange('H:I').protect().setDescription('鍵ハッシュ（編集禁止）');
  prot.setWarningOnly(true);
  p.setProperty('SHEET_ID', ss.getId());
  p.setProperty('DRIVE_ID', drive.id);
  Logger.log('共有ドライブ: ' + drive.id + ' / シート: ' + ss.getUrl());
}

/** 社内メンバーを共有ドライブに追加（エディタから実行） */
function addMember(email){
  email = email || 'naito@kousotsusaiyo-bank.jp';
  if (!/@kousotsusaiyo-bank\.jp$/.test(email)) throw new Error('社内アドレスのみ');
  Drive.Permissions.create({ role:'fileOrganizer', type:'user', emailAddress:email }, props_().getProperty('DRIVE_ID'), { supportsAllDrives:true, sendNotificationEmail:false });
}
