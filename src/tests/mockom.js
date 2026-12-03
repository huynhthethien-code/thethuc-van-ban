// Mô phỏng object model kiểu Word/WPS (mức ký tự) để kiểm thử analyzeOM
const UNDEF = 9999999;
function makeDoc(model) {
  const chars = []; const paras = [];
  for (const p of model.paras) {
    const start = chars.length;
    for (const r of p.runs) for (const ch of r.text) chars.push({ch, p: {sz: r.pr.sz, b: !!r.pr.b, i: !!r.pr.i, u: r.pr.u ? 1 : 0, font: r.pr.font || 'Calibri', color: r.pr.color && !/^(auto|000000)$/i.test(r.pr.color) ? 0x794E1F : -16777216}});
    const last = chars.length ? chars[chars.length - 1].p : {sz: 11, b: false, i: false, u: 0, font: 'Calibri', color: -16777216};
    chars.push({ch: '\r', p: Object.assign({}, last), para: true});
    const pp = p.pp; const jcR = {left: 0, start: 0, center: 1, right: 2, end: 2, both: 3, distribute: 4};
    let rule = 5, ls = 12;
    if ((pp.lineRule || 'auto') === 'auto') { const v = pp.line || 240; if (v === 240) rule = 0; else if (v === 360) rule = 1; else if (v === 480) rule = 2; else { rule = 5; ls = v / 240 * 12; } }
    else { rule = pp.lineRule === 'exact' ? 4 : 3; ls = pp.line / 20; }
    paras.push({fmt: {Alignment: jcR[pp.jc] ?? 0, FirstLineIndent: pp.hang ? -pp.hang / 20 : (pp.first || 0) / 20, SpaceBefore: (pp.before || 0) / 20, SpaceAfter: (pp.after || 0) / 20, LineSpacingRule: rule, LineSpacing: ls}, ctx: p.ctx});
  }
  const live = [];
  function paraIndexAt(pos) { let k = 0; for (let i = 0; i < chars.length && i < pos; i++) if (chars[i].para) k++; return Math.min(k, paras.length - 1); }
  function paraBounds(k) { let s = 0, n = 0; for (let i = 0; i < chars.length; i++) { if (n === k) { let e = i; while (e < chars.length && !chars[e].para) e++; return [i, e + 1]; } if (chars[i].para) { n++; } } return [chars.length, chars.length]; }
  function fontOf(rg) {
    const get = k => { const cs = chars.slice(rg.Start, rg.End).filter(c => !c.para); if (!cs.length) return chars[rg.Start] ? chars[rg.Start].p[k] : UNDEF; const v = cs[0].p[k]; return cs.every(c => c.p[k] === v) ? v : (k === 'font' ? '' : UNDEF); };
    const set = (k, v) => { for (let i = rg.Start; i < rg.End; i++) chars[i].p[k] = v; };
    const map = {Size: 'sz', Bold: 'b', Italic: 'i', Underline: 'u', Name: 'font', Color: 'color'};
    const o = {};
    for (const [K, k] of Object.entries(map)) Object.defineProperty(o, K, {get: () => get(k), set: v => set(k, k === 'b' || k === 'i' ? !!v : v)});
    Object.defineProperty(o, 'NameAscii', {set: v => set('font', v), get: () => get('font')});
    Object.defineProperty(o, 'NameOther', {set: () => {}, get: () => ''});
    return o;
  }
  function Range(s, e) {
    const rg = {Start: s, End: e};
    live.push(rg);
    Object.defineProperty(rg, 'Text', {
      get: () => chars.slice(rg.Start, rg.End).map(c => c.ch).join(''),
      set: v => { const tpl = chars[rg.Start] ? chars[rg.Start].p : {}; const nc = [...v].map(ch => ({ch, p: Object.assign({}, tpl)})); const delta = nc.length - (rg.End - rg.Start); const s0 = rg.Start, e0 = rg.End;
        chars.splice(s0, e0 - s0, ...nc); for (const L of live) { if (L === rg) continue; if (L.Start >= e0) L.Start += delta; if (L.End >= e0) L.End += delta; } rg.End = s0 + nc.length; }
    });
    Object.defineProperty(rg, 'Font', {get: () => fontOf(rg)});
    Object.defineProperty(rg, 'ParagraphFormat', {get: () => paras[paraIndexAt(rg.Start)].fmt});
    rg.Information = c => c === 12 ? !!paras[paraIndexAt(rg.Start)].ctx : null;
    Object.defineProperty(rg, 'Tables', {get: () => ({Item: () => { const c = paras[paraIndexAt(rg.Start)].ctx; return {Range: {Start: c.tbl * 100000}, Rows: {Item: () => ({Cells: {Count: c.ncell}})}, Columns: {Count: c.ncell}}; }})});
    Object.defineProperty(rg, 'Cells', {get: () => ({Item: () => { const c = paras[paraIndexAt(rg.Start)].ctx; return {RowIndex: c.row, ColumnIndex: c.cell}; }})});
    Object.defineProperty(rg, 'ListFormat', {get: () => ({ListType: 0})});
    Object.defineProperty(rg, 'Words', {get: () => { const ws = []; let i = rg.Start; while (i < rg.End) { let j = i; while (j < rg.End && chars[j].ch !== ' ' && !chars[j].para) j++; while (j < rg.End && (chars[j].ch === ' ' || chars[j].para)) j++; if (j === i) j++; ws.push([i, j]); i = j; } return {Count: ws.length, Item: k => Range(ws[k - 1][0], ws[k - 1][1])}; }});
    rg.Select = () => { doc.selected = rg.Text; };
    return rg;
  }
  const page = Object.assign({}, model.page, {pn: 0, diff: false});
  const ps = {};
  for (const [K, k] of Object.entries({PageWidth: 'w', PageHeight: 'h', TopMargin: 'top', BottomMargin: 'bottom', LeftMargin: 'left', RightMargin: 'right'})) Object.defineProperty(ps, K, {get: () => page[k], set: v => page[k] = v});
  Object.defineProperty(ps, 'DifferentFirstPageHeaderFooter', {get: () => page.diff, set: v => page.diff = !!v});
  const doc = {
    chars, page,
    Range,
    Paragraphs: {get Count() { return chars.filter(c => c.para).length; }, Item: k => { const [s, e] = paraBounds(k - 1); return {Range: Range(s, e)}; }},
    Sections: {Count: 1, Item: () => ({PageSetup: ps, Headers: {Item: () => ({PageNumbers: {get Count() { return page.pn; }, Add: () => { page.pn++; }}, Range: {Fields: {Count: 0}}})}, Footers: {Item: () => ({PageNumbers: {Count: 0}})}})},
    get Content() { return Range(0, chars.length); }
  };
  return doc;
}
if (typeof module !== 'undefined') module.exports = {makeDoc}; else window.makeDoc = makeDoc;
