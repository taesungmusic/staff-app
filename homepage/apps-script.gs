/**
 * 태성실용음악학원 홈페이지 엔진 (Google Apps Script)
 * - 홈페이지 내용(공지, 강사, 수강료, 팝업, 시설사진)을 구글 시트에 저장하고 꺼내줘요.
 * - 상담 신청을 시트에 적고 메일로 알려줘요.
 * - 관리자 화면은 아래 ADMIN_EMAILS 계정으로 구글 로그인한 경우에만 고칠 수 있어요.
 */
const ADMIN_EMAILS = ['tsmusic6449@gmail.com'];
const NOTIFY_EMAIL = 'tsmusic6449@gmail.com';
const CLIENT_ID = '695680883862-6ce1n21sttad6pi87ee8d10u6chtnccd.apps.googleusercontent.com';
const KEYS = ['news', 'teachers', 'fees', 'popup', 'facility', 'results', 'faq'];

/** 처음 한 번 실행: 시트와 사진 폴더를 만들어요. */
function setup() {
  const ss = ss_();
  folder_();
  Logger.log('준비 완료: ' + ss.getUrl());
}

function ss_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('SS');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('태성 홈페이지 관리');
  const d = ss.getSheets()[0];
  d.setName('data');
  d.appendRow(['key', 'json', 'updated']);
  const c = ss.insertSheet('상담신청');
  c.appendRow(['접수시각', '이름', '성별', '나이', '연락처', '수강과목', '수강클래스', '문의내용', '처리']);
  c.setFrozenRows(1);
  p.setProperty('SS', ss.getId());
  return ss;
}

function folder_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('FOLDER');
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder('태성 홈페이지 사진');
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  p.setProperty('FOLDER', f.getId());
  return f;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function readAll_() {
  const rows = ss_().getSheetByName('data').getDataRange().getValues();
  const o = {};
  rows.slice(1).forEach(r => { if (KEYS.indexOf(r[0]) >= 0 && r[1]) { try { o[r[0]] = JSON.parse(r[1]); } catch (e) {} } });
  return o;
}

function write_(key, value) {
  if (KEYS.indexOf(key) < 0) throw new Error('알 수 없는 항목');
  const sh = ss_().getSheetByName('data');
  const rows = sh.getDataRange().getValues();
  const json = JSON.stringify(value);
  if (json.length > 45000) throw new Error('내용이 너무 길어요');
  const now = new Date();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === key) { sh.getRange(i + 1, 2, 1, 2).setValues([[json, now]]); return; }
  }
  sh.appendRow([key, json, now]);
}

/** 홈페이지가 내용을 가져갈 때 */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'public') {
    const cache = CacheService.getScriptCache();
    const hit = cache.get('public');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const s = JSON.stringify({ ok: true, data: readAll_() });
    if (s.length < 90000) cache.put('public', s, 600);
    return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
  }
  return out_({ ok: true, name: '태성 홈페이지 엔진' });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: '잘못된 요청' }); }
  try {
    if (b.action === 'consult') return out_(consult_(b.data || {}));
    const email = verify_(b.token);
    switch (b.action) {
      case 'whoami': return out_({ ok: true, email: email });
      case 'get': return out_({ ok: true, data: readAll_() });
      case 'save':
        write_(b.key, b.value);
        CacheService.getScriptCache().remove('public');
        return out_({ ok: true });
      case 'upload': return out_({ ok: true, url: upload_(b.name, b.dataUrl) });
      case 'consults': return out_({ ok: true, rows: consults_() });
      case 'consultDone':
        ss_().getSheetByName('상담신청').getRange(Number(b.row), 9).setValue(b.done ? '완료' : '');
        return out_({ ok: true });
    }
    return out_({ ok: false, error: '알 수 없는 요청' });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  }
}

function verify_(token) {
  if (!token) throw new Error('로그인이 필요해요');
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('로그인이 만료됐어요. 다시 로그인해 주세요');
  const t = JSON.parse(r.getContentText());
  if (t.aud !== CLIENT_ID) throw new Error('잘못된 로그인');
  if (String(t.email_verified) !== 'true') throw new Error('확인되지 않은 계정');
  const email = String(t.email).toLowerCase();
  if (ADMIN_EMAILS.indexOf(email) < 0) throw new Error('관리자 계정이 아니에요 (' + email + ')');
  return email;
}

function consult_(d) {
  const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
  if (!d['이름'] || !d['연락처']) return { ok: false, error: '이름과 연락처를 적어주세요' };
  const row = [new Date(), clip(d['이름'], 30), clip(d['성별'], 10), clip(d['나이'], 10), clip(d['연락처'], 20),
    clip(d['수강과목'], 100), clip(d['수강클래스'], 50), clip(d['문의내용'], 1000), ''];
  // 시트에서 수식으로 바뀌지 않게
  const safe = row.map(v => (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v);
  ss_().getSheetByName('상담신청').appendRow(safe);
  const body = [
    '홈페이지로 새 상담 신청이 들어왔어요.', '',
    '이름: ' + row[1], '연락처: ' + row[4], '성별: ' + row[2], '나이: ' + row[3],
    '수강과목: ' + row[5], '수강클래스: ' + row[6], '', '문의내용:', row[7]
  ].join('\n');
  MailApp.sendEmail(NOTIFY_EMAIL, '[홈페이지 상담신청] ' + row[1] + ' / ' + row[4], body);
  return { ok: true };
}

function consults_() {
  const v = ss_().getSheetByName('상담신청').getDataRange().getValues();
  const out = [];
  for (let i = v.length - 1; i >= 1 && out.length < 200; i--) {
    const r = v[i];
    out.push({ row: i + 1, at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy.MM.dd HH:mm') : String(r[0]),
      name: r[1], gender: r[2], age: r[3], phone: r[4], subject: r[5], cls: r[6], msg: r[7], done: r[8] === '완료' });
  }
  return out;
}

function upload_(name, dataUrl) {
  const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(dataUrl || '');
  if (!m) throw new Error('사진 파일만 올릴 수 있어요');
  const bytes = Utilities.base64Decode(m[3]);
  if (bytes.length > 3 * 1024 * 1024) throw new Error('사진이 너무 커요');
  const blob = Utilities.newBlob(bytes, m[1], String(name || 'photo').slice(0, 60));
  const f = folder_().createFile(blob);
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + f.getId();
}
