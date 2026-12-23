(function () {
  "use strict";
  if (window.__akiniAvatarSwapReady) return;
  window.__akiniAvatarSwapReady = true;

  var KEY = "akini_swap_avatar_pos";

  function readState() {
    try {
      var v = localStorage.getItem(KEY);
      return v === "1" || v === "true" || v === true;
    } catch (e) {
      return false;
    }
  }

  var _lastApplied = null;
  var _mergeTimer = null;
  var _mergedForce = false;
  function doRefresh(force) {
    var state = readState();
    if (!force && _lastApplied === state) return;
    _lastApplied = state;
    try {
      window.reapplyAvatarSwap();
    } catch (e) {}
  }
  function refresh(force) {
    if (force) _mergedForce = true;
    if (_mergeTimer) return;
    _mergeTimer = setTimeout(function () {
      _mergeTimer = null;
      var f = _mergedForce;
      _mergedForce = false;
      doRefresh(f);
    }, 120);
  }
  window.__akiniApplyAvatarSwap = function () {
    refresh(true);
  };

  /* 开关点击兜底：core 未接管（状态没变）时补一次状态切换再重渲染。
     必须在捕获阶段记录点击前状态，否则 core 的元素级处理器会先改状态。 */
  var pendingState = null;
  document.addEventListener(
    "click",
    function (e) {
      var t = e.target && e.target.closest ? e.target.closest("#swapAvatarPosToggle,#swapAvatarRow") : null;
      if (!t) return;
      pendingState = readState();
    },
    true,
  );
  document.addEventListener(
    "click",
    function (e) {
      var t = e.target && e.target.closest ? e.target.closest("#swapAvatarPosToggle,#swapAvatarRow") : null;
      if (!t) return;
      var before = pendingState;
      pendingState = null;
      setTimeout(function () {
        if (before !== null && readState() === before) {
          try {
            localStorage.setItem(KEY, before ? "0" : "1");
          } catch (err) {}
        }
        refresh(true);
      }, 60);
    },
    false,
  );

  var _forceOnce = function () {
    refresh(true);
  };
  ["DOMContentLoaded", "load"].forEach(function (ev) {
    if (document.readyState === "complete" && ev === "load") {
      _forceOnce();
      return;
    }
    window.addEventListener(ev, _forceOnce);
  });
  window.addEventListener("akini-img-ready", function () {
    refresh(false);
  });
  window.addEventListener("akini-storage-restored", _forceOnce);
  window.__akiniOnVisible(function () {
    refresh(false);
  });
  window.addEventListener("pageshow", function () {
    refresh(false);
  });
  var _rzTimer = null;
  window.addEventListener("resize", function () {
    if (_rzTimer) clearTimeout(_rzTimer);
    _rzTimer = setTimeout(function () {
      refresh(false);
    }, 300);
  });

  refresh(true);
})();
