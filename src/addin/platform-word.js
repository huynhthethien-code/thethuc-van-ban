/* Nền tảng Microsoft Word (Office.js): lấy file .docx đang mở, kiểm tra bằng lõi docx, ghi đè bản đã sửa. */
(function () {
  var readyCbs = [], readyErr = null, isReady = false;
  function onReady(err) { isReady = true; readyErr = err || null; readyCbs.splice(0).forEach(function (f) { f(readyErr); }); }
  if (/Trident|MSIE/.test(navigator.userAgent)) setTimeout(function () { onReady('Bản Office này dùng trình duyệt IE cũ, add-in không chạy được. Cần Microsoft 365 hoặc Office 2021 trở lên.'); }, 0);
  else if (!window.Office) setTimeout(function () { onReady('Không tải được Office.js. Hãy mở add-in bên trong Word và kiểm tra kết nối Internet.'); }, 0);
  else Office.onReady(function (info) { onReady(info.host === Office.HostType.Word ? null : 'Add-in này chỉ chạy trong Word.'); });

  function getDocx() {
    return new Promise(function (ok, no) {
      Office.context.document.getFileAsync(Office.FileType.Compressed, {sliceSize: 4194304}, function (res) {
        if (res.status !== Office.AsyncResultStatus.Succeeded) return no(new Error('Không đọc được tài liệu: ' + res.error.message));
        var file = res.value, n = file.sliceCount, parts = [], got = 0;
        function next(i) {
          file.getSliceAsync(i, function (sr) {
            if (sr.status !== Office.AsyncResultStatus.Succeeded) { file.closeAsync(); return no(new Error('Không đọc được tài liệu: ' + sr.error.message)); }
            parts[i] = sr.value.data; got++;
            if (got === n) {
              file.closeAsync();
              var len = parts.reduce(function (s, p) { return s + p.length; }, 0), u = new Uint8Array(len), o = 0;
              parts.forEach(function (p) { u.set(p, o); o += p.length; });
              ok(u.buffer);
            } else next(i + 1);
          });
        }
        next(0);
      });
    });
  }
  function b64(u8) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return btoa(s);
  }
  var lastOut = null;
  var MM = 2.834645669;
  window.THETHUC_PLATFORM = {
    name: 'word',
    footNote: 'Nên lưu văn bản trước khi bấm Tự sửa. Có thể hoàn tác bằng Ctrl+Z. Bấm vào một lỗi để nhảy tới đoạn đó.',
    ready: function (cb) { if (isReady) cb(readyErr); else readyCbs.push(cb); },
    canFix: function () { return !!lastOut; },
    check: function (regime) {
      return getDocx().then(function (buf) { return TheThuc.analyzeDocx(buf, {regime: regime, fix: true}); }).then(function (r) { lastOut = r.out; return r; });
    },
    fix: function (regime, res) {
      if (!lastOut) return Promise.reject(new Error('Hãy bấm Kiểm tra trước.'));
      var data = b64(lastOut);
      var req = Office.context.requirements;
      var full = req.isSetSupported('WordApi', '1.5') || req.isSetSupported('WordApiHiddenDocument', '1.5');
      return Word.run(function (ctx) {
        if (full) ctx.document.insertFileFromBase64(data, 'Replace', {importTheme: true, importStyles: true, importParagraphSpacing: true, importPageColor: true});
        else ctx.document.body.insertFileFromBase64(data, 'Replace');
        return ctx.sync();
      }).then(function () {
        // Word cũ không chép lề trang theo nội dung chèn: đặt lại lề qua PageSetup nếu có
        if (!req.isSetSupported('WordApiDesktop', '1.3')) return full ? null : 'Đã sửa nội dung. Bản Word này không cho add-in chỉnh lề trang; hãy kiểm tra lại lề.';
        var lim = TheThuc.RULES[(res && res.regime) || 'nd30'].margins, to = {top: 20, bottom: 20, left: 30, right: 15};
        return Word.run(function (ctx) {
          var secs = ctx.document.sections; secs.load('items/pageSetup'); return ctx.sync().then(function () {
            secs.items.forEach(function (s) {
              var p = s.pageSetup;
              ['top', 'bottom', 'left', 'right'].forEach(function (k) { var v = p[k + 'Margin'] / MM; if (v < lim[k][0] - 0.5 || v > lim[k][1] + 0.5) p[k + 'Margin'] = to[k] * MM; });
            });
            return ctx.sync();
          });
        }).then(function () { return null; }, function () { return null; });
      }).catch(function (e) {
        if (req.isSetSupported('WordApi', '1.3')) {
          return Word.run(function (ctx) { ctx.application.createDocument(data).open(); return ctx.sync(); })
            .then(function () { return 'Word không cho ghi đè trực tiếp nên đã mở bản đã sửa ở cửa sổ mới. Hãy lưu bản đó.'; });
        }
        throw e;
      });
    },
    openFixed: function () {
      if (!lastOut) return Promise.reject(new Error('Hãy bấm Kiểm tra trước.'));
      var data = b64(lastOut);
      return Word.run(function (ctx) { ctx.application.createDocument(data).open(); return ctx.sync(); })
        .then(function () { return 'Đã mở bản đã sửa ở cửa sổ mới. Văn bản gốc giữ nguyên.'; });
    },
    goto: function (it) {
      var s = (it.sample || '').trim(); if (!s) return false;
      var tries = [s.slice(0, 120), s.slice(0, 40), s.split(' ').slice(0, 4).join(' ')].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      function attempt(k) {
        if (k >= tries.length) return false;
        return Word.run(function (ctx) {
          var rs = ctx.document.body.search(tries[k], {matchCase: true}); rs.load('items');
          return ctx.sync().then(function () { if (!rs.items.length) return false; rs.items[0].select(); return ctx.sync().then(function () { return true; }); });
        }).then(function (ok) { return ok || attempt(k + 1); }, function () { return attempt(k + 1); });
      }
      return attempt(0);
    }
  };
})();
