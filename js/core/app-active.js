/* 联系人主动发消息：一个自续期的 setTimeout 串到底，与 ZY 的写法一致。
   开关或间隔变化时重新开一轮，新间隔立即生效；不再把"下次时间"存进 localStorage，
   否则改间隔/重开开关时会继续沿用旧排期，出现"超过设置时间一条都不发"。 */
(function () {
  "use strict";
  if (window.__akiniActiveEngineReady) return;
  window.__akiniActiveEngineReady = true;

  var timer = null;
  var dueAt = 0;
  var lastFiredAt = 0;

  /* 旧引擎用这几个全局定时器，清一次即可，避免两套同时跑出现重复消息 */
  function _killLegacy() {
    try {
      if (window.__activeMsgTimer) {
        clearTimeout(window.__activeMsgTimer);
        window.__activeMsgTimer = null;
      }
      if (window.__akiniActiveMsgTimer) {
        clearTimeout(window.__akiniActiveMsgTimer);
        window.__akiniActiveMsgTimer = null;
      }
    } catch (e) {}
    if (window._akiniActiveMsgAction) window._akiniActiveMsgAction = null;
  }

  /* 直接读存储，绕开 __akiniToggleOn 的「必须已有活跃联系人」限制：
     启动早期联系人还没水合时，那个限制会把开关误判成关闭。 */
  function _toggleOn() {
    try {
      return "1" === localStorage.getItem("akini_toggle_contactActiveMsgToggle");
    } catch (e) {
      return false;
    }
  }

  /* 用户设置的最小~最大分钟之间随机取一个间隔 */
  function _intervalMs() {
    var minM = parseFloat(localStorage.getItem("akini_num_activeMsgMin") || "");
    var maxM = parseFloat(localStorage.getItem("akini_num_activeMsgMax") || "");
    if (!(minM > 0)) minM = 5;
    if (!(maxM >= minM)) maxM = minM;
    return minM * 60e3 + Math.random() * (maxM - minM) * 60e3;
  }

  function _defaultContact() {
    try {
      var c = window.__akiniDefaultContact && window.__akiniDefaultContact();
      if (c && c.id != null) return c;
    } catch (e) {}
    return null;
  }

  /* 上一轮回复若因投递定时器被顶掉而永远停在"进行中"，
     之后每轮都会被 replyRoundBusy 挡住，一条都不会再发。
     超过 10 分钟的残留直接清掉。 */
  function _clearStaleRound(cid) {
    try {
      var m = window.__akiniPendingReplyMap;
      var p = m && m[cid];
      if (p && p.count > 0 && Date.now() - (p.ts || 0) > 10 * 60e3) delete m[cid];
    } catch (e) {}
  }

  function _fire() {
    var c = _defaultContact();
    if (!c) return;
    try {
      if (window._callState && window._callState.active) return;
    } catch (e) {}
    _clearStaleRound(c.id);
    try {
      if (window.__akiniMaybeActiveCall && window.__akiniMaybeActiveCall(c.id)) return;
    } catch (e) {}
    try {
      window.triggerTaReplyOnce(c.id);
    } catch (e) {
      try {
        console.warn("[主动发消息] 发送异常", e);
      } catch (e2) {}
    }
  }

  function _schedule(delay) {
    if (timer) clearTimeout(timer);
    timer = null;
    dueAt = 0;
    if (!_toggleOn()) return;
    if (!_defaultContact()) return;
    dueAt = Date.now() + delay;
    timer = setTimeout(function () {
      timer = null;
      dueAt = 0;
      lastFiredAt = Date.now();
      _fire();
      _schedule(_intervalMs());
    }, delay);
  }

  /* 开关 / 间隔变化：重新开一轮，新间隔立即生效 */
  function restart() {
    _killLegacy();
    lastFiredAt = Date.now();
    _schedule(_intervalMs());
  }
  window._akiniRescheduleActiveMsg = restart;
  window.__akiniRestartActiveMsg = restart;

  /* 回前台：排期正常就不动；定时器已被系统冻结失效才重新排并补发过期的一轮 */
  function _onVisible() {
    if (!_toggleOn()) return;
    if (timer && Date.now() < dueAt + 5000) return;
    if (timer) {
      clearTimeout(timer);
      timer = null;
      dueAt = 0;
    }
    if (lastFiredAt && Date.now() - lastFiredAt >= _intervalMs()) _fire();
    _schedule(_intervalMs());
  }
  window.__akiniOnVisible(_onVisible);

  /* 联系人数据还没恢复时先不排期，恢复后再排，避免空跑 */
  var tries = 0;
  var iv = setInterval(function () {
    tries += 1;
    if (!_toggleOn()) {
      if (tries > 40) clearInterval(iv);
      return;
    }
    if (_defaultContact() || tries > 40) {
      clearInterval(iv);
      _killLegacy();
      if (_defaultContact()) _schedule(_intervalMs());
    }
  }, 500);

  /* 其余三个主动行为开关由 core 写入，这里负责在点击后重排 */
  var WATCHED = ["contactActiveMsgToggle", "contactFriendsToggle", "contactIcityToggle", "contactMailToggle"];
  function _rearmAll() {
    restart();
    try {
      window._akiniRescheduleFriendsPost();
    } catch (e) {}
    try {
      window._akiniRescheduleIcityPost();
    } catch (e) {}
    try {
      if (window.akiniMailEngine && window.akiniMailEngine.resetAutoSend) window.akiniMailEngine.resetAutoSend();
    } catch (e) {}
  }
  document.addEventListener(
    "click",
    function (e) {
      var t = e.target;
      var sw = t && t.closest ? t.closest(".toggle-switch") : null;
      if (!sw || WATCHED.indexOf(sw.id) < 0) return;
      setTimeout(_rearmAll, 0);
    },
    false,
  );
})();
