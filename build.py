"""Build toàn bộ: trang web (index.html), add-in Word (thethuc/ + manifest.xml), add-in WPS (wps/), gói tải về (downloads/).
Chạy: npm install && python3 build.py   (BASE_URL lấy từ biến môi trường hoặc mặc định GitHub Pages)"""
import os, shutil, subprocess, base64, zipfile

R = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(R, 'src')
BASE = os.environ.get('BASE_URL', 'https://huynhthethien-code.github.io/thethuc-van-ban').rstrip('/')
ORIGIN = '/'.join(BASE.split('/')[:3])
NM = os.path.join(R, 'node_modules')

def rd(*p): return open(os.path.join(*p), encoding='utf-8').read()
def wr(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(text)
def es(code):
    r = subprocess.run(['npx', 'esbuild', '--loader=js', '--target=chrome58,safari12', '--log-level=error'], input=code.encode(), capture_output=True, cwd=R)
    if r.returncode: raise SystemExit(r.stderr.decode())
    return r.stdout.decode()

core_raw = rd(S, 'core.js')
core = es(core_raw)
jszip = rd(NM, 'jszip/dist/jszip.min.js')
pdf = rd(NM, 'pdfjs-dist/build/pdf.min.js')
pdfw = rd(NM, 'pdfjs-dist/build/pdf.worker.min.js')
for x in (core, jszip, pdf, pdfw): assert '</script' not in x.lower()

# ---------- Trang web (bản tự chứa, chạy offline) ----------
page = rd(S, 'web', 'page.html')
sample = base64.b64encode(open(os.path.join(S, 'tests', 'samples', 'nd30_sai.docx'), 'rb').read()).decode()
cdn = '<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>'
assert cdn in page
page = page.replace(cdn, '<script>' + jszip + '\n</script>\n<script>' + pdf + '\n</script>\n<script>' + pdfw + '\n</script>')
page = page.replace('if (!pdfReady) pdfReady = (async () => {', 'if (!pdfReady && window.pdfjsLib && window.pdfjsWorker) pdfReady = Promise.resolve();\n  if (!pdfReady) pdfReady = (async () => {')
page = page.replace('/*CORE*/', core_raw).replace('/*SAMPLE*/', sample)
page = page.replace('File được xử lý ngay trên trình duyệt, không gửi lên máy chủ.</p>', 'File được xử lý ngay trên trình duyệt, không gửi lên máy chủ. <a href="huong-dan.html">Cài add-in cho Word và WPS</a>.</p>')
assert 'huong-dan.html' in page
wr(os.path.join(R, 'index.html'), page)
wr(os.path.join(R, 'huong-dan.html'), rd(S, 'web', 'huong-dan.html').replace('{{BASE}}', BASE))

# ---------- Tool đặt tên hồ sơ ----------
nc = rd(S, 'naming', 'naming-core.js'); assert '</script' not in nc.lower()
wr(os.path.join(R, 'dat-ten-ho-so.html'), rd(S, 'naming', 'page.html').replace('/*CORE*/', nc))

# ---------- Khung kiểm tra (taskpane) ----------
panel = rd(S, 'addin', 'panel.html')
def build_panel(head, libs, platform):
    return panel.replace('<!--HEAD-->', head).replace('/*LIBS*/', libs).replace('/*CORE*/', core).replace('/*PLATFORM*/', es(platform))

# ---------- Word ----------
WD = os.path.join(R, 'thethuc'); shutil.rmtree(WD, ignore_errors=True)
office = '<script src="https://appsforoffice.microsoft.com/lib/1/hosted/office.js"></script>'
wr(os.path.join(WD, 'taskpane.html'), build_panel(office, jszip, rd(S, 'addin', 'platform-word.js')))
wr(os.path.join(WD, 'commands.html'), '<!DOCTYPE html><html><head><meta charset="utf-8">' + office + '<script>Office.onReady(function(){});</script></head><body></body></html>')
os.makedirs(os.path.join(WD, 'assets'))
for n in (16, 32, 64, 80, 128): shutil.copy(os.path.join(S, 'addin', 'assets', 'icon-%d.png' % n), os.path.join(WD, 'assets'))
manifest = rd(S, 'addin', 'word-manifest.xml').replace('     Thay toàn bộ https://YOUR-HOST/thethuc bằng địa chỉ HTTPS nơi đặt thư mục word/ trước khi cài. -->', '     Bản dựng sẵn cho ' + BASE + ' -->').replace('https://YOUR-HOST/thethuc', BASE + '/thethuc').replace('<AppDomain>https://YOUR-HOST</AppDomain>', '<AppDomain>' + ORIGIN + '</AppDomain>')
manifest = manifest.replace('<SupportUrl DefaultValue="' + BASE + '/thethuc/huong-dan.html"/>', '<SupportUrl DefaultValue="' + BASE + '/huong-dan.html"/>').replace('DefaultValue="' + BASE + '/thethuc/huong-dan.html"', 'DefaultValue="' + BASE + '/huong-dan.html"')
assert 'YOUR-HOST' not in manifest
wr(os.path.join(R, 'manifest.xml'), manifest)

# ---------- WPS ----------
WP = os.path.join(R, 'wps'); shutil.rmtree(WP, ignore_errors=True)
PS = os.path.join(WP, 'thethuc_1.0.0')
shutil.copytree(os.path.join(S, 'addin', 'wps-src'), PS)
wr(os.path.join(PS, 'ui', 'panel.html'), build_panel('', '', rd(S, 'addin', 'platform-wps.js')))
os.makedirs(os.path.join(PS, 'images')); shutil.copy(os.path.join(S, 'addin', 'assets', 'icon.svg'), os.path.join(PS, 'images'))
for a, b in [('wps-install.ps1', 'install.ps1'), ('wps-install.bat', 'install.bat'), ('wps-uninstall.bat', 'uninstall.bat'), ('wps-install.sh', 'install.sh')]:
    shutil.copy(os.path.join(S, 'addin', a), os.path.join(WP, b))
os.chmod(os.path.join(WP, 'install.sh'), 0o755)

# ---------- Gói tải về ----------
DL = os.path.join(R, 'downloads'); shutil.rmtree(DL, ignore_errors=True); os.makedirs(DL)
def zipdir(zpath, root, arc):
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        for dp, _, fs in os.walk(root):
            for f in sorted(fs):
                full = os.path.join(dp, f); rel = os.path.relpath(full, root)
                zi = zipfile.ZipInfo(os.path.join(arc, rel).replace(os.sep, '/'), (2026, 12, 3, 0, 0, 0))
                zi.compress_type = zipfile.ZIP_DEFLATED
                zi.external_attr = (0o755 if f.endswith('.sh') else 0o644) << 16
                z.writestr(zi, open(full, 'rb').read())
zipdir(os.path.join(DL, 'thethuc-wps-addin.zip'), WP, 'WPS-addin')
shutil.copy(os.path.join(R, 'manifest.xml'), os.path.join(DL, 'manifest.xml'))
shutil.copy(os.path.join(R, 'index.html'), os.path.join(DL, 'kiem-tra-the-thuc-van-ban.html'))
shutil.copy(os.path.join(R, 'dat-ten-ho-so.html'), os.path.join(DL, 'dat-ten-ho-so.html'))
print('Đã build cho', BASE)
