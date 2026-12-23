/* 头像展示只读取当前数据；历史消息不再回写旧头像。 */
(function () {
  "use strict";

  var DEFAULT_AV =
    "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2080%2080%22%3E%3Crect%20width%3D%2280%22%20height%3D%2280%22%20fill%3D%22%23f7f8fa%22%2F%3E%3Ccircle%20cx%3D%2240%22%20cy%3D%2229%22%20r%3D%2214%22%20fill%3D%22none%22%20stroke%3D%22%235a5e66%22%20stroke-width%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M12%2076c4-17%2014-26%2028-26s24%209%2028%2026%22%20fill%3D%22none%22%20stroke%3D%22%235a5e66%22%20stroke-width%3D%221.5%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E";

  function imageSrc(value) {
    if (typeof value !== "string") return "";
    var src = value.trim();
    if (!src || src === "null" || src === "undefined") return "";
    if (src.charAt(0) === "<") {
      var match = src.match(/src=["']([^"']+)["']/);
      src = match ? match[1] : "";
    }
    try {
      if (window.__akiniIsDefaultAvatarToken && window.__akiniIsDefaultAvatarToken(src)) return "";
    } catch (e) {}
    return /^(data:|https?:|blob:)/i.test(src) ? src : "";
  }

  function currentMyAvatar() {
    try {
      return window.getMyAvatarSrc ? window.getMyAvatarSrc() : "";
    } catch (e) {
      return "";
    }
  }

  function currentTaAvatar() {
    try {
      var home = window.akiniContacts && window.akiniContacts.getHomeAvatars();
      var id = home && home.right;
      return window.getTaAvatarSrc ? window.getTaAvatarSrc(id) : "";
    } catch (e) {
      return "";
    }
  }

  function setImage(cell, src, imageId) {
    if (!cell) return;
    var img = cell.tagName === "IMG" ? cell : cell.querySelector("img");
    if (!img) {
      img = document.createElement("img");
      if (imageId) img.id = imageId;
      img.alt = "";
      img.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:50%;display:block";
      cell.appendChild(img);
    }
    if (!img.__akiniAvatarFallback) {
      img.__akiniAvatarFallback = true;
      img.addEventListener("error", function () {
        if (img.getAttribute("src") !== DEFAULT_AV) img.setAttribute("src", DEFAULT_AV);
      });
    }
    var next = src || DEFAULT_AV;
    if (img.getAttribute("src") !== next) img.setAttribute("src", next);
    img.style.display = "block";
  }

  window.__akiniApplyHomeAvatars = function (newMy) {
    var my = imageSrc(newMy) || currentMyAvatar() || DEFAULT_AV;
    var ta = currentTaAvatar() || DEFAULT_AV;
    var left = my;
    var right = ta;
    try {
      if (window.isSwapped && window.isSwapped()) {
        left = ta;
        right = my;
      }
    } catch (e) {}
    setImage(document.getElementById("avatarLeft"), left);
    setImage(document.getElementById("avatarRight"), right);
    setImage(document.getElementById("myAvatarPreviewBeautify"), my);
    var s1 = document.getElementById("s1AvatarImg") || document.getElementById("s1AvatarCircle");
    setImage(s1, my, "s1AvatarImg");
  };

  window.syncGlobalMyAvatar = function () {
    window.__akiniApplyHomeAvatars("");
  };
  function refreshAllAvatarViews() {
    window.__akiniApplyHomeAvatars("");
    if (typeof window.__akiniRefreshAvatarViews === "function") window.__akiniRefreshAvatarViews();
  }

  window.addEventListener("akini-avatar-changed", refreshAllAvatarViews);
  window.addEventListener("akini-storage-restored", refreshAllAvatarViews);
  window.addEventListener("pageshow", function () {
    window.__akiniApplyHomeAvatars("");
  });
  window.__akiniOnVisible(function () {
    window.__akiniApplyHomeAvatars("");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", window.syncGlobalMyAvatar, { once: true });
  } else {
    window.syncGlobalMyAvatar();
  }
})();
