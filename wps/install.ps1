# Cai add-in "Kiem tra the thuc van ban" vao WPS Office (Windows)
# Chay: bam dup install.bat  |  Go cai dat: install.bat -Uninstall
param([switch]$Uninstall)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'
$Name = 'thethuc'; $Version = '1.0.0'; $Dir = "${Name}_${Version}"
$Src = Join-Path $PSScriptRoot $Dir
$Root = Join-Path $env:APPDATA 'kingsoft\wps\jsaddons'
$Pub = Join-Path $Root 'publish.xml'
$Dest = Join-Path $Root $Dir

if (Get-Process -Name wps,wpsoffice,et,wpp -ErrorAction SilentlyContinue) {
  Write-Host 'Hãy đóng hết WPS trước khi cài (lưu văn bản đang mở), rồi chạy lại.' -ForegroundColor Yellow
  Read-Host 'Nhấn Enter để thoát'; exit 1
}
New-Item -ItemType Directory -Force -Path $Root | Out-Null

$xml = New-Object System.Xml.XmlDocument
if (Test-Path $Pub) {
  Copy-Item $Pub "$Pub.bak" -Force
  try { $xml.Load($Pub) } catch { $xml.LoadXml('<jsplugins/>') }
} else { $xml.LoadXml('<jsplugins/>') }
if (-not $xml.DocumentElement) { $xml.LoadXml('<jsplugins/>') }
$rootEl = $xml.DocumentElement
foreach ($tag in @('jsplugin','jspluginonline')) {
  foreach ($n in @($rootEl.GetElementsByTagName($tag))) { if ($n.GetAttribute('name') -eq $Name) { $rootEl.RemoveChild($n) | Out-Null } }
}
Get-ChildItem $Root -Directory -Filter "${Name}_*" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force

if ($Uninstall) {
  $xml.Save($Pub)
  Write-Host 'Đã gỡ add-in Kiểm tra thể thức khỏi WPS.' -ForegroundColor Green
  Read-Host 'Nhấn Enter để thoát'; exit 0
}

if (-not (Test-Path $Src)) { Write-Host "Không thấy thư mục $Dir cạnh file cài đặt." -ForegroundColor Red; Read-Host 'Nhấn Enter để thoát'; exit 1 }
Copy-Item $Src $Dest -Recurse -Force
$el = $xml.CreateElement('jsplugin')
foreach ($kv in @(@('name',$Name),@('type','wps'),@('url',$Dir),@('version',$Version),@('enable','enable_dev'),@('install','null'),@('customDomain',''))) { $el.SetAttribute($kv[0], $kv[1]) }
$rootEl.AppendChild($el) | Out-Null
$xml.Save($Pub)
Write-Host 'Đã cài xong. Mở WPS Writer, sẽ thấy tab "Thể thức VB".' -ForegroundColor Green
Read-Host 'Nhấn Enter để thoát'
