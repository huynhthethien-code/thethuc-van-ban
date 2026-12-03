// Nút "Kiểm tra thể thức": bật/tắt khung kiểm tra bên phải văn bản
function GetUrlPath() {
  var e = decodeURI(document.location.toString());
  return e.indexOf('/') !== -1 ? e.substring(0, e.lastIndexOf('/')) : e;
}
function OnAddinLoad(ribbonUI) {
  if (typeof window.Application.ribbonUI !== 'object') window.Application.ribbonUI = ribbonUI;
  return true;
}
function OnAction(control) {
  if (control.Id !== 'btnTheThuc') return true;
  var app = window.Application, KEY = 'thethuc_pane_id';
  try {
    var id = app.PluginStorage.getItem(KEY), pane = null;
    if (id) { try { pane = app.GetTaskPane(id); } catch (e) { pane = null; } }
    if (!pane) {
      pane = app.CreateTaskPane(GetUrlPath() + '/ui/panel.html');
      app.PluginStorage.setItem(KEY, pane.ID);
      try { pane.DockPosition = 2; } catch (e) {} // 2 = bên phải
      pane.Visible = true;
    } else {
      pane.Visible = !pane.Visible;
    }
  } catch (e) {
    alert('Không mở được khung kiểm tra: ' + (e && e.message ? e.message : e));
  }
  return true;
}
function GetImage() { return 'images/icon.svg'; }
function GetScreentip() { return 'Kiểm tra thể thức văn bản'; }
function GetSupertip() { return 'Soát văn bản đang mở theo NĐ 30/2020/NĐ-CP hoặc HD 05-HD/VPTW. Tự sửa phông, cỡ chữ, kiểu chữ, lề, giãn dòng, số trang; hoàn tác bằng Ctrl+Z.'; }
