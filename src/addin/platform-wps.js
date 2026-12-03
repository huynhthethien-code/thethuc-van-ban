/* Nền tảng WPS Writer (JS加载项): đọc và sửa thẳng trên tài liệu đang mở qua object model. */
(function () {
  function app() {
    if (window.Application) return window.Application;
    if (window.wps && wps.WpsApplication) return wps.WpsApplication();
    return null;
  }
  function doc() {
    var a = app(); if (!a) throw new Error('Không kết nối được với WPS.');
    var d = a.ActiveDocument; if (!d) throw new Error('Chưa có văn bản nào đang mở.');
    return d;
  }
  var last = null;
  window.THETHUC_PLATFORM = {
    name: 'wps',
    footNote: 'Tự sửa ghi thẳng vào văn bản đang mở, hoàn tác được bằng Ctrl+Z. Bấm vào một lỗi để nhảy tới đoạn đó.',
    ready: function (cb) { setTimeout(function () { cb(app() ? null : 'Trang này cần mở từ tab "Thể thức VB" trong WPS Writer.'); }, 0); },
    canFix: function () { return true; },
    check: function (regime) {
      last = TheThuc.analyzeOM(doc(), {regime: regime, fix: true, dry: true});
      return last;
    },
    fix: function (regime) {
      var a = app(), d = doc(), undo = false;
      try { a.UndoRecord.StartCustomRecord('Sửa thể thức văn bản'); undo = true; } catch (e) {}
      try { TheThuc.analyzeOM(d, {regime: regime, fix: true}); }
      finally { if (undo) try { a.UndoRecord.EndCustomRecord(); } catch (e) {} }
      return 'Đã sửa xong' + (undo ? ' (Ctrl+Z một lần để hoàn tác).' : '.') + ' Các mục còn lại cần sửa tay.';
    },
    openFixed: null,
    goto: function (it) {
      if (!last || it.bi == null) return false;
      var b = last.blockList[it.bi]; if (!b) return false;
      try { b.rng.Select(); try { app().ActiveWindow.ScrollIntoView(b.rng, true); } catch (e) {} return true; } catch (e) { return false; }
    }
  };
})();
