/* Lõi kiểm tra & sửa thể thức văn bản theo NĐ 30/2020/NĐ-CP và HD 05-HD/VPTW (2026).
   Chạy được trong trình duyệt (DOMParser/XMLSerializer/JSZip toàn cục) và trong Node (truyền env). */
(function (root) {
'use strict';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const MM = 56.6929; // twips / mm

/* ---------------- BỘ QUY TẮC ---------------- */
const ND30_TYPES = {'NGHỊ QUYẾT':'NQ','QUYẾT ĐỊNH':'QĐ','CHỈ THỊ':'CT','QUY CHẾ':'QC','QUY ĐỊNH':'QyĐ','THÔNG CÁO':'TC','THÔNG BÁO':'TB','HƯỚNG DẪN':'HD','CHƯƠNG TRÌNH':'CTr','KẾ HOẠCH':'KH','PHƯƠNG ÁN':'PA','ĐỀ ÁN':'ĐA','DỰ ÁN':'DA','BÁO CÁO':'BC','BIÊN BẢN':'BB','TỜ TRÌNH':'TTr','HỢP ĐỒNG':'HĐ','CÔNG ĐIỆN':'CĐ','BẢN GHI NHỚ':'BGN','BẢN THỎA THUẬN':'BTT','GIẤY ỦY QUYỀN':'GUQ','GIẤY MỜI':'GM','GIẤY GIỚI THIỆU':'GGT','GIẤY NGHỈ PHÉP':'GNP','PHIẾU GỬI':'PG','PHIẾU CHUYỂN':'PC','PHIẾU BÁO':'PB'};
const HD05_TYPES = {'NGHỊ QUYẾT':'NQ','CHỈ THỊ':'CT','KẾT LUẬN':'KL','QUY CHẾ':'QC','BÁO CÁO':'BC','QUYẾT ĐỊNH':'QĐ','QUY ĐỊNH':'QĐ','CHƯƠNG TRÌNH':'CTr','THÔNG TRI':'TT','TỜ TRÌNH':'TTr'};
const HD05_EXTRA_NAMES = ['KẾ HOẠCH','THÔNG BÁO','HƯỚNG DẪN','BIÊN BẢN','ĐỀ ÁN','LỜI KÊU GỌI','TUYÊN BỐ','QUY ĐỊNH','ĐIỆN'];

// size: [min,max] pt; b/i/u: true/false/undefined(không xét); caps: true = phải in hoa
const RULES = {
  nd30: {
    name: 'Nghị định 30/2020/NĐ-CP', short: 'NĐ 30/2020', ref: 'NĐ 30/2020, Phụ lục I',
    margins: {top:[20,25], bottom:[20,25], left:[30,35], right:[15,20]},
    el: {
      qh:   {label:'Quốc hiệu', size:[12,13], b:true, i:false, caps:true},
      tn:   {label:'Tiêu ngữ', size:[13,14], b:true, i:false},
      cqcq: {label:'Tên cơ quan chủ quản', size:[12,13], b:false, i:false, caps:true},
      cqbh: {label:'Tên cơ quan ban hành', size:[12,13], b:true, i:false, caps:true},
      so:   {label:'Số, ký hiệu', size:[13,13], b:false, i:false},
      ng:   {label:'Địa danh, ngày tháng', size:[13,14], b:false, i:true},
      tl:   {label:'Tên loại văn bản', size:[13,14], b:true, i:false, caps:true},
      ty:   {label:'Trích yếu nội dung', size:[13,14], b:true, i:false},
      vv:   {label:'Trích yếu công văn (V/v)', size:[12,13], b:false, i:false},
      cc:   {label:'Căn cứ ban hành', size:[13,14], i:true},
      kg:   {label:'Kính gửi', size:[13,14], i:false},
      dieu: {label:'Điều', size:[13,14], b:true, i:false},
      chuong:{label:'Phần/Chương/Mục', size:[13,14], b:true, i:false},
      body: {label:'Nội dung', size:[13,14], i:undefined},
      qhan: {label:'Quyền hạn người ký', size:[13,14], b:true, i:false, caps:true},
      cv:   {label:'Chức vụ người ký', size:[13,14], b:true, i:false, caps:true},
      ht:   {label:'Họ tên người ký', size:[13,14], b:true, i:false},
      nn:   {label:'"Nơi nhận:"', size:[12,12], b:true, i:true},
      nnl:  {label:'Danh sách nơi nhận', size:[11,11], b:false, i:false},
      page: {label:'Số trang', size:[13,14]}
    },
    indent: [[567,40],[720,40]], spaceMin: 120,
    line: {mode:'auto', min:240, max:360},
    signPrefix: /^(TM\.|KT\.|TL\.|TUQ\.|Q\.)\s*/,
    wrongPrefix: /^(T\/M|K\/T|T\/L|T\/UQ)\b/,
    types: ND30_TYPES, names: Object.keys(ND30_TYPES)
  },
  hd05: {
    name: 'Hướng dẫn 05-HD/VPTW (27/5/2026)', short: 'HD 05-HD/VPTW', ref: 'HD 05-HD/VPTW',
    margins: {top:[20,20], bottom:[20,20], left:[30,30], right:[15,15]},
    el: {
      td:   {label:'Tiêu đề "ĐẢNG CỘNG SẢN VIỆT NAM"', size:[15,15], b:true, i:false, caps:true},
      cqcq: {label:'Tên cơ quan cấp trên', size:[14,14], b:false, i:false, caps:true},
      cqbh: {label:'Tên cơ quan ban hành', size:[14,14], b:true, i:false, caps:true},
      so:   {label:'Số, ký hiệu', size:[14,14], b:false, i:false},
      ng:   {label:'Địa danh, ngày tháng', size:[14,14], b:false, i:true},
      tl:   {label:'Tên loại văn bản', size:[15,16], b:true, i:false, caps:true},
      ty:   {label:'Trích yếu nội dung', size:[14,15], b:true, i:false},
      vv:   {label:'Trích yếu công văn', size:[12,12], b:false, i:true},
      kg:   {label:'Kính gửi / Kính trình', size:[14,14], i:true},
      dieu: {label:'Điều', size:[14,15], b:true, i:false},
      chuong:{label:'Phần/Chương/Mục', size:[14,15], b:true, i:false},
      body: {label:'Nội dung', size:[14,15], i:undefined},
      qhan: {label:'Quyền hạn người ký', size:[14,14], b:true, i:false, caps:true},
      cv:   {label:'Chức vụ người ký', size:[14,14], b:false, i:false, caps:true},
      ht:   {label:'Họ tên người ký', size:[14,14], b:true, i:false},
      nn:   {label:'"Nơi nhận:"', size:[14,14], b:false, i:false, u:true},
      nnl:  {label:'Danh sách nơi nhận', size:[12,12], b:false, i:false},
      page: {label:'Số trang', size:[14,14]}
    },
    indent: [[567,60]], spaceMin: 120,
    line: {mode:'exact', min:360, max:440, fix:400},
    signPrefix: /^(T\/M|K\/T|T\/L|T\/UQ)\b\s*/,
    wrongPrefix: /^(TM\.|KT\.|TL\.|TUQ\.)\s/,
    types: HD05_TYPES, names: Object.keys(HD05_TYPES).concat(HD05_EXTRA_NAMES)
  }
};

/* ---------------- TIỆN ÍCH ---------------- */
const norm = s => (s || '').normalize('NFC').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const fold = s => norm(s).toUpperCase().replace(/OÀ/g,'ÒA').replace(/OÁ/g,'ÓA').replace(/OẢ/g,'ỎA').replace(/OÃ/g,'ÕA').replace(/OẠ/g,'ỌA').replace(/UỲ/g,'ỦY').replace(/UỶ/g,'ỦY').replace(/UÝ/g,'ÚY');
const PH = /«[^»]*»|\{\{?[^}]*\}?\}|\$\{[^}]*\}|<<[^>]*>>|\[[^\]]*\]|…+|\.{2,}/g;
const stripPH = s => s.replace(PH, ' ');
function isUpper(s) {
  const t = stripPH(s).replace(/[^A-Za-zÀ-ỹĐđ]/g, '');
  return t.length > 0 && t === t.toLocaleUpperCase('vi');
}
const QH_RE = /^CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM$/;
const TD_RE = /^ĐẢNG CỘNG SẢN VIỆT NAM$/;
const TN_RE = /^Độc lập\s*[-–—‒]\s*Tự do\s*[-–—‒]\s*Hạnh phúc$/i;
const SO_RE = /^Số\s*[:.]?\s*/;
const NG_RE = /^([^,]{2,60}),\s*ngày\s+(\S+)\s+tháng\s+(\S+)\s+năm\s+(\S+)/;
const HOCHAM = /^(GS|PGS|TS|ThS|KS|BS|CN|Tiến sĩ|Thạc sĩ|Giáo sư|Đại tá|Thượng tá|Trung tá|Thiếu tá|Đại úy|Luật sư|LS)(?=[\s.]|$)\.?/i;

/* ---------------- ĐỌC DOCX ---------------- */
function q(el, name) { const out = []; if (!el) return out; const l = el.getElementsByTagName(name); for (let i = 0; i < l.length; i++) out.push(l[i]); return out; }
function kids(el, name) { const out = []; if (!el) return out; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!name || c.nodeName === name)) out.push(c); return out; }
function kid(el, name) { if (!el) return null; for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.nodeName === name) return c; return null; }
const att = (el, n) => el ? el.getAttribute('w:' + n) : null;
function onOff(el) { if (!el) return undefined; const v = att(el, 'val'); return !(v === '0' || v === 'false' || v === 'off' || v === 'none'); }

