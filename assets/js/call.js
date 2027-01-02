/* Окно «Позвонить в храм»: два номера с подписями, звонок в один тап и копирование */
(function () {
  "use strict";

  var box = document.getElementById("callbox");
  if (!box) return;

  var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-call]"));
  var closeEls = Array.prototype.slice.call(box.querySelectorAll("[data-call-close]"));
  var copyBtns = Array.prototype.slice.call(box.querySelectorAll("[data-copy]"));
  var card = box.querySelector(".callbox__card");
  var lastFocus = null;

  function focusable() {
    return Array.prototype.slice.call(
      box.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return el.offsetParent !== null;
    });
  }

  function openBox() {
    if (!box.hidden) return;
    lastFocus = document.activeElement;
    box.hidden = false;
    requestAnimationFrame(function () {
      box.classList.add("is-open");
    });
    document.body.style.overflow = "hidden";
    var first = box.querySelector(".callbox__num");
    if (first) first.focus({ preventScroll: true });
  }

  function closeBox() {
    if (box.hidden) return;
    box.classList.remove("is-open");
    box.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("copy"));
      } catch (e) {
        reject(e);
      }
    });
  }

  triggers.forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openBox();
    });
  });

  closeEls.forEach(function (el) {
    el.addEventListener("click", closeBox);
  });

  copyBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      var label = btn.getAttribute("data-label") || btn.textContent;
      btn.setAttribute("data-label", label);
      copyText(text).then(function () {
        btn.textContent = "Скопировано";
        btn.classList.add("is-done");
      }).catch(function () {
        btn.textContent = "Выделите номер вручную";
        btn.classList.add("is-done");
      }).then(function () {
        window.setTimeout(function () {
          btn.textContent = label;
          btn.classList.remove("is-done");
        }, 1800);
      });
    });
  });

  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeBox();
      return;
    }
    if (e.key === "Tab") {
      var list = focusable();
      if (!list.length) return;
      var pos = list.indexOf(document.activeElement);
      var next = e.shiftKey ? pos - 1 : pos + 1;
      if (pos === -1) next = 0;
      if (next < 0) next = list.length - 1;
      if (next >= list.length) next = 0;
      e.preventDefault();
      list[next].focus();
    }
  });
})();
