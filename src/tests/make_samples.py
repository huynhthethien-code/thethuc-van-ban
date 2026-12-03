from docx import Document
from docx.shared import Pt, Mm, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH as A, WD_LINE_SPACING
import sys

def para(cell_or_doc, text, size=13, b=False, i=False, u=False, align=None, font='Times New Roman', first=None, after=None, line=None):
    p = cell_or_doc.add_paragraph()
    r = p.add_run(text); r.font.size = Pt(size); r.bold = b; r.italic = i; r.underline = u; r.font.name = font
    if align is not None: p.alignment = align
    pf = p.paragraph_format
    if first is not None: pf.first_line_indent = first
    if after is not None: pf.space_after = after
    if line is not None: pf.line_spacing = line
    return p

def build(path, mode):
    d = Document()
    st = d.styles['Normal']; st.font.name = 'Times New Roman' if mode != 'nd30_sai' else 'Arial'; st.font.size = Pt(14 if mode.startswith('hd') else 13)
    s = d.sections[0]
    good = mode.endswith('dung')
    if good:
        s.page_width, s.page_height = Mm(210), Mm(297)
        s.top_margin = s.bottom_margin = Mm(20); s.left_margin = Mm(30); s.right_margin = Mm(15)
    else:
        s.page_width, s.page_height = Mm(215.9), Mm(279.4)
        s.top_margin = s.bottom_margin = Mm(25.4); s.left_margin = Mm(25.4); s.right_margin = Mm(25.4)
    body_sz = 14 if mode.startswith('hd') else 13
    if not good: body_sz = 12
    t = d.add_table(rows=1, cols=2)
    L, R = t.rows[0].cells
    L.paragraphs[0].text = ''; R.paragraphs[0].text = ''
    if mode.startswith('nd30'):
        para(L, 'UBND TỈNH ĐỒNG NAI', 13, b=False, align=A.CENTER)
        para(L, 'SỞ NỘI VỤ', 13, b=True if good else False, align=A.CENTER)
        para(L, 'Số: 05/QĐ-SNV' if good else 'Số 5/QĐ-snv', 13, align=A.CENTER)
        para(R, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 13 if good else 14, b=True, align=A.CENTER)
        para(R, 'Độc lập - Tự do - Hạnh phúc' if good else 'Độc lập – Tự do – Hạnh phúc', 14, b=True, align=A.CENTER)
        para(R, 'Đồng Nai, ngày 05 tháng 3 năm 2026' if good else 'Đồng Nai, ngày 5 tháng 2 năm 2026', 14, i=good, align=A.CENTER)
        para(d, 'QUYẾT ĐỊNH', 14, b=True, align=A.CENTER)
        para(d, 'Về việc ban hành Quy chế văn thư', 14, b=True, align=A.CENTER)
        para(d, 'GIÁM ĐỐC SỞ NỘI VỤ', 14, b=True, align=A.CENTER)
        para(d, 'Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư;', 14, i=good, first=Cm(1.27) if good else None, after=Pt(6) if good else Pt(0), align=A.JUSTIFY if good else None)
        para(d, 'QUYẾT ĐỊNH:', 14, b=True, align=A.CENTER)
        para(d, 'Điều 1. Ban hành kèm theo Quyết định này Quy chế công tác văn thư của Sở Nội vụ tỉnh Đồng Nai.', body_sz, b=good, first=Cm(1.27) if good else None, after=Pt(6) if good else Pt(0), align=A.JUSTIFY if good else None)
        para(d, 'Quyết định này có hiệu lực kể từ ngày ký. Chánh Văn phòng, Trưởng các phòng, đơn vị thuộc Sở chịu trách nhiệm thi hành Quyết định này.', body_sz, first=Cm(1.27) if good else None, after=Pt(6) if good else Pt(0), align=A.JUSTIFY if good else None, line=1.0 if good else 2.0)
        t2 = d.add_table(rows=1, cols=2); L2, R2 = t2.rows[0].cells
        para(L2, 'Nơi nhận:', 12, b=True, i=good)
        para(L2, '- Như Điều 1;', 11 if good else 12)
        para(L2, '- Lưu: VT, VP.' if good else '- UBND tỉnh;', 11)
        para(R2, 'KT. GIÁM ĐỐC', 14, b=True, align=A.CENTER)
        para(R2, 'PHÓ GIÁM ĐỐC', 14, b=True, align=A.CENTER)
        para(R2, '', 14); para(R2, '', 14)
        para(R2, 'Nguyễn Văn An' if good else 'TS. Nguyễn Văn An', 14, b=good, align=A.CENTER)
    else:
        para(L, 'TỈNH ỦY ĐỒNG NAI', 14, align=A.CENTER)
        para(L, 'BAN TỔ CHỨC', 14, b=True, align=A.CENTER)
        if good: para(L, '*', 14, align=A.CENTER)
        para(L, 'Số 06-BC/BTCTU' if good else 'Số: 6-BC/BTCTU', 14, align=A.CENTER)
        para(R, 'ĐẢNG CỘNG SẢN VIỆT NAM', 15 if good else 13, b=True, align=A.CENTER)
        para(R, 'Đồng Nai, ngày 03 tháng 02 năm 2026' if good else 'Đồng Nai, ngày 3 tháng 2 năm 2026', 14, i=True, align=A.CENTER)
        para(d, 'BÁO CÁO', 16 if good else 14, b=True, align=A.CENTER)
        para(d, 'kết quả công tác tổ chức xây dựng Đảng năm 2025', 14, b=True, align=A.CENTER)
        para(d, '-----', 14, align=A.CENTER)
        for txt in ['Thực hiện chương trình công tác năm 2025, Ban Tổ chức Tỉnh ủy báo cáo kết quả công tác tổ chức xây dựng Đảng như sau.', 'Công tác kiện toàn tổ chức bộ máy được triển khai đồng bộ, bảo đảm đúng quy định của Điều lệ Đảng và hướng dẫn của cấp trên.']:
            p = para(d, txt, body_sz if not good else 14, first=Mm(10) if good else None, after=Pt(6) if good else None, align=A.JUSTIFY if good else None)
            if good: p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.EXACTLY; p.paragraph_format.line_spacing = Pt(20)
        t2 = d.add_table(rows=1, cols=2); L2, R2 = t2.rows[0].cells
        para(L2, 'Nơi nhận:', 14, u=good, b=not good, i=not good)
        para(L2, '- Ban Tổ chức Trung ương,', 12)
        para(L2, '- Lưu Văn phòng.', 12)
        para(R2, 'T/M BAN TỔ CHỨC' if good else 'TM. BAN TỔ CHỨC', 14, b=True, align=A.CENTER)
        para(R2, 'TRƯỞNG BAN', 14, b=not good, align=A.CENTER)
        para(R2, '', 14)
        para(R2, 'Trần Thị Bình', 14, b=True, align=A.CENTER)
    d.save(path)

for m in ['nd30_sai', 'nd30_dung', 'hd05_sai', 'hd05_dung']:
    build(f'samples/{m}.docx', m)
print('ok')
