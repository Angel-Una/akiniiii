
/* ===== 后台保活与后台防挂起系统 =====
 * 一个开关 → 一条极低音量循环音频 + 媒体会话 → 后台保活与系统灵动岛。
 * 音频源用本地生成的静音 WAV（core-helpers.js 的 __akiniSilentUrl），离线可用，不依赖远程文件。
 * 音频不能设为 muted，否则系统不会把它识别为媒体播放，也就不会触发灵动岛。
 * 网易云开始播放时会暂停保活轨，避免两路音频同时占用媒体会话。
 * 关掉开关后不再自动恢复，只有用户重新打开才会启动。
 */
(function () {
  "use strict";
  var KEY = "keepaliveAudioEnabled";
  var AKINI_KEY = "akini_toggle_keepAliveToggle";

  function _isEnabled() {
    try {
      return (
        localStorage.getItem(KEY) === "true" || localStorage.getItem(AKINI_KEY) === "1"
      );
    } catch (e) {
      return false;
    }
  }

  function _setEnabled(val) {
    try {
      localStorage.setItem(KEY, String(val));
      localStorage.setItem(AKINI_KEY, val ? "1" : "0");
    } catch (e) {}
  }

  function _start() {
    try {
      if (typeof window.startKeepAliveIsland === "function") {
        window.startKeepAliveIsland();
      } else if (typeof window._akiniKeepAliveAudioStart === "function") {
        window._akiniKeepAliveAudioStart();
      }
    } catch (e) {}
    try {
      if (typeof window.requestWakeLock === "function") window.requestWakeLock();
    } catch (e) {}
  }

  function _stop() {
    try {
      if (typeof window._akiniKeepAliveAudioStop === "function") {
        window._akiniKeepAliveAudioStop();
      }
    } catch (e) {}
    try {
      if (typeof window.stopKeepAliveIsland === "function") window.stopKeepAliveIsland();
    } catch (e) {}
    try {
      if (typeof window.releaseWakeLock === "function") window.releaseWakeLock();
    } catch (e) {}
  }

  function _updateUI() {
    var toggle = document.getElementById("keepAliveToggle");
    if (toggle) toggle.classList.toggle("on", _isEnabled());
  }

  /* 统一落地：两套键 + class + 音频 + 唤醒锁 + 保活岛，一次写齐 */
  function _applyState(on, silent) {
    _setEnabled(on);
    var toggle = document.getElementById("keepAliveToggle");
    if (toggle) toggle.classList.toggle("on", on);
    if (on) _start();
    else _stop();
    _updateUI();
    if (!silent && typeof window.showNotification === "function") {
      window.showNotification(on ? "后台保活已开启 🎵" : "后台保活已关闭", on ? "success" : "info", on ? 2000 : 1500);
    }
  }

  /* 点击仲裁：等 core 的处理器跑完后统一写回结果 */
  document.addEventListener(
    "click",
    function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest("#keepAliveToggle") : null;
      if (!el) return;
      var wasOn = el.classList.contains("on");
      /* 用户手动点了，标记为手动设置，启动纠偏不再重置 */
      try { localStorage.setItem("akini_toggle_keepAliveToggle_user", "1"); } catch (e) {}
      setTimeout(function () {
        _applyState(!wasOn);
      }, 0);
    },
    true,
  );

  /* 切回前台：如音频被系统暂停则恢复 */
  if (typeof window.__akiniOnVisible === "function") {
    window.__akiniOnVisible(function () {
      if (_isEnabled()) _start();
    });
  } else {
    document.addEventListener("visibilitychange", function () {
      if (_isEnabled() && document.visibilityState === "visible") _start();
    });
  }

  /* 页面加载：按权威状态恢复 class，开了就启动 */
  function __akiniKeepaliveInit() {
    _setEnabled(_isEnabled()); /* 两套 key 归一 */
    _updateUI();
    if (_isEnabled()) _start();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", __akiniKeepaliveInit);
  } else {
    __akiniKeepaliveInit();
  }
})();