const RPR_ORDER = ['w:rStyle','w:rFonts','w:b','w:bCs','w:i','w:iCs','w:caps','w:smallCaps','w:strike','w:dstrike','w:outline','w:shadow','w:emboss','w:imprint','w:noProof','w:snapToGrid','w:vanish','w:webHidden','w:color','w:spacing','w:w','w:kern','w:position','w:sz','w:szCs','w:highlight','w:u','w:effect','w:bdr','w:shd','w:fitText','w:vertAlign','w:rtl','w:cs','w:em','w:lang','w:eastAsianLayout','w:specVanish','w:oMath'];
const PPR_ORDER = ['w:pStyle','w:keepNext','w:keepLines','w:pageBreakBefore','w:framePr','w:widowControl','w:numPr','w:suppressLineNumbers','w:pBdr','w:shd','w:tabs','w:suppressAutoHyphens','w:kinsoku','w:wordWrap','w:overflowPunct','w:topLinePunct','w:autoSpaceDE','w:autoSpaceDN','w:bidi','w:adjustRightInd','w:snapToGrid','w:spacing','w:ind','w:contextualSpacing','w:mirrorIndents','w:suppressOverlap','w:jc','w:textDirection','w:textAlignment','w:textboxTightWrap','w:outlineLvl','w:divId','w:cnfStyle','w:rPr','w:sectPr','w:pPrChange'];
const SECT_ORDER = ['w:headerReference','w:footerReference','w:footnotePr','w:endnotePr','w:type','w:pgSz','w:pgMar','w:paperSrc','w:pgBorders','w:lnNumType','w:pgNumType','w:cols','w:formProt','w:vAlign','w:noEndnote','w:titlePg','w:textDirection','w:bidi','w:rtlGutter','w:docGrid','w:printerSettings','w:sectPrChange'];

function ensure(parent, name, order, first) {
  let el = kid(parent, name);
  if (el) return el;
  el = parent.ownerDocument.createElementNS(W, name);
  const idx = order.indexOf(name);
  let ref = null;
  for (let c = parent.firstChild; c; c = c.nextSibling) {
    if (c.nodeType !== 1) continue;
    const j = order.indexOf(c.nodeName);
    if (j > idx) { ref = c; break; }
  }
  parent.insertBefore(el, ref);
  return el;
}
function removeKid(parent, name) { const k = kid(parent, name); if (k) parent.removeChild(k); }
function setW(el, n, v) { el.setAttributeNS(W, 'w:' + n, String(v)); }
function rPrOf(r) { return ensure(r, 'w:rPr', ['w:rPr', 'w:t'], true); }
function pPrOf(p) {
  let el = kid(p, 'w:pPr');
  if (!el) { el = p.ownerDocument.createElementNS(W, 'w:pPr'); p.insertBefore(el, p.firstChild); }
  return el;
}

function readRPr(rPr, o) {
  if (!rPr) return o;
  const f = kid(rPr, 'w:rFonts');
  if (f) { const a = att(f, 'ascii') || att(f, 'hAnsi'); const th = att(f, 'asciiTheme') || att(f, 'hAnsiTheme'); if (a) o.font = a; else if (th) o.font = '@' + th; }
  const sz = kid(rPr, 'w:sz'); if (sz) o.sz = +att(sz, 'val') / 2;
  for (const k of ['b','i','caps']) { const e = kid(rPr, 'w:' + k); if (e) o[k] = onOff(e); }
  const u = kid(rPr, 'w:u'); if (u) o.u = (att(u, 'val') || 'single') !== 'none';
  const c = kid(rPr, 'w:color'); if (c) o.color = (att(c, 'val') || 'auto');
  return o;
}
function readPPr(pPr, o) {
  if (!pPr) return o;
  const jc = kid(pPr, 'w:jc'); if (jc) o.jc = att(jc, 'val');
  const ind = kid(pPr, 'w:ind');
  if (ind) { if (att(ind, 'firstLine') != null) { o.first = +att(ind, 'firstLine'); o.hang = 0; } if (att(ind, 'hanging') != null) { o.hang = +att(ind, 'hanging'); o.first = 0; } }
  const sp = kid(pPr, 'w:spacing');
  if (sp) { for (const k of ['before','after','line']) if (att(sp, k) != null) o[k] = +att(sp, k); if (att(sp, 'lineRule')) o.lineRule = att(sp, 'lineRule'); else if (att(sp, 'line') != null) o.lineRule = 'auto'; }
  if (kid(pPr, 'w:numPr')) o.num = true;
  return o;
}

class Styles {
  constructor(doc, theme) {
    this.map = {}; this.defR = {sz: 10}; this.defP = {before:0, after:0, line:240, lineRule:'auto', jc:'left'}; this.defPara = null; this.defChar = null;
    this.theme = theme || {};
    if (!doc) return;
    const dd = q(doc, 'w:docDefaults')[0];
    if (dd) { readRPr(q(dd, 'w:rPr')[0], this.defR); readPPr(q(dd, 'w:pPr')[0], this.defP); }
    for (const s of q(doc, 'w:style')) {
      const id = att(s, 'styleId'); const type = att(s, 'type');
      this.map[id] = {el: s, type, based: att(kid(s, 'w:basedOn'), 'val')};
      if (att(s, 'default') === '1' && type === 'paragraph') this.defPara = id;
    }
  }
  chain(id) { const out = []; let g = 0; while (id && this.map[id] && g++ < 20) { out.unshift(this.map[id].el); id = this.map[id].based; } return out; }
  runProps(p, r) {
    const o = Object.assign({}, this.defR);
    const pPr = kid(p, 'w:pPr');
    const ps = att(kid(pPr, 'w:pStyle'), 'val') || this.defPara;
    for (const s of this.chain(ps)) readRPr(kid(s, 'w:rPr'), o);
    const rPr = kid(r, 'w:rPr');
    const rs = att(kid(rPr, 'w:rStyle'), 'val');
    if (rs) for (const s of this.chain(rs)) readRPr(kid(s, 'w:rPr'), o);
    readRPr(rPr, o);
    if (o.font && o.font[0] === '@') o.font = /major/i.test(o.font) ? (this.theme.major || 'Theme') : (this.theme.minor || 'Theme');
    return o;
  }
  paraProps(p) {
    const o = Object.assign({}, this.defP);
    const pPr = kid(p, 'w:pPr');
    const ps = att(kid(pPr, 'w:pStyle'), 'val') || this.defPara;
    for (const s of this.chain(ps)) readPPr(kid(s, 'w:pPr'), o);
    readPPr(pPr, o);
    return o;
  }
}

function textNodes(p) {
  // w:t trong các run thuộc trực tiếp đoạn (kể cả trong hyperlink, smartTag, ins)
  const out = [];
  for (const r of q(p, 'w:r')) {
    if (r.parentNode && r.parentNode.nodeName === 'w:del') continue;
    for (const t of kids(r, 'w:t')) out.push({t, r});
  }
  return out;
}
function paraText(p) { return textNodes(p).map(x => x.t.textContent).join(''); }

// thay thế văn bản giữ nguyên định dạng run
function spliceText(p, start, end, str) {
  const nodes = textNodes(p); let pos = 0; let done = false;
  for (const {t} of nodes) {
    const s = t.textContent, a = pos, b = pos + s.length; pos = b;
    if (b <= start || a >= end) { if (a >= end && !done) {} continue; }
    const ls = Math.max(start - a, 0), le = Math.min(end - a, s.length);
    t.textContent = s.slice(0, ls) + (done ? '' : str) + s.slice(le);
    t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    done = true;
  }
  if (!done && nodes.length && start === pos) { const t = nodes[nodes.length - 1].t; t.textContent += str; done = true; }
  return done;
}
function replaceRe(p, re, fn) {
  const txt = paraText(p); const m = re.exec(txt); if (!m) return false;
  const rep = fn(m); if (rep == null || rep === m[0]) return false;
  return spliceText(p, m.index, m.index + m[0].length, rep);
}

const DOCX_AD = {
  run: (b, r, o) => setRun(r.r, o),
  para: (b, o) => setPara(b.p, o),
  replace: (b, re, fn) => replaceRe(b.p, re, fn)
};

/* ---------------- KHỐI (block) ---------------- */
function collectBlocks(body, styles) {
  const blocks = [];
  let tblId = 0;
  function walk(node, ctx) {
    for (let c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType !== 1) continue;
      if (c.nodeName === 'w:p') blocks.push(makeBlock(c, ctx, styles));
      else if (c.nodeName === 'w:tbl') {
        const id = ++tblId; const rows = kids(c, 'w:tr');
        rows.forEach((tr, ri) => { const cells = kids(tr, 'w:tc'); cells.forEach((tc, ci) => walk(tc, {tbl: id, tblEl: c, row: ri, cell: ci, ncell: cells.length, depth: (ctx ? ctx.depth : 0) + 1})); });
      } else if (c.nodeName === 'w:sdt') { const sc = kid(c, 'w:sdtContent'); if (sc) walk(sc, ctx); }
      else if (c.nodeName === 'w:customXml') walk(c, ctx);
    }
  }
  walk(body, null);
  blocks.forEach((b, i) => b.idx = i);
  return blocks;
}
function makeBlock(p, ctx, styles) {
  const nodes = textNodes(p);
  const runs = []; const seen = new Set();
  for (const {r, t} of nodes) {
    const tx = t.textContent; if (!tx.trim()) continue;
    if (!seen.has(r)) { seen.add(r); runs.push({r, len: 0, pr: styles.runProps(p, r)}); }
    runs.find(x => x.r === r).len += tx.length;
  }
  const raw = nodes.map(x => x.t.textContent).join('');
  const pp = styles.paraProps(p);
  const col = ctx && ctx.ncell >= 2 ? (ctx.cell === 0 ? 'L' : (ctx.cell === ctx.ncell - 1 ? 'R' : 'M')) : null;
  return {kind: 'docx', p, raw, text: norm(raw), runs, pp, ctx, col, tbl: ctx ? ctx.tbl : 0, ad: DOCX_AD};
}
function summarize(b) {
  const tot = b.runs.reduce((s, r) => s + r.len, 0) || 1;
  const share = f => b.runs.filter(f).reduce((s, r) => s + r.len, 0) / tot;
  const sizes = [...new Set(b.runs.map(r => r.pr.sz))];
  return {
    sizes, b: share(r => r.pr.b) , i: share(r => r.pr.i), u: share(r => r.pr.u), caps: share(r => r.pr.caps),
    fonts: [...new Set(b.runs.map(r => r.pr.font || '?'))]
  };
}

