/* Lõi đặt tên file, mã tài liệu, phiên bản theo QA-PC-10 / QA-10-AP-08 (Quy ước đặt tên file mềm).
   Tên file: [Mã BP hoặc Mã dự án]_[Mã loại]_[TenFile]_vx.y   ([Mã loại] chỉ có với tài liệu hệ thống: RG, PL, HB, PC, PD, GL, AP, FM)
   Mã tài liệu: BOD-RG-aa, BOD-PL-aa, BOD-HB-aa, bb-PC-aa, bb-PD-aa, bb-aa-GL-aa, bb-aa-AP-aa, bb-aa-FM-dd */
(function (root) {
'use strict';

const DEPTS = [
  ['BOD', 'Hội đồng Quản trị'], ['BOM', 'Ban Điều hành'],
  ['AD', 'Hành chính tổng hợp'], ['HR', 'Quản trị nguồn nhân lực'], ['IT', 'Quản trị hệ thống'],
  ['PR', 'Quan hệ cộng đồng'], ['FN', 'Tài chính kế toán'], ['QA', 'Đảm bảo chất lượng'],
  ['ONB', 'Triển khai'], ['SAL', 'Kinh doanh'], ['PDC', 'Phát triển sản phẩm'], ['CS', 'Hỗ trợ và Chăm sóc khách hàng']
];
// Loại tài liệu: key, tên, mã loại (null = hồ sơ thường), cần tài liệu mẹ?
const TYPES = [
  {k: 'HS', name: 'Hồ sơ / tài liệu dự án', code: null},
  {k: 'RG', name: 'Điều lệ, Nội quy', code: 'RG', fixed: 'BOD'},
  {k: 'PL', name: 'Chính sách', code: 'PL', fixed: 'BOD'},
  {k: 'HB', name: 'Sổ tay', code: 'HB', fixed: 'BOD'},
  {k: 'PC', name: 'Quy trình', code: 'PC'},
  {k: 'PD', name: 'Quy định', code: 'PD'},
  {k: 'GL', name: 'Hướng dẫn', code: 'GL', child: true},
  {k: 'AP', name: 'Phụ lục', code: 'AP', child: true},
  {k: 'FM', name: 'Biểu mẫu', code: 'FM', child: true}
];
const TYPE_CODES = TYPES.filter(t => t.code).map(t => t.code);
const LEVELS = {
  1: {name: 'Phổ biến bên ngoài', folder: 'C1_', label: '', notes: ['Không cần nhãn mật; thư mục có thể có tiền tố C1_ hoặc không.']},
  2: {name: 'Hạn chế xem', folder: 'C2_', label: 'Internal', notes: ['Ghi nhãn "Internal" trên header hoặc footer.', 'Lưu trong thư mục C2_… trên server có phân quyền.', 'Gửi ra ngoài bộ phận: chuyển PDF, đặt mật khẩu.']},
  3: {name: 'Tuyệt mật', folder: 'C3_', label: 'Confidential', notes: ['Ghi nhãn "Confidential" trên header hoặc footer.', 'Lưu trong thư mục C3_… trên thiết bị đã mã hóa.', 'Đặt mật khẩu và chặn in; chỉ Ban Điều hành được toàn quyền.']}
};
const IGNORE = /^(~\$|\.|Thumbs\.db$|desktop\.ini$|Icon\r?$)/i;

/* ---------- chữ ---------- */
function stripVN(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
}
// "Biên bản họp khởi động (lần 2)" -> "BienBanHopKhoiDongLan2"
function toPascal(s) {
  const words = stripVN(s).replace(/[_\-.,;:()\[\]{}'"`~!@#$%^&*+=|\\/<>?]+/g, ' ').split(/\s+/).filter(Boolean);
  return words.map(w => {
    if (/^[A-Z0-9]{2,}$/.test(w)) return w;                 // giữ viết tắt: HRM, PVFCCO, T07
    if (/^[A-Z][a-z0-9]+(?:[A-Z][A-Za-z0-9]*)+$/.test(w)) return w; // đã viết kiểu PascalCase: giữ nguyên
    if (/^[A-Za-z]+[0-9]+$/.test(w) && w.length <= 4) return w.toUpperCase();
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }).join('').replace(/[^A-Za-z0-9]/g, '');
}
// "5.PVFCCo" -> "PVFCCO"; "03 - Du an ABC" -> "DUANABC"
function codeFromFolder(name) {
  let s = String(name || '').trim().replace(/^[\s\d]+[.\-_)\s]+/, '');
  s = stripVN(s).replace(/[^A-Za-z0-9]/g, '');
  return s.toUpperCase().slice(0, 20);
}
function cleanCode(s) { return stripVN(s).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20); }

/* ---------- phiên bản ---------- */
function parseVer(v) { const m = /^v?(\d+)\.(\d+)$/i.exec(String(v || '').trim()); return m ? [+m[1], +m[2]] : null; }
function fmtVer(x, y) { return 'v' + x + '.' + y; }
function bump(ver, major) { const p = parseVer(ver) || [1, 0]; return major ? fmtVer(p[0] + 1, 0) : fmtVer(p[0], p[1] + 1); }

/* ---------- tên file ---------- */
function splitExt(fn) { const i = fn.lastIndexOf('.'); return i > 0 && fn.length - i <= 6 && !/^\.\d+$/.test(fn.slice(i)) ? [fn.slice(0, i), fn.slice(i)] : [fn, '']; }
function buildName(o) {
  const parts = [cleanCode(o.code)];
  if (o.typeCode) parts.push(o.typeCode);
  parts.push(o.pascal || toPascal(o.title) || 'TenTaiLieu');
  return parts.join('_') + '_' + (o.version || 'v1.0') + (o.ext || '');
}
const NAME_RE = /^([A-Za-z0-9]+)_(?:([A-Z]{2})_)?([A-Za-z0-9]+)_v(\d+)\.(\d+)$/;
// Kiểm tra tên file theo quy ước. ctx: {code, depts}
function checkName(filename, ctx) {
  ctx = ctx || {};
  const [stem, ext] = splitExt(filename);
  const errs = [];
  if (/[À-ỹĐđ]/.test(stem) || /[̀-ͯ]/.test(stem.normalize('NFD').replace(/[A-Za-z0-9 _.\-()]/g, '')) && stem !== stripVN(stem)) errs.push('Còn dấu tiếng Việt');
  if (/\s/.test(stem)) errs.push('Có khoảng trắng');
  const m = NAME_RE.exec(stem);
  let parsed = null;
  if (!m) {
    if (!/_v\d+\.\d+$/i.test(stem)) errs.push(/[_\s-]v(er)?\s?\d/i.test(stem) || /final|ban\s?cuoi|moi nhat/i.test(stripVN(stem)) ? 'Phiên bản phải viết dạng _vx.y (ví dụ _v1.0)' : 'Thiếu phiên bản _vx.y ở cuối');
    if (!/^[A-Za-z0-9]+_/.test(stem)) errs.push('Thiếu mã dự án/bộ phận ở đầu');
    if (!errs.length) errs.push('Không đúng dạng [Mã]_[TenFile]_vx.y');
  } else {
    parsed = {code: m[1], typeCode: m[2] || null, title: m[3], version: fmtVer(+m[4], +m[5]), ext};
    const codes = [String(ctx.code || '').toUpperCase()].concat(DEPTS.map(d => d[0])).filter(Boolean);
    if (m[1] !== m[1].toUpperCase()) errs.push('Mã ở đầu nên viết in hoa');
    if (ctx.code && !codes.includes(m[1].toUpperCase())) errs.push('Mã đầu "' + m[1] + '" khác mã dự án ' + ctx.code);
    if (m[2] && !TYPE_CODES.includes(m[2])) errs.push('Mã loại "' + m[2] + '" không có trong quy ước');
    if (+m[4] < 1) errs.push('Số phiên bản lớn bắt đầu từ 1');
    if (/^[a-z]/.test(m[3])) errs.push('Tên file nên viết hoa chữ đầu mỗi từ');
  }
  return {ok: !errs.length, errs, parsed, stem, ext};
}
// Gợi ý tên đúng từ một tên bất kỳ
function suggestName(filename, ctx) {
  const [stem, ext] = splitExt(filename);
  let s = stem, ver = null;
  const mv = /[\s_\-.(]*\(?\s*(?:v|ver|version|phien ban|pb)\s*\.?\s*(\d+)(?:[._](\d+))?\s*\)?\s*$/i.exec(stripVN(s));
  if (mv) { ver = fmtVer(Math.max(1, +mv[1]), mv[2] ? +mv[2] : 0); s = s.slice(0, s.length - mv[0].length); }
  s = s.replace(/[\s_\-]*(final|ban cuoi|bản cuối|moi nhat|mới nhất|copy|ban sao|bản sao)\s*(\(\d+\))?$/i, '');
  s = s.replace(/\s*\(\d+\)$/, '');
  const head = /^([A-Za-z0-9]+)_/.exec(stripVN(s));
  const known = [String(ctx.code || '').toUpperCase()].concat(DEPTS.map(d => d[0]));
  let code = ctx.code, typeCode = null;
  if (head && known.includes(head[1].toUpperCase())) { code = head[1].toUpperCase(); s = s.slice(head[0].length); }
  const ht = /^([A-Z]{2})_/.exec(s);
  if (ht && TYPE_CODES.includes(ht[1])) { typeCode = ht[1]; s = s.slice(3); }
  return buildName({code: code || 'MA', typeCode, title: s, version: ver || 'v1.0', ext});
}

/* ---------- thư mục ---------- */
function checkFolder(name) {
  if (/^C[123]_/.test(name)) return {ok: true, level: +name[1]};
  if (/^c[123]_/i.test(name)) return {ok: false, err: 'Tiền tố cấp mật viết hoa: C' + name[1] + '_'};
  return {ok: false, err: 'Thiếu tiền tố cấp độ mật (C1_, C2_ hoặc C3_)'};
}
// files: [{path:"5.PVFCCo/C2_HopDong/abc.docx", size}]  -> báo cáo
function scanTree(files, ctx) {
  ctx = ctx || {};
  const rootName = files.length ? files[0].path.split('/')[0] : '';
  const code = ctx.code || codeFromFolder(rootName);
  const out = {root: rootName, code, files: [], folders: [], stats: {ok: 0, bad: 0, skip: 0}};
  const seenFolders = new Map();
  for (const f of files) {
    const parts = f.path.split('/'); const name = parts[parts.length - 1];
    for (let i = 1; i < parts.length - 1; i++) {
      const fp = parts.slice(0, i + 1).join('/');
      if (!seenFolders.has(fp)) seenFolders.set(fp, Object.assign({path: fp, name: parts[i], depth: i}, checkFolder(parts[i])));
    }
    if (IGNORE.test(name)) { out.stats.skip++; continue; }
    const r = checkName(name, {code});
    const item = {path: f.path, dir: parts.slice(0, -1).join('/'), name, ok: r.ok, errs: r.errs, parsed: r.parsed, size: f.size || 0};
    if (!r.ok) item.suggest = suggestName(name, {code});
    out.files.push(item);
    r.ok ? out.stats.ok++ : out.stats.bad++;
  }
  out.folders = [...seenFolders.values()];
  // nhiều phiên bản của cùng tài liệu trong một thư mục
  const groups = {};
  out.files.filter(f => f.parsed).forEach(f => { const k = f.dir + '|' + f.parsed.code + '_' + (f.parsed.typeCode || '') + '_' + f.parsed.title; (groups[k] = groups[k] || []).push(f); });
  out.multi = Object.values(groups).filter(g => g.length > 1).map(g => g.sort((a, b) => verCmp(b.parsed.version, a.parsed.version)));
  return out;
}
function verCmp(a, b) { const p = parseVer(a), q = parseVer(b); return p[0] - q[0] || p[1] - q[1]; }

/* ---------- mã tài liệu ---------- */
const pad2 = n => String(n).padStart(2, '0');
// docs: các tài liệu đã có trong sổ [{docCode, type, parent}]
function nextDocCode(o, docs) {
  docs = docs || [];
  const t = TYPES.find(x => x.k === o.type); if (!t || !t.code) return '';
  const bb = t.fixed || cleanCode(o.code);
  if (!t.child) {
    const re = new RegExp('^' + bb + '-' + t.code + '-(\\d+)$');
    const used = docs.map(d => re.exec(d.docCode || '')).filter(Boolean).map(m => +m[1]);
    return bb + '-' + t.code + '-' + pad2(used.length ? Math.max(...used) + 1 : 1);
  }
  const pm = /^([A-Z0-9]+)-(?:PC|PD)-(\d+)$/.exec(o.parent || '');
  if (!pm) return '';
  const pre = pm[1] + '-' + pm[2] + '-' + t.code + '-';
  const used = docs.map(d => (d.docCode || '').startsWith(pre) ? +d.docCode.slice(pre.length) : NaN).filter(n => !isNaN(n));
  return pre + pad2(used.length ? Math.max(...used) + 1 : 1);
}
function parentOptions(docs) { return (docs || []).filter(d => /^[A-Z0-9]+-(PC|PD)-\d+$/.test(d.docCode || '')); }

/* ---------- script đổi tên ---------- */
function renameScript(items, os) {
  // items: [{dir (tương đối, không gồm thư mục gốc), from, to}]
  const q1 = s => "'" + s.replace(/'/g, "''") + "'";
  const qb = s => "'" + s.replace(/'/g, "'\\''") + "'";
  if (os === 'win') {
    return ['# Chạy trong PowerShell, đứng tại thư mục GỐC của dự án. Xem lại danh sách trước khi chạy.',
      '$ErrorActionPreference = "Stop"']
      .concat(items.map(i => 'Rename-Item -LiteralPath ' + q1((i.dir ? i.dir + '\\' : '') + i.from).replace(/\//g, '\\') + ' -NewName ' + q1(i.to)))
      .concat(['Write-Host "Đã đổi tên ' + items.length + ' file."']).join('\r\n');
  }
  return ['#!/bin/bash', '# Chạy trong Terminal, đứng tại thư mục GỐC của dự án. Xem lại danh sách trước khi chạy.', 'set -e']
    .concat(items.map(i => 'mv -n ' + qb((i.dir ? i.dir + '/' : '') + i.from) + ' ' + qb((i.dir ? i.dir + '/' : '') + i.to)))
    .concat(['echo "Đã đổi tên ' + items.length + ' file."']).join('\n');
}

const API = {DEPTS, TYPES, TYPE_CODES, LEVELS, stripVN, toPascal, codeFromFolder, cleanCode, parseVer, fmtVer, bump, splitExt, buildName, checkName, suggestName, checkFolder, scanTree, nextDocCode, parentOptions, renameScript, verCmp};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HoSo = API;
})(typeof window !== 'undefined' ? window : globalThis);