/* ---------------- PHÂN LOẠI ---------------- */
function classify(blocks, rs, regime) {
  const role = new Array(blocks.length).fill(null);
  const T = i => blocks[i].text;
  const F = i => fold(blocks[i].text);
  const nonEmpty = i => !!blocks[i].text;
  const find = (pred, from = 0, to = blocks.length) => { for (let i = from; i < to; i++) if (nonEmpty(i) && pred(i)) return i; return -1; };

  const merged = re => { for (let i = 0; i < Math.min(blocks.length, 40); i++) { if (!nonEmpty(i)) continue; if (re.test(F(i))) return [i]; const j = i + 1; if (j < blocks.length && blocks[j].col === blocks[i].col && re.test(F(i) + ' ' + F(j))) return [i, j]; } return []; };
  const mQH = merged(QH_RE), mTD = merged(TD_RE);
  const iQH = mQH.length ? mQH[0] : -1;
  const iTD = mTD.length ? mTD[0] : -1;
  if (mQH[1] != null) role[mQH[1]] = 'qh';
  if (mTD[1] != null) role[mTD[1]] = 'td';
  const iTN = find(i => TN_RE.test(T(i)));
  const iSO = find(i => SO_RE.test(T(i)) && /\d|[«{\[<]|\.\.|…|\/|-/.test(T(i)) && T(i).length < 60);
  const iNG = find(i => NG_RE.test(T(i)));
  if (iQH >= 0) role[iQH] = 'qh';
  if (iTD >= 0) role[iTD] = 'td';
  if (iTN >= 0) role[iTN] = 'tn';
  if (iSO >= 0) role[iSO] = 'so';
  if (iNG >= 0) role[iNG] = 'ng';
  const headEnd = Math.max(iQH, iTD, iTN, iSO, iNG);

  // tên cơ quan: in hoa, cột trái (hoặc trước "Số"), trước Số
  const orgIdx = [];
  const orgLimit = iSO >= 0 ? iSO : (headEnd >= 0 ? headEnd : -1);
  for (let i = 0; i < orgLimit; i++) {
    if (!nonEmpty(i) || role[i]) continue;
    if (T(i) === '*' || /^[-_—–\s]+$/.test(T(i))) continue;
    if (blocks[i].col === 'R') continue;
    if (isUpper(T(i))) orgIdx.push(i);
  }
  if (orgIdx.length) {
    const firstBold = summarize(blocks[orgIdx[0]]).b > 0.5;
    if (orgIdx.length >= 2 && !firstBold) { role[orgIdx[0]] = 'cqcq'; orgIdx.slice(1).forEach(i => role[i] = 'cqbh'); }
    else orgIdx.forEach(i => role[i] = 'cqbh');
  }

  // tên loại + trích yếu
  let iTL = -1, iTY = -1, iVV = -1;
  const after = Math.max(headEnd, 0);
  iTL = find(i => !role[i] && rs.names.includes(F(i).replace(/[:.]$/, '')) , after);
  if (iTL < 0) iTL = find(i => !role[i] && rs.names.some(n => F(i).startsWith(n + ' ')) && isUpper(T(i)) && T(i).length < 60, after, Math.min(blocks.length, after + 6));
  if (iTL >= 0) {
    role[iTL] = 'tl';
    const j = find(i => !role[i], iTL + 1, Math.min(blocks.length, iTL + 4));
    if (j >= 0 && !/^(Căn cứ|Kính gửi|Kính trình|Điều\s+\d|Chương|Phần|I\.|1\.)/i.test(T(j)) && !/^[-–—_*]+$/.test(T(j)) && T(j).length < 250) { role[j] = 'ty'; iTY = j; }
  }
  iVV = find(i => !role[i] && (/^V\/v\b/i.test(T(i)) || (regime === 'hd05' && /^(về việc)\b/i.test(T(i)) && blocks[i].col !== null)), 0, Math.min(blocks.length, Math.max(headEnd, 0) + 8));
  if (iVV >= 0) role[iVV] = 'vv';

  // nơi nhận
  const iNN = find(i => /^Nơi nhận\s*:?$/i.test(T(i)) || /^Nơi nhận\s*:/i.test(T(i)));
  const nnList = [];
  if (iNN >= 0) {
    role[iNN] = 'nn';
    const b0 = blocks[iNN];
    for (let i = iNN + 1; i < blocks.length; i++) {
      const b = blocks[i];
      if (b0.tbl) { if (b.tbl !== b0.tbl || b.col !== b0.col || (b.ctx && b.ctx.row !== b0.ctx.row)) { if (b.tbl === b0.tbl) continue; else break; } }
      else if (b.col) break;
      if (!b.text) { if (!b0.tbl && nnList.length) break; continue; }
      if (!b0.tbl && !/^[-–+•]/.test(b.text) && !/^Lưu/i.test(b.text)) break;
      role[i] = 'nnl'; nnList.push(i);
    }
  }
  // khối chữ ký
  const sig = [];
  let sigStart = -1;
  if (iNN >= 0 && blocks[iNN].tbl) {
    const b0 = blocks[iNN];
    blocks.forEach((b, i) => { if (b.tbl === b0.tbl && b.ctx.row === b0.ctx.row && b.ctx.cell !== b0.ctx.cell && b.text) sig.push(i); });
  }
  if (!sig.length) {
    const iQ = find(i => !role[i] && (rs.signPrefix.test(T(i)) || rs.wrongPrefix.test(T(i))), Math.max(after, 0));
    if (iQ >= 0) {
      const b0 = blocks[iQ];
      for (let i = iQ; i < blocks.length && sig.length < 8; i++) {
        const b = blocks[i]; if (role[i] === 'nn' || role[i] === 'nnl') { if (!b0.tbl) break; else continue; }
        if (b0.tbl && (b.tbl !== b0.tbl || b.ctx.cell !== b0.ctx.cell)) continue;
        if (b.text) sig.push(i);
      }
    }
  }
  if (sig.length) {
    sigStart = sig[0];
    const last = sig[sig.length - 1];
    sig.forEach(i => {
      const t = T(i);
      if (rs.signPrefix.test(t) || rs.wrongPrefix.test(t)) role[i] = 'qhan';
      else if (i === last && !isUpper(t)) role[i] = 'ht';
      else if (isUpper(t)) role[i] = 'cv';
      else role[i] = 'sigx';
    });
  }

  // các yếu tố nội dung
  const bodyStart = Math.max(headEnd, iTL, iTY, iVV) + 1;
  let bodyEnd = blocks.length;
  [iNN, sigStart].forEach(x => { if (x >= 0 && x >= bodyStart) bodyEnd = Math.min(bodyEnd, x); });
  if (iNN >= 0 && blocks[iNN].tbl) { const t = blocks[iNN].tbl; const f = blocks.findIndex(b => b.tbl === t); if (f >= bodyStart) bodyEnd = Math.min(bodyEnd, f); }
  const headTbls = new Set(); [iQH, iTD, iTN, iSO, iNG].forEach(i => { if (i >= 0 && blocks[i].tbl) headTbls.add(blocks[i].tbl); });
  for (let i = bodyStart; i < bodyEnd; i++) {
    if (!nonEmpty(i) || role[i]) continue;
    const b = blocks[i], t = T(i);
    if (b.tbl && headTbls.has(b.tbl)) continue;
    if (/^[-–—_*\s]+$/.test(t)) { role[i] = 'line'; continue; }
    if (/^Căn cứ(?=\s|$)/.test(t)) role[i] = regime === 'nd30' ? 'cc' : 'body';
    else if (/^(Kính gửi|Kính trình)\b/i.test(t)) role[i] = 'kg';
    else if (/^Điều\s+\d+\s*\./.test(t)) role[i] = 'dieu';
    else if (/^(Phần|Chương|Mục|Tiểu mục)\s+([IVXLC]+|\d+|thứ)/i.test(t) || (isUpper(t) && t.length < 120 && blocks[i].pp.jc === 'center')) role[i] = 'chuong';
    else role[i] = b.tbl ? 'tbl' : 'body';
  }
  return {role, idx: {iQH, iTD, iTN, iSO, iNG, iTL, iTY, iVV, iNN, sig, bodyStart, bodyEnd}};
}

function detectRegime(blocks) {
  const t = blocks.slice(0, 40).map(b => fold(b.text));
  if (t.some(x => TD_RE.test(x))) return 'hd05';
  if (t.some(x => QH_RE.test(x))) return 'nd30';
  return null;
}

/* ---------------- KIỂM TRA ---------------- */
function Reporter(rs) {
  const list = [];
  const keyMap = {};
  return {
    list,
    add(sev, el, msg, cur, req, fixed, sample, bi) {
      const k = el + '|' + msg;
      if (keyMap[k]) { keyMap[k].count++; if (fixed) keyMap[k].fixed = true; if (bi != null) keyMap[k].bis.push(bi); return; }
      const it = {sev, el, msg, cur: cur == null ? '' : String(cur), req: req == null ? '' : String(req), ref: rs.ref, fixed: !!fixed, count: 1, sample: sample ? sample.slice(0, 80) : '', bi: bi == null ? null : bi, bis: bi == null ? [] : [bi]};
      keyMap[k] = it; list.push(it);
    }
  };
}
const fmtSizes = s => s.map(x => (x == null ? '?' : x) + 'pt').join(', ');
const range = r => r[0] === r[1] ? r[0] + 'pt' : r[0] + '–' + r[1] + 'pt';

function checkElement(b, rule, rep, fix0, elKey) {
  if (!b.runs.length) return;
  const fix = !!(fix0 && b.ad);
  const s = summarize(b);
  const name = rule.label;
  // cỡ chữ
  const bad = b.runs.filter(r => r.pr.sz < rule.size[0] || r.pr.sz > rule.size[1]);
  if (bad.length) {
    if (fix && b.ad) for (const r of bad) b.ad.run(b, r, {sz: r.pr.sz < rule.size[0] ? rule.size[0] : rule.size[1]});
    rep.add('error', name, 'Cỡ chữ sai', fmtSizes(s.sizes), range(rule.size), fix, b.text, b.idx);
  }
  for (const [k, lab] of [['b', 'đậm'], ['i', 'nghiêng'], ['u', 'gạch chân']]) {
    if (rule[k] === undefined || (k === 'u' && b.kind === 'pdf')) continue;
    const want = rule[k];
    const badR = b.runs.filter(r => !!r.pr[k] !== want);
    if (badR.length) {
      if (fix && b.ad) for (const r of badR) b.ad.run(b, r, {[k]: want});
      rep.add('error', name, want ? 'Thiếu kiểu ' + lab : 'Không được ' + lab, want ? 'không ' + lab : lab, want ? lab : 'không ' + lab, fix, b.text, b.idx);
    }
  }
  if (rule.caps && !(isUpper(b.text) || s.caps > 0.9)) rep.add('error', name, 'Phải viết in hoa', 'chữ thường', 'IN HOA', false, b.text, b.idx);
}

function setRun(r, o) {
  const rPr = rPrOf(r);
  if (o.sz != null) { setW(ensure(rPr, 'w:sz', RPR_ORDER), 'val', Math.round(o.sz * 2)); setW(ensure(rPr, 'w:szCs', RPR_ORDER), 'val', Math.round(o.sz * 2)); }
  for (const k of ['b', 'i']) if (o[k] != null) {
    const e = ensure(rPr, 'w:' + k, RPR_ORDER); if (o[k]) e.removeAttributeNS ? (e.removeAttribute('w:val')) : 0; else setW(e, 'val', '0');
    const e2 = ensure(rPr, 'w:' + k + 'Cs', RPR_ORDER); if (o[k]) e2.removeAttribute('w:val'); else setW(e2, 'val', '0');
  }
  if (o.u != null) { const e = ensure(rPr, 'w:u', RPR_ORDER); setW(e, 'val', o.u ? 'single' : 'none'); }
  if (o.font) { const f = ensure(rPr, 'w:rFonts', RPR_ORDER); for (const a of ['asciiTheme','hAnsiTheme','cstheme','eastAsiaTheme']) f.removeAttribute('w:' + a); for (const a of ['ascii','hAnsi','cs']) setW(f, a, o.font); }
  if (o.color) setW(ensure(rPr, 'w:color', RPR_ORDER), 'val', o.color);
}
function setPara(p, o) {
  const pPr = pPrOf(p);
  if (o.jc) setW(ensure(pPr, 'w:jc', PPR_ORDER), 'val', o.jc);
  if (o.first != null) { const ind = ensure(pPr, 'w:ind', PPR_ORDER); ind.removeAttribute('w:hanging'); ind.removeAttribute('w:firstLineChars'); ind.removeAttribute('w:hangingChars'); setW(ind, 'firstLine', o.first); }
  if (o.before != null || o.after != null || o.line != null) {
    const sp = ensure(pPr, 'w:spacing', PPR_ORDER);
    if (o.before != null) { setW(sp, 'before', o.before); sp.removeAttribute('w:beforeAutospacing'); sp.removeAttribute('w:beforeLines'); }
    if (o.after != null) { setW(sp, 'after', o.after); sp.removeAttribute('w:afterAutospacing'); sp.removeAttribute('w:afterLines'); }
    if (o.line != null) { setW(sp, 'line', o.line); setW(sp, 'lineRule', o.lineRule || 'auto'); }
  }
}

function checkBody(blocks, role, rs, rep, fix) {
  const rule = rs.el.body;
  for (let i = 0; i < blocks.length; i++) {
    const r = role[i]; if (!['body', 'cc', 'dieu', 'kg'].includes(r)) continue;
    const b = blocks[i]; if (!b.ad) continue;
    const pp = b.pp, lab = 'Nội dung';
    if (r === 'body' && b.text.length > 60) {
      if (pp.jc !== 'both' && pp.jc !== 'distribute' && pp.jc !== 'center') { if (fix) b.ad.para(b, {jc: 'both'}); rep.add('warn', lab, 'Chưa căn đều hai lề', pp.jc || 'left', 'Justify', fix, b.text, b.idx); }
    }
    if ((r === 'body' || r === 'dieu' || r === 'cc') && !pp.num && !(pp.hang > 0) && b.text.length > 40) {
      const f = pp.first || 0;
      const ok = rs.indent.some(([v, tol]) => Math.abs(f - v) <= tol);
      if (!ok) { if (fix) b.ad.para(b, {first: rs.indent[0][0]}); rep.add('warn', lab, 'Lùi đầu dòng chưa đúng', (f / MM / 10).toFixed(2) + ' cm', rs === RULES.nd30 ? '1 cm hoặc 1,27 cm' : 'khoảng 1 cm', fix, b.text, b.idx); }
    }
    const before = pp.before || 0, after = pp.after || 0;
    if (before + after < rs.spaceMin) { if (fix) b.ad.para(b, {after: rs.spaceMin - before}); rep.add('warn', lab, 'Khoảng cách giữa các đoạn < 6pt', ((before + after) / 20) + 'pt', '≥ 6pt', fix, b.text, b.idx); }
    const L = rs.line, rule2 = pp.lineRule || 'auto', ln = pp.line || 240;
    if (L.mode === 'auto') {
      const ok = rule2 === 'auto' ? (ln >= L.min - 5 && ln <= L.max + 5) : (ln >= 260 && ln <= 480);
      if (!ok) { const nl = rule2 === 'auto' && ln > L.max ? L.max : 240; if (fix) b.ad.para(b, {line: nl, lineRule: 'auto'}); rep.add('warn', lab, 'Giãn dòng ngoài khoảng cho phép', rule2 === 'auto' ? (ln / 240).toFixed(2) + ' lines' : (ln / 20) + 'pt (' + rule2 + ')', 'từ đơn (1.0) đến 1.5 lines', fix, b.text, b.idx); }
    } else {
      const ok = rule2 === 'exact' && ln >= L.min && ln <= L.max;
      if (!ok) { const nl = rule2 === 'exact' ? Math.min(Math.max(ln, L.min), L.max) : L.fix; if (fix) b.ad.para(b, {line: nl, lineRule: 'exact'}); rep.add('warn', lab, 'Giãn dòng phải "Exactly" 18–22pt', rule2 === 'auto' ? (ln / 240).toFixed(2) + ' lines' : (ln / 20) + 'pt (' + rule2 + ')', 'Exactly 18–22pt', fix, b.text, b.idx); }
    }
  }
}

function checkNumbers(blocks, role, idx, rs, regime, rep, fix) {
  // Số, ký hiệu
  if (idx.iSO >= 0) {
    const b = blocks[idx.iSO]; const t = b.text;
    if (regime === 'nd30') {
      if (!/^Số\s*:/.test(t)) { if (fix && b.ad) b.ad.replace(b, /^(\s*Số)\s*[.]?\s*/, m => m[1] + ': '); rep.add('error', 'Số, ký hiệu', 'Thiếu dấu hai chấm sau "Số"', t, 'Số: 05/QĐ-UBND', fix, t, b.idx); }
    } else if (/^Số\s*:/.test(t)) { if (fix && b.ad) b.ad.replace(b, /^(\s*Số)\s*:\s*/, m => m[1] + ' '); rep.add('warn', 'Số, ký hiệu', 'Văn bản Đảng ghi "Số 06-CT/TU", không có dấu hai chấm', t, 'Số 06-CT/TU', fix, t, b.idx); }
    const mm = /^Số\s*[:.]?\s*(\d+)(?=\s*[\/-])/.exec(t);
    if (mm && mm[1].length === 1) { if (fix && b.ad) b.ad.replace(b, /^(\s*Số\s*[:.]?\s*)(\d)(?=\s*[\/-])/, m => m[1] + '0' + m[2]); rep.add('error', 'Số, ký hiệu', 'Số nhỏ hơn 10 phải có số 0 phía trước', mm[1], '0' + mm[1], fix, t, b.idx); }
    const sym = t.replace(/^Số\s*[:.]?\s*/, '').replace(PH, '').trim();
    if (regime === 'nd30') {
      const parts = sym.split('/'); const after = parts.slice(1).join('/');
      if (after) {
        const toks = after.split('-').map(x => x.trim()).filter(Boolean);
        const mixedOK = ['QyĐ', 'CTr', 'TTr', 'TrS'];
        const lowerTok = toks.find(x => !mixedOK.includes(x) && x !== x.toLocaleUpperCase('vi') && /[a-zà-ỹđ]/.test(x));
        if (lowerTok) rep.add('warn', 'Số, ký hiệu', 'Ký hiệu nên viết in hoa', lowerTok, 'IN HOA (trừ QyĐ, CTr, TTr)', false, t, b.idx);
        if (/\s-|-\s/.test(after)) rep.add('warn', 'Số, ký hiệu', 'Gạch nối trong ký hiệu không có khoảng trắng', after, 'QĐ-UBND', false, t, b.idx);
        if (idx.iTL >= 0) {
          const tn = fold(blocks[idx.iTL].text).replace(/[:.]$/, ''); const ab = rs.types[tn];
          if (ab && toks[0] && toks[0] !== ab && !toks.includes(ab)) rep.add('warn', 'Số, ký hiệu', 'Chữ viết tắt tên loại không khớp tên loại văn bản', toks[0] + ' ↔ ' + tn, ab, false, t, b.idx);
        }
      }
    } else {
      const m2 = /^(\d+|[^\s\/-]+)\s*-\s*([^\/\s]+)\s*\/\s*(\S+)/.exec(sym);
      if (sym && !m2 && !/^\d+\s*-?\s*CV\//.test(sym)) rep.add('warn', 'Số, ký hiệu', 'Ký hiệu chưa đúng dạng số-tên loại/cơ quan', sym, '06-CT/TU', false, t, b.idx);
      if (m2 && idx.iTL >= 0) { const tn = fold(blocks[idx.iTL].text); const ab = rs.types[tn]; if (ab && m2[2] !== ab) rep.add('warn', 'Số, ký hiệu', 'Ký hiệu tên loại không khớp', m2[2] + ' ↔ ' + tn, ab, false, t, b.idx); }
    }
  }
  // ngày tháng
  if (idx.iNG >= 0) {
    const b = blocks[idx.iNG]; const t = b.text; const m = NG_RE.exec(t);
    if (m) {
      const d = m[2], mo = m[3];
      if (/^\d$/.test(d) && +d < 10) { if (fix && b.ad) b.ad.replace(b, /(ngày\s+)(\d)(?=\s+tháng)/, x => x[1] + '0' + x[2]); rep.add('error', 'Địa danh, ngày tháng', 'Ngày nhỏ hơn 10 phải có số 0 phía trước', d, '0' + d, fix, t, b.idx); }
      if (/^[12]$/.test(mo)) { if (fix && b.ad) b.ad.replace(b, /(tháng\s+)([12])(?=\s+năm)/, x => x[1] + '0' + x[2]); rep.add('error', 'Địa danh, ngày tháng', 'Tháng 1, 2 phải ghi 01, 02', mo, '0' + mo, fix, t, b.idx); }
      if (/^0[3-9]$/.test(mo)) { if (fix && b.ad) b.ad.replace(b, /(tháng\s+)0([3-9])(?=\s+năm)/, x => x[1] + x[2]); rep.add('warn', 'Địa danh, ngày tháng', 'Tháng từ 3 trở đi không thêm số 0', mo, mo.slice(1), fix, t, b.idx); }
      if (/^\d{1,2}[\/.]/.test(m[4])) rep.add('error', 'Địa danh, ngày tháng', 'Phải viết đủ "ngày … tháng … năm …"', t, 'Hà Nội, ngày 05 tháng 3 năm 2026', false, t, b.idx);
    }
  } else {
    const dm = blocks.slice(0, 30).find(b => /,\s*\d{1,2}\/\d{1,2}\/\d{4}/.test(b.text));
    if (dm) rep.add('error', 'Địa danh, ngày tháng', 'Ngày tháng viết dạng số dd/mm/yyyy', dm.text, 'Hà Nội, ngày 05 tháng 3 năm 2026', false, dm.text);
  }
  // tiêu ngữ
  if (regime === 'nd30' && idx.iTN >= 0) {
    const b = blocks[idx.iTN]; const t = b.text;
    if (!/^Độc lập - Tự do - Hạnh phúc$/.test(t)) {
      const fixable = /^Độc lập\s*[-–—‒]\s*Tự do\s*[-–—‒]\s*Hạnh phúc$/.test(t);
      if (fix && fixable && b.ad) b.ad.replace(b, /Độc lập\s*[-–—‒]\s*Tự do\s*[-–—‒]\s*Hạnh phúc/i, () => 'Độc lập - Tự do - Hạnh phúc');
      rep.add('error', 'Tiêu ngữ', 'Viết hoa chữ đầu mỗi cụm, gạch nối (-) có cách chữ', t, 'Độc lập - Tự do - Hạnh phúc', fix && fixable, t, b.idx);
    }
  }
}

function checkPresence(idx, role, blocks, rs, regime, rep) {
  const miss = (cond, el, req) => { if (cond) rep.add('warn', el, 'Không tìm thấy thành phần này', '—', req, false); };
  if (regime === 'nd30') { miss(idx.iQH < 0, 'Quốc hiệu', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'); miss(idx.iTN < 0, 'Tiêu ngữ', 'Độc lập - Tự do - Hạnh phúc'); }
  else miss(idx.iTD < 0, 'Tiêu đề', 'ĐẢNG CỘNG SẢN VIỆT NAM');
  miss(!role.includes('cqbh'), 'Tên cơ quan ban hành', 'in hoa, góc trái trang đầu');
  miss(idx.iSO < 0, 'Số, ký hiệu', regime === 'nd30' ? 'Số: 05/QĐ-UBND' : 'Số 06-CT/TU');
  miss(idx.iNG < 0, 'Địa danh, ngày tháng', 'Hà Nội, ngày 05 tháng 3 năm 2026');
  miss(idx.iTL < 0 && idx.iVV < 0, 'Tên loại / trích yếu', 'Tên loại + trích yếu, hoặc trích yếu công văn');
  miss(!role.includes('ht'), 'Họ tên người ký', 'dưới chữ ký');
  miss(idx.iNN < 0, 'Nơi nhận', '"Nơi nhận:" cuối văn bản');
  if (regime === 'hd05' && role.includes('cqbh')) {
    const last = role.lastIndexOf('cqbh');
    const star = blocks.slice(last + 1, last + 4).some(b => b.text === '*' || /^\*+$/.test(b.text));
    if (!star) rep.add('warn', 'Tên cơ quan ban hành', 'Thiếu dấu sao (*) dưới tên cơ quan', '—', '*', false);
  }
  if (regime === 'hd05' && idx.iTY >= 0) {
    const nx = blocks.slice(idx.iTY + 1, idx.iTY + 3).find(b => b.text);
    if (!nx || !/^-{3,}$/.test(nx.text.replace(/\s/g, ''))) rep.add('info', 'Trích yếu nội dung', 'Nên có 05 dấu gạch nối (-----) dưới trích yếu', nx ? nx.text.slice(0, 30) : '—', '-----', false);
  }
  if (idx.iNN >= 0) {
    const lst = blocks.filter((b, i) => role[i] === 'nnl').map(b => b.text);
    if (lst.length && !lst.some(t => /^[-–]?\s*Lưu\b/i.test(t))) rep.add('warn', 'Danh sách nơi nhận', 'Thiếu dòng "Lưu: VT, …"', '—', '- Lưu: VT, đơn vị soạn thảo', false);
  }
}

function checkSign(blocks, role, rs, regime, rep) {
  blocks.forEach((b, i) => {
    if (role[i] === 'qhan' && rs.wrongPrefix.test(b.text)) rep.add('error', 'Quyền hạn người ký', regime === 'nd30' ? 'Văn bản hành chính dùng TM., KT., TL., TUQ., Q.' : 'Văn bản Đảng dùng T/M, K/T, T/L', b.text.slice(0, 12), regime === 'nd30' ? 'TM. / KT. / TL.' : 'T/M / K/T / T/L', false, b.text, b.idx);
    if (role[i] === 'ht' && HOCHAM.test(b.text)) rep.add('error', 'Họ tên người ký', 'Không ghi học hàm, học vị, quân hàm trước họ tên', b.text, 'Chỉ họ và tên', false, b.text, b.idx);
  });
}

/* ---------------- TOÀN VĂN BẢN (docx) ---------------- */
function checkPage(doc, rs, rep, fix) {
  const sects = q(doc, 'w:sectPr');
  let pageDone = false;
  for (const s of sects) {
    const sz = kid(s, 'w:pgSz');
    const w = +att(sz, 'w') || 0, h = +att(sz, 'h') || 0, orient = att(sz, 'orient');
    const isA4 = (Math.abs(w - 11906) < 60 && Math.abs(h - 16838) < 60) || (Math.abs(h - 11906) < 60 && Math.abs(w - 16838) < 60);
    if (sz && !isA4) { if (fix) { const e = ensure(s, 'w:pgSz', SECT_ORDER); setW(e, 'w', orient === 'landscape' ? 16838 : 11906); setW(e, 'h', orient === 'landscape' ? 11906 : 16838); } rep.add('error', 'Khổ giấy', 'Không phải khổ A4', (w / MM).toFixed(0) + '×' + (h / MM).toFixed(0) + ' mm', 'A4 210×297 mm', fix); }
    if (orient === 'landscape') rep.add('info', 'Khổ giấy', 'Trang ngang — chỉ dùng khi có bảng biểu', 'ngang', 'dọc', false);
    const mg = kid(s, 'w:pgMar');
    if (mg) {
      const names = {top: 'trên', bottom: 'dưới', left: 'trái', right: 'phải'}; const fixTo = {top: 20, bottom: 20, left: 30, right: 15};
      for (const k of ['top', 'bottom', 'left', 'right']) {
        const v = Math.abs(+att(mg, k) || 0) / MM; const [a, b] = rs.margins[k];
        if (v < a - 0.5 || v > b + 0.5) { if (fix) setW(mg, k, Math.round(fixTo[k] * MM)); rep.add('error', 'Định lề trang', 'Lề ' + names[k] + ' sai', v.toFixed(1) + ' mm', a === b ? a + ' mm' : a + '–' + b + ' mm', fix); }
      }
    }
  }
  return sects;
}

async function checkFontsColors(zip, parsed, styles, rs, rep, fix, env) {
  // font & màu trên mọi run của document + header/footer
  const bad = new Map(); let colorBad = 0;
  for (const [name, d] of Object.entries(parsed)) {
    if (!/^word\/(document|header\d*|footer\d*)\.xml$/.test(name)) continue;
    for (const p of q(d, 'w:p')) for (const r of kids(p, 'w:r').concat(q(p, 'w:hyperlink').flatMap(h => kids(h, 'w:r')))) {
      if (!kids(r, 'w:t').some(t => t.textContent.trim())) continue;
      const pr = styles.runProps(p, r);
      const f = pr.font || styles.theme.minor || '?';
      if (!/^Times New Roman$/i.test(f)) { bad.set(f, (bad.get(f) || 0) + 1); if (fix) setRun(r, {font: 'Times New Roman'}); }
      if (pr.color && !/^(auto|000000)$/i.test(pr.color)) { colorBad++; if (fix) setRun(r, {color: '000000'}); }
    }
  }
  if (bad.size) rep.add('error', 'Phông chữ', 'Không dùng Times New Roman', [...bad.keys()].join(', '), 'Times New Roman (Unicode TCVN 6909:2001)', fix);
  if (colorBad) rep.add('error', 'Màu chữ', 'Có chữ không phải màu đen', colorBad + ' đoạn chữ', 'đen', fix);
  if (fix) {
    const sd = parsed['word/styles.xml'];
    if (sd) {
      const targets = q(sd, 'w:rPrDefault').map(x => kid(x, 'w:rPr')).filter(Boolean).concat(q(sd, 'w:style').map(s => kid(s, 'w:rPr')).filter(Boolean));
      for (const rPr of targets) { const f = kid(rPr, 'w:rFonts'); if (f) { for (const a of ['asciiTheme','hAnsiTheme','cstheme','eastAsiaTheme']) f.removeAttribute('w:' + a); for (const a of ['ascii','hAnsi','cs']) setW(f, a, 'Times New Roman'); } }
      const dd = q(sd, 'w:rPrDefault')[0];
      if (dd) { let rPr = kid(dd, 'w:rPr'); if (!rPr) { rPr = sd.createElementNS(W, 'w:rPr'); dd.appendChild(rPr); } const f = ensure(rPr, 'w:rFonts', RPR_ORDER); for (const a of ['asciiTheme','hAnsiTheme','cstheme','eastAsiaTheme']) f.removeAttribute('w:' + a); for (const a of ['ascii','hAnsi','cs']) setW(f, a, 'Times New Roman'); }
    }
  }
}

async function checkPageNumber(zip, parsed, doc, rs, rep, fix, env) {
  const relsName = 'word/_rels/document.xml.rels';
  const rels = parsed[relsName];
  const relMap = {};
  if (rels) for (const r of rels.getElementsByTagName('Relationship')) relMap[r.getAttribute('Id')] = r.getAttribute('Target');
  const hasPage = d => { if (!d) return false; if (q(d, 'w:fldSimple').some(f => /\bPAGE\b/.test(f.getAttribute('w:instr') || ''))) return true; return q(d, 'w:instrText').some(t => /\bPAGE\b/.test(t.textContent)); };
  const sects = q(doc, 'w:sectPr');
  let any = false, hdrDefault = false;
  for (const s of sects) for (const h of kids(s, 'w:headerReference')) {
    const tgt = relMap[h.getAttribute('r:id')]; const d = tgt && parsed['word/' + tgt.replace(/^\/?word\//, '')];
    if (att(h, 'type') === 'default' || !att(h, 'type')) hdrDefault = true;
    if (hasPage(d)) any = true;
  }
  for (const s of sects) for (const h of kids(s, 'w:footerReference')) { const tgt = relMap[h.getAttribute('r:id')]; if (hasPage(tgt && parsed['word/' + tgt])) rep.add('warn', 'Số trang', 'Số trang đặt ở chân trang', 'chân trang', 'giữa lề trên', false); }
  const titlePg = sects.some(s => kid(s, 'w:titlePg') && onOff(kid(s, 'w:titlePg')) !== false);
  if (!any) {
    let fixed = false;
    if (fix && !hdrDefault && rels) {
      let n = 1; while (zip.file('word/header' + n + '.xml')) n++;
      const name = 'header' + n + '.xml';
      const hx = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="' + W + '" xmlns:r="' + R + '"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr><w:t>2</w:t></w:r></w:fldSimple></w:p></w:hdr>';
      zip.file('word/' + name, hx);
      let id = 1; while (relMap['rIdPg' + id]) id++; const rid = 'rIdPg' + id;
      const rel = rels.createElementNS('http://schemas.openxmlformats.org/package/2006/relationships', 'Relationship');
      rel.setAttribute('Id', rid); rel.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header'); rel.setAttribute('Target', name);
      rels.documentElement.appendChild(rel);
      const ct = parsed['[Content_Types].xml'];
      const ov = ct.createElementNS('http://schemas.openxmlformats.org/package/2006/content-types', 'Override');
      ov.setAttribute('PartName', '/word/' + name); ov.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml');
      ct.documentElement.appendChild(ov);
      for (const s of sects) {
        const hr = doc.createElementNS(W, 'w:headerReference'); setW(hr, 'type', 'default'); hr.setAttributeNS(R, 'r:id', rid);
        s.insertBefore(hr, s.firstChild);
        ensure(s, 'w:titlePg', SECT_ORDER);
      }
      if (!doc.documentElement.getAttribute('xmlns:r')) doc.documentElement.setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:r', R);
      fixed = true;
    }
    rep.add('warn', 'Số trang', 'Chưa đánh số trang (áp dụng khi văn bản từ 2 trang)', 'không có', 'Giữa lề trên, ẩn ở trang đầu', fixed);
  } else if (!titlePg) {
    if (fix) for (const s of sects) ensure(s, 'w:titlePg', SECT_ORDER);
    rep.add('warn', 'Số trang', 'Trang đầu không được hiển thị số trang', 'có hiện', 'ẩn ở trang 1', fix);
  }
}

/* ---------------- ĐIỀU PHỐI DOCX ---------------- */
async function analyzeDocx(buf, opt, env) {
  env = env || {};
  const JSZ = env.JSZip || root.JSZip, DP = env.DOMParser || root.DOMParser, XS = env.XMLSerializer || root.XMLSerializer;
  const zip = await JSZ.loadAsync(buf);
  if (!zip.file('word/document.xml')) throw new Error('Không phải file Word .docx hợp lệ');
  const parsed = {};
  const names = Object.keys(zip.files).filter(n => /^word\/(document|styles|header\d*|footer\d*|theme\/theme\d*)\.xml$|^word\/_rels\/document\.xml\.rels$|^\[Content_Types\]\.xml$/.test(n));
  for (const n of names) parsed[n] = new DP().parseFromString(await zip.file(n).async('string'), 'application/xml');
  const doc = parsed['word/document.xml'];
  const theme = {};
  const th = parsed['word/theme/theme1.xml'];
  if (th) { const mi = th.getElementsByTagName('a:minorFont')[0], ma = th.getElementsByTagName('a:majorFont')[0]; if (mi) theme.minor = mi.getElementsByTagName('a:latin')[0].getAttribute('typeface'); if (ma) theme.major = ma.getElementsByTagName('a:latin')[0].getAttribute('typeface'); }
  const styles = new Styles(parsed['word/styles.xml'], theme);
  const body = q(doc, 'w:body')[0];
  const blocks = collectBlocks(body, styles);
  const detected = detectRegime(blocks);
  const regime = opt.regime && opt.regime !== 'auto' ? opt.regime : (detected || 'nd30');
  const rs = RULES[regime]; const rep = Reporter(rs); const fix = !!opt.fix;
  if (!detected && (!opt.regime || opt.regime === 'auto')) rep.add('info', 'Nhận diện', 'Không thấy Quốc hiệu hay tiêu đề Đảng — tạm áp dụng NĐ 30', '—', 'Chọn bộ quy tắc thủ công nếu sai', false);

  const {role, idx} = classify(blocks, rs, regime);
  // kiểm tra theo từng thành phần (trước khi sửa font chung để giữ props gốc trong báo cáo)
  blocks.forEach((b, i) => { const r = role[i]; if (r && rs.el[r] && r !== 'body') checkElement(b, rs.el[r], rep, fix, r); });
  // nội dung: cỡ chữ gộp
  const bodyRule = rs.el.body;
  const badBody = blocks.filter((b, i) => role[i] === 'body' && b.runs.some(r => r.pr.sz < bodyRule.size[0] || r.pr.sz > bodyRule.size[1]));
  if (badBody.length) {
    const sizes = [...new Set(badBody.flatMap(b => b.runs.map(r => r.pr.sz)))];
    if (fix) badBody.forEach(b => b.runs.forEach(r => { if (r.pr.sz < bodyRule.size[0]) b.ad.run(b, r, {sz: bodyRule.size[0]}); else if (r.pr.sz > bodyRule.size[1]) b.ad.run(b, r, {sz: bodyRule.size[1]}); }));
    rep.add('error', 'Nội dung', 'Cỡ chữ phần nội dung sai', fmtSizes(sizes) + ' (' + badBody.length + ' đoạn)', range(bodyRule.size), fix, badBody[0].text, badBody[0].idx);
  }
  checkBody(blocks, role, rs, rep, fix);
  checkNumbers(blocks, role, idx, rs, regime, rep, fix);
  checkSign(blocks, role, rs, regime, rep);
  checkPresence(idx, role, blocks, rs, regime, rep);
  checkPage(doc, rs, rep, fix);
  await checkFontsColors(zip, parsed, styles, rs, rep, fix, env);
  await checkPageNumber(zip, parsed, doc, rs, rep, fix, env);

  let out = null;
  if (fix) {
    for (const [n, d] of Object.entries(parsed)) if (!/theme/.test(n)) zip.file(n, new XS().serializeToString(d));
    out = await zip.generateAsync({type: env.outType || 'uint8array', compression: 'DEFLATE', compressionOptions: {level: 6}, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  }
  const sevOrder = {error: 0, warn: 1, info: 2};
  rep.list.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]);
  const found = {}; blocks.forEach((b, i) => { if (role[i] && !['body', 'tbl', 'line'].includes(role[i])) (found[role[i]] = found[role[i]] || []).push(b.text.slice(0, 70)); });
  return {regime, detected, rules: rs.name, issues: rep.list, found, out, blocks: blocks.length};
}

/* ---------------- PDF (chỉ báo lỗi) ---------------- */
async function analyzePdf(buf, opt, env) {
  const pdfjs = (env && env.pdfjsLib) || root.pdfjsLib;
  const pdf = await pdfjs.getDocument({data: buf, isEvalSupported: false}).promise;
  const blocks = []; let pageW = 0, pageH = 0; const lefts = [], rights = [];
  const fontInfo = {};
  for (let pn = 1; pn <= Math.min(pdf.numPages, 30); pn++) {
    const page = await pdf.getPage(pn);
    const vp = page.getViewport({scale: 1});
    if (pn === 1) { pageW = vp.width; pageH = vp.height; }
    await page.getOperatorList();
    const tc = await page.getTextContent();
    const items = tc.items.filter(it => it.str && it.str.trim()).map(it => {
      const tr = it.transform; const size = Math.round(Math.hypot(tr[2], tr[3]) * 2) / 2;
      let fname = '';
      try { const fo = page.commonObjs.get(it.fontName); fname = (fo && (fo.name || fo.loadedName)) || ''; } catch (e) { fname = (tc.styles[it.fontName] || {}).fontFamily || ''; }
      fname = fname.replace(/^[A-Z]{6}\+/, '');
      return {x: tr[4], y: tr[5], w: it.width, str: it.str, size, font: fname, b: /bold|black|heavy|semibold|,B/i.test(fname), i: /italic|oblique|,I/i.test(fname)};
    });
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const it of items) { const L = lines.find(l => Math.abs(l.y - it.y) < it.size * 0.45); if (L) L.items.push(it); else lines.push({y: it.y, items: [it]}); }
    for (const L of lines) {
      L.items.sort((a, b) => a.x - b.x);
      const segs = []; let cur = null;
      for (const it of L.items) { if (cur && it.x - (cur.x2) > Math.max(24, it.size * 2.2)) { segs.push(cur); cur = null; } if (!cur) cur = {x: it.x, x2: it.x + it.w, items: []}; cur.items.push(it); cur.x2 = Math.max(cur.x2, it.x + it.w); }
      if (cur) segs.push(cur);
      for (const sg of segs) {
        const text = norm(sg.items.map((it, k) => (k && it.x - (sg.items[k - 1].x + sg.items[k - 1].w) > it.size * 0.2 && !/\s$/.test(sg.items[k - 1].str) ? ' ' : '') + it.str).join(''));
        const mid = pageW / 2; const col = sg.x2 < mid + 15 && sg.x2 - sg.x < pageW * 0.55 ? 'L' : (sg.x > mid - 40 && sg.x2 - sg.x < pageW * 0.55 ? 'R' : null);
        const runs = sg.items.map(it => ({len: it.str.length, pr: {sz: it.size, b: it.b, i: it.i, font: it.font}}));
        sg.items.forEach(it => fontInfo[it.font] = (fontInfo[it.font] || 0) + it.str.length);
        blocks.push({kind: 'pdf', text, raw: text, runs, pp: {jc: Math.abs((sg.x + sg.x2) / 2 - mid) < 20 && sg.x2 - sg.x < pageW * 0.6 ? 'center' : 'left'}, col, tbl: col ? 1000 + pn * 1000 + Math.round(L.y) : 0, ctx: col ? {row: Math.round(L.y), cell: col === 'L' ? 0 : 1} : null, page: pn});
        if (!col && text.length > 50) { lefts.push(sg.x); rights.push(pageW - sg.x2); }
      }
    }
  }
  // PDF: nối dòng cùng cột liền kề thành cùng "bảng" để nhận diện chữ ký / nơi nhận
  for (let i = 1; i < blocks.length; i++) if (blocks[i].col && blocks[i - 1].col && blocks[i].page === blocks[i - 1].page) { blocks[i].tbl = blocks[i - 1].tbl; blocks[i].ctx.row = blocks[i - 1].ctx.row; }
  blocks.forEach((b, i) => b.idx = i);
  const detected = detectRegime(blocks);
  const regime = opt.regime && opt.regime !== 'auto' ? opt.regime : (detected || 'nd30');
  const rs = RULES[regime]; const rep = Reporter(rs);
  const {role, idx} = classify(blocks, rs, regime);
  blocks.forEach((b, i) => { const r = role[i]; if (r && rs.el[r] && r !== 'body') checkElement(b, rs.el[r], rep, false, r); });
  const bodyRule = rs.el.body;
  const badBody = blocks.filter((b, i) => role[i] === 'body' && b.runs.some(r => r.pr.sz < bodyRule.size[0] - 0.3 || r.pr.sz > bodyRule.size[1] + 0.3));
  if (badBody.length) rep.add('error', 'Nội dung', 'Cỡ chữ phần nội dung sai', fmtSizes([...new Set(badBody.flatMap(b => b.runs.map(r => r.pr.sz)))]), range(bodyRule.size), false, badBody[0].text);
  checkNumbers(blocks, role, idx, rs, regime, rep, false);
  checkSign(blocks, role, rs, regime, rep);
  checkPresence(idx, role, blocks, rs, regime, rep);
  const nonTNR = Object.keys(fontInfo).filter(f => f && !/times/i.test(f));
  if (nonTNR.length) rep.add('error', 'Phông chữ', 'Không dùng Times New Roman', nonTNR.slice(0, 4).join(', '), 'Times New Roman', false);
  const isA4 = Math.abs(pageW - 595.3) < 4 && Math.abs(pageH - 841.9) < 4;
  if (!isA4) rep.add('error', 'Khổ giấy', 'Không phải khổ A4', (pageW / 72 * 25.4).toFixed(0) + '×' + (pageH / 72 * 25.4).toFixed(0) + ' mm', 'A4 210×297 mm', false);
  if (lefts.length > 3) {
    const L = Math.min(...lefts) / 72 * 25.4, Rr = Math.min(...rights) / 72 * 25.4;
    if (L < rs.margins.left[0] - 2) rep.add('warn', 'Định lề trang', 'Lề trái có vẻ hẹp (ước lượng từ PDF)', L.toFixed(0) + ' mm', rs.margins.left.join('–') + ' mm', false);
    if (Rr < rs.margins.right[0] - 3) rep.add('info', 'Định lề trang', 'Lề phải có vẻ hẹp (ước lượng từ PDF)', Rr.toFixed(0) + ' mm', rs.margins.right.join('–') + ' mm', false);
  }
  rep.add('info', 'PDF', 'File PDF chỉ kiểm tra được, không tự sửa — sửa trên file Word gốc', '', '', false);
  const sevOrder = {error: 0, warn: 1, info: 2};
  rep.list.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]);
  const found = {}; blocks.forEach((b, i) => { if (role[i] && !['body', 'tbl', 'line'].includes(role[i])) (found[role[i]] = found[role[i]] || []).push(b.text.slice(0, 70)); });
  return {regime, detected, rules: rs.name, issues: rep.list, found, out: null, blocks: blocks.length};
}


/* ---------------- OBJECT MODEL (WPS / Word VBA-like) ----------------
   doc: đối tượng Document (Paragraphs, Range, Sections, PageSetup, Content).
   opt.fix: áp dụng sửa; opt.dry: chỉ đánh giá sửa được hay không (không ghi). */
const UNDEF = 9999999;
const truthy = v => v === true || v === -1 || v === 1;
const isUndef = v => v === UNDEF || v === undefined || v === null || v === '';
const PT_MM = 2.834645669;
const JC = {0: 'left', 1: 'center', 2: 'right', 3: 'both', 4: 'distribute', 5: 'both', 7: 'both', 8: 'both', 9: 'both'};
const JC_R = {left: 0, center: 1, right: 2, both: 3, distribute: 4};
function cleanRaw(t) { return String(t || '').replace(/[\r\x07]+$/g, '').replace(/[\x0b\x0c\x07\r]/g, ' '); }
function omRunProps(f) {
  return {sz: f.Size, b: f.Bold, i: f.Italic, u: f.Underline, font: f.Name, color: f.Color};
}
function omNormProps(p) {
  return {sz: p.sz, b: truthy(p.b), i: truthy(p.i), u: !!p.u && p.u !== 0, font: p.font, color: p.color};
}
function omLine(pf) {
  const r = pf.LineSpacingRule, v = pf.LineSpacing;
  if (r === 0) return {line: 240, lineRule: 'auto'};
  if (r === 1) return {line: 360, lineRule: 'auto'};
  if (r === 2) return {line: 480, lineRule: 'auto'};
  if (r === 3) return {line: Math.round(v * 20), lineRule: 'atLeast'};
  if (r === 4) return {line: Math.round(v * 20), lineRule: 'exact'};
  return {line: Math.round((v || 12) / 12 * 240), lineRule: 'auto'};
}
function makeOmAdapter(doc, dry, log) {
  const L = m => { if (log) log.push(m); };
  return {
    run(b, r, o) {
      if (dry) return;
      const f = r.r.Font;
      if (o.sz != null) f.Size = o.sz;
      if (o.b != null) f.Bold = o.b ? true : false;
      if (o.i != null) f.Italic = o.i ? true : false;
      if (o.u != null) f.Underline = o.u ? 1 : 0;
      if (o.font) { f.Name = o.font; try { f.NameAscii = o.font; f.NameOther = o.font; } catch (e) {} }
      if (o.color != null) f.Color = 0;
      L('run');
    },
    para(b, o) {
      if (dry) return;
      const pf = b.rng.ParagraphFormat;
      if (o.jc) pf.Alignment = JC_R[o.jc];
      if (o.first != null) pf.FirstLineIndent = o.first / 20;
      if (o.before != null) pf.SpaceBefore = o.before / 20;
      if (o.after != null) pf.SpaceAfter = o.after / 20;
      if (o.line != null) {
        if ((o.lineRule || 'auto') === 'auto') {
          if (o.line === 240) pf.LineSpacingRule = 0;
          else if (o.line === 360) pf.LineSpacingRule = 1;
          else { pf.LineSpacingRule = 5; pf.LineSpacing = o.line / 240 * 12; }
        } else { pf.LineSpacingRule = o.lineRule === 'exact' ? 4 : 3; pf.LineSpacing = o.line / 20; }
      }
      L('para');
    },
    replace(b, re, fn) {
      const raw = String(b.rng.Text || '');
      const m = re.exec(raw); if (!m) return false;
      const rep = fn(m); if (rep == null || rep === m[0]) return false;
      const st = b.rng.Start + m.index;
      const sub = doc.Range(st, st + m[0].length);
      if (String(sub.Text) !== m[0]) return false;
      if (!dry) { sub.Text = rep; L('text'); }
      return true;
    }
  };
}
function omBlocks(doc, ad, maxPara) {
  const blocks = []; const tblIds = {}; let tblN = 0;
  const paras = doc.Paragraphs; const n = Math.min(paras.Count, maxPara || 3000);
  for (let i = 1; i <= n; i++) {
    const p = paras.Item(i); const rng = p.Range;
    const raw = cleanRaw(rng.Text); const text = norm(raw);
    const pf = rng.ParagraphFormat;
    const fl = pf.FirstLineIndent || 0;
    const pp = Object.assign({jc: JC[pf.Alignment] || 'left', first: fl > 0 ? Math.round(fl * 20) : 0, hang: fl < 0 ? Math.round(-fl * 20) : 0,
      before: Math.round((pf.SpaceBefore || 0) * 20), after: Math.round((pf.SpaceAfter || 0) * 20)}, omLine(pf));
    try { if (rng.ListFormat && rng.ListFormat.ListType) pp.num = true; } catch (e) {}
    let ctx = null, col = null, tbl = 0;
    let inT = false; try { inT = truthy(rng.Information(12)); } catch (e) {}
    if (inT) {
      try {
        const t = rng.Tables.Item(1); const key = String(t.Range.Start);
        if (!tblIds[key]) tblIds[key] = ++tblN; tbl = tblIds[key];
        const cell = rng.Cells.Item(1); const ri = cell.RowIndex, ci = cell.ColumnIndex;
        let nc; try { nc = t.Rows.Item(ri).Cells.Count; } catch (e) { nc = t.Columns.Count; }
        ctx = {tbl, row: ri, cell: ci - 1, ncell: nc};
        col = nc >= 2 ? (ci === 1 ? 'L' : (ci === nc ? 'R' : 'M')) : null;
      } catch (e) {}
    }
    const runs = [];
    if (text) {
      const pr = omRunProps(rng.Font);
      if (!isUndef(pr.sz) && !isUndef(pr.b) && !isUndef(pr.i) && !isUndef(pr.font) && !isUndef(pr.u)) runs.push({r: rng, len: text.length, pr: omNormProps(pr)});
      else {
        const ws = rng.Words; const wn = Math.min(ws.Count, 600); let cur = null;
        for (let w = 1; w <= wn; w++) {
          const wr = ws.Item(w); const tx = cleanRaw(wr.Text); if (!tx.trim()) { if (cur) cur.end = wr.End; continue; }
          const q = omNormProps(omRunProps(wr.Font));
          if (cur && cur.pr.sz === q.sz && cur.pr.b === q.b && cur.pr.i === q.i && cur.pr.u === q.u && cur.pr.font === q.font) { cur.end = wr.End; cur.len += tx.length; }
          else { if (cur) runs.push(cur); cur = {start: wr.Start, end: wr.End, len: tx.length, pr: q}; }
        }
        if (cur) runs.push(cur);
        runs.forEach(r => { if (!r.r) r.r = doc.Range(r.start, r.end); });
      }
    }
    blocks.push({kind: 'om', rng, raw, text, runs, pp, ctx, col, tbl, ad, idx: blocks.length, start: rng.Start, end: rng.End});
  }
  return blocks;
}
function analyzeOM(doc, opt) {
  opt = opt || {};
  const fix = !!opt.fix, dry = !!opt.dry; const log = [];
  const ad = makeOmAdapter(doc, dry, log);
  const blocks = omBlocks(doc, ad, opt.maxPara);
  const detected = detectRegime(blocks);
  const regime = opt.regime && opt.regime !== 'auto' ? opt.regime : (detected || 'nd30');
  const rs = RULES[regime]; const rep = Reporter(rs);
  if (!detected && (!opt.regime || opt.regime === 'auto')) rep.add('info', 'Nhận diện', 'Không thấy Quốc hiệu hay tiêu đề Đảng — tạm áp dụng NĐ 30', '—', 'Chọn bộ quy tắc thủ công nếu sai', false);
  const {role, idx} = classify(blocks, rs, regime);
  blocks.forEach((b, i) => { const r = role[i]; if (r && rs.el[r] && r !== 'body') checkElement(b, rs.el[r], rep, fix, r); });
  const bodyRule = rs.el.body;
  const badBody = blocks.filter((b, i) => role[i] === 'body' && b.runs.some(r => r.pr.sz < bodyRule.size[0] || r.pr.sz > bodyRule.size[1]));
  if (badBody.length) {
    const sizes = [...new Set(badBody.flatMap(b => b.runs.map(r => r.pr.sz)))];
    if (fix) badBody.forEach(b => b.runs.forEach(r => { if (r.pr.sz < bodyRule.size[0]) ad.run(b, r, {sz: bodyRule.size[0]}); else if (r.pr.sz > bodyRule.size[1]) ad.run(b, r, {sz: bodyRule.size[1]}); }));
    rep.add('error', 'Nội dung', 'Cỡ chữ phần nội dung sai', fmtSizes(sizes) + ' (' + badBody.length + ' đoạn)', range(bodyRule.size), fix, badBody[0].text, badBody[0].idx);
  }
  checkBody(blocks, role, rs, rep, fix);
  checkNumbers(blocks, role, idx, rs, regime, rep, fix);
  checkSign(blocks, role, rs, regime, rep);
  checkPresence(idx, role, blocks, rs, regime, rep);
  // trang, lề
  const secs = doc.Sections; const fixTo = {top: 20, bottom: 20, left: 30, right: 15};
  const PROP = {top: 'TopMargin', bottom: 'BottomMargin', left: 'LeftMargin', right: 'RightMargin'}; const names = {top: 'trên', bottom: 'dưới', left: 'trái', right: 'phải'};
  for (let si = 1; si <= secs.Count; si++) {
    const ps = secs.Item(si).PageSetup; const w = ps.PageWidth, h = ps.PageHeight;
    const isA4 = (Math.abs(w - 595.3) < 3 && Math.abs(h - 841.9) < 3) || (Math.abs(h - 595.3) < 3 && Math.abs(w - 841.9) < 3);
    if (!isA4) { if (fix && !dry) { if (w > h) { ps.PageWidth = 841.9; ps.PageHeight = 595.3; } else { ps.PageWidth = 595.3; ps.PageHeight = 841.9; } } rep.add('error', 'Khổ giấy', 'Không phải khổ A4', (w / PT_MM).toFixed(0) + '×' + (h / PT_MM).toFixed(0) + ' mm', 'A4 210×297 mm', fix); }
    for (const k of ['top', 'bottom', 'left', 'right']) {
      const v = Math.abs(ps[PROP[k]]) / PT_MM; const [a, b2] = rs.margins[k];
      if (v < a - 0.5 || v > b2 + 0.5) { if (fix && !dry) ps[PROP[k]] = fixTo[k] * PT_MM; rep.add('error', 'Định lề trang', 'Lề ' + names[k] + ' sai', v.toFixed(1) + ' mm', a === b2 ? a + ' mm' : a + '–' + b2 + ' mm', fix); }
    }
  }
  // phông, màu
  const fonts = new Set(); let colorBad = 0;
  blocks.forEach(b => b.runs.forEach(r => { if (r.pr.font && !/^Times New Roman$/i.test(r.pr.font)) fonts.add(r.pr.font); if (!isUndef(r.pr.color) && r.pr.color !== 0 && r.pr.color !== -16777216) colorBad++; }));
  if (fonts.size) { if (fix && !dry) { const f = doc.Content.Font; f.Name = 'Times New Roman'; try { f.NameAscii = 'Times New Roman'; f.NameOther = 'Times New Roman'; } catch (e) {} } rep.add('error', 'Phông chữ', 'Không dùng Times New Roman', [...fonts].join(', '), 'Times New Roman (Unicode TCVN 6909:2001)', fix); }
  if (colorBad) { if (fix && !dry) blocks.forEach(b => b.runs.forEach(r => { if (!isUndef(r.pr.color) && r.pr.color !== 0 && r.pr.color !== -16777216) r.r.Font.Color = 0; })); rep.add('error', 'Màu chữ', 'Có chữ không phải màu đen', colorBad + ' đoạn chữ', 'đen', fix); }
  // số trang
  try {
    const sec = secs.Item(1); const hdr = sec.Headers.Item(1);
    let has = false; try { has = hdr.PageNumbers.Count > 0; } catch (e) {}
    if (!has) { try { const fs = hdr.Range.Fields; for (let k = 1; k <= fs.Count; k++) if (/\bPAGE\b/.test(fs.Item(k).Code.Text)) has = true; } catch (e) {} }
    let inFooter = false; try { inFooter = sec.Footers.Item(1).PageNumbers.Count > 0; } catch (e) {}
    if (inFooter) rep.add('warn', 'Số trang', 'Số trang đặt ở chân trang', 'chân trang', 'giữa lề trên', false);
    const ps1 = sec.PageSetup; const diff = truthy(ps1.DifferentFirstPageHeaderFooter);
    if (!has && !inFooter) {
      if (fix && !dry) { hdr.PageNumbers.Add(1, false); ps1.DifferentFirstPageHeaderFooter = true; }
      rep.add('warn', 'Số trang', 'Chưa đánh số trang (áp dụng khi văn bản từ 2 trang)', 'không có', 'Giữa lề trên, ẩn ở trang đầu', fix);
    } else if (has && !diff) {
      if (fix && !dry) ps1.DifferentFirstPageHeaderFooter = true;
      rep.add('warn', 'Số trang', 'Trang đầu không được hiển thị số trang', 'có hiện', 'ẩn ở trang 1', fix);
    }
  } catch (e) {}
  const sevOrder = {error: 0, warn: 1, info: 2};
  rep.list.sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]);
  const found = {}; blocks.forEach((b, i) => { if (role[i] && !['body', 'tbl', 'line'].includes(role[i])) (found[role[i]] = found[role[i]] || []).push(b.text.slice(0, 70)); });
  return {regime, detected, rules: rs.name, issues: rep.list, found, blocks: blocks.length, blockList: blocks, ops: log.length};
}


async function _docxModel(buf, env) {
  const JSZ = env.JSZip, DP = env.DOMParser;
  const zip = await JSZ.loadAsync(buf);
  const parsed = {};
  for (const n of ['word/document.xml', 'word/styles.xml', 'word/theme/theme1.xml']) if (zip.file(n)) parsed[n] = new DP().parseFromString(await zip.file(n).async('string'), 'application/xml');
  const styles = new Styles(parsed['word/styles.xml'], {minor: 'Calibri', major: 'Calibri'});
  const doc = parsed['word/document.xml'];
  const blocks = collectBlocks(q(doc, 'w:body')[0], styles);
  const paras = blocks.map(b => ({
    runs: textNodes(b.p).map(({t, r}) => ({text: t.textContent, pr: styles.runProps(b.p, r)})),
    pp: b.pp, ctx: b.ctx ? {tbl: b.ctx.tbl, row: b.ctx.row + 1, cell: b.ctx.cell + 1, ncell: b.ctx.ncell} : null
  }));
  const sp = q(doc, 'w:sectPr')[0]; const sz = kid(sp, 'w:pgSz'), mg = kid(sp, 'w:pgMar');
  const pt = v => (+v || 0) / 20;
  return {paras, page: {w: pt(att(sz, 'w')), h: pt(att(sz, 'h')), top: pt(att(mg, 'top')), bottom: pt(att(mg, 'bottom')), left: pt(att(mg, 'left')), right: pt(att(mg, 'right'))}};
}

const API = {analyzeDocx, analyzePdf, analyzeOM, RULES, _classify: classify, _docxModel};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TheThuc = API;
})(typeof window !== 'undefined' ? window : globalThis);
