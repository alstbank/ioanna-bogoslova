/* Альбом храма: листание фотографий и просмотр на весь экран */
(function () {
  "use strict";

  var album = document.getElementById("album");
  var stage = document.getElementById("albumStage");
  var img = document.getElementById("albumImg");
  var count = document.getElementById("albumCount");
  var bar = document.getElementById("albumBar");
  var lb = document.getElementById("lightbox");
  if (!album || !stage || !img || !count || !lb) return;

  var BASE = "assets/img/gallery/";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* порядок кадров - прогулкой: общие виды, детали, а не вразнобой.
     pos - куда смотрит кадр в рамке 3:2, чтобы не обрезать главное. */
  var ALBUMS = {
    ext: {
      name: "Снаружи",
      what: "снаружи",
      prefix: "ext",
      order: [1, 3, 5, 4, 18, 16, 15, 8, 14, 13, 17, 2, 22, 6, 7, 12, 9, 10, 11, 19, 20, 21, 23, 24, 25],
      pos: {
        4: "50% 30%", 6: "50% 35%", 7: "50% 35%", 9: "50% 30%",
        15: "50% 35%", 17: "50% 35%", 18: "50% 30%", 22: "50% 35%"
      }
    },
    int: {
      name: "Внутри",
      what: "внутри",
      prefix: "int",
      order: [27, 28, 29, 24, 1, 18, 17, 8, 9, 13, 10, 14, 15, 7, 12, 11, 21, 22, 25, 16, 4, 20, 19, 23, 26, 3, 2, 5, 6],
      pos: {
        2: "50% 35%", 3: "50% 30%", 4: "50% 30%", 7: "50% 30%",
        11: "50% 35%", 14: "50% 35%", 15: "50% 35%", 16: "50% 30%",
        17: "50% 35%", 19: "50% 30%", 20: "50% 30%", 21: "50% 30%",
        23: "50% 30%", 25: "50% 50%", 26: "50% 30%"
      }
    }
  };

  var current = "ext";
  var index = { ext: 0, int: 0 };
  var tabs = Array.prototype.slice.call(album.querySelectorAll(".album__tab"));
  var btnExpand = album.querySelector("[data-album-expand]");
  var btnPrev = stage.querySelector("[data-album-prev]");
  var btnNext = stage.querySelector("[data-album-next]");

  var lbImg = document.getElementById("lbImg");
  var lbCap = document.getElementById("lbCap");
  var lbCount = document.getElementById("lbCount");
  var lbPrev = lb.querySelector('[data-lb="prev"]');
  var lbNext = lb.querySelector('[data-lb="next"]');
  var lbClose = lb.querySelector('[data-lb="close"]');
  var lastFocus = null;
  var warmStarted = false;
  var lastStageUrl = img.getAttribute("src");

  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function photoUrl(key, i) {
    var a = ALBUMS[key];
    return BASE + a.prefix + "-" + pad(a.order[i]) + ".jpg";
  }

  function photoPos(key, i) {
    var a = ALBUMS[key];
    return a.pos[a.order[i]] || "50% 50%";
  }

  function photoAlt(key, i) {
    var a = ALBUMS[key];
    return "Храм апостола Иоанна Богослова, " + a.what + " - фото " + (i + 1) + " из " + a.order.length;
  }

  function preload(key, i) {
    var a = ALBUMS[key];
    var n = a.order.length;
    var k = ((i % n) + n) % n;
    var url = photoUrl(key, k);
    if (url !== lastStageUrl) {
      var im = new Image();
      im.src = url;
    }
  }

  function preloadNeighbors() {
    if (!warmStarted) return;
    preload(current, index[current] - 1);
    preload(current, index[current] + 1);
  }

  function warm() {
    if (warmStarted) return;
    warmStarted = true;
    preloadNeighbors();
    preload(current === "ext" ? "int" : "ext", index[current === "ext" ? "int" : "ext"]);
  }

  function syncStage() {
    var a = ALBUMS[current];
    var i = index[current];
    var n = a.order.length;
    var url = photoUrl(current, i);

    img.style.objectPosition = photoPos(current, i);
    img.alt = photoAlt(current, i);
    if (url !== lastStageUrl) {
      lastStageUrl = url;
      img.src = url;
    }
    count.textContent = (i + 1) + " / " + n;
    bar.style.transform = "scaleX(" + ((i + 1) / n) + ")";
    stage.setAttribute("aria-label", "Фото храма " + a.what);

    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-album") === current;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function syncLightbox() {
    var a = ALBUMS[current];
    var i = index[current];
    var n = a.order.length;
    var url = photoUrl(current, i);
    if (lbImg.getAttribute("src") !== url) lbImg.src = url;
    lbImg.alt = photoAlt(current, i);
    lbCap.textContent = a.name;
    lbCount.textContent = (i + 1) + " / " + n;
  }

  function render() {
    syncStage();
    if (!lb.hidden) syncLightbox();
    preloadNeighbors();
  }

  function go(delta) {
    var n = ALBUMS[current].order.length;
    index[current] = ((index[current] + delta) % n + n) % n;
    render();
  }

  function pick(key) {
    if (key === current || !ALBUMS[key]) return;
    current = key;
    render();
  }

  function openLightbox() {
    if (!lb.hidden) return;
    lastFocus = document.activeElement;
    syncLightbox();
    lb.hidden = false;
    requestAnimationFrame(function () {
      lb.classList.add("is-open");
    });
    document.body.style.overflow = "hidden";
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove("is-open");
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  /* мягкое появление нового кадра */
  img.addEventListener("load", function () {
    img.classList.remove("is-pop");
    if (reduce) return;
    void img.offsetWidth;
    img.classList.add("is-pop");
  });

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      pick(tab.getAttribute("data-album"));
    });
  });

  btnPrev.addEventListener("click", function (e) {
    e.stopPropagation();
    go(-1);
  });
  btnNext.addEventListener("click", function (e) {
    e.stopPropagation();
    go(1);
  });

  if (btnExpand) {
    btnExpand.addEventListener("click", openLightbox);
  }

  stage.addEventListener("click", function (e) {
    if (e.target.closest("button")) return;
    openLightbox();
  });

  stage.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox();
    }
  });

  /* свайп по большому кадру */
  var stageX = null;
  var stageY = null;
  stage.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) {
      stageX = e.touches[0].clientX;
      stageY = e.touches[0].clientY;
    }
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (stageX === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    var dx = t ? t.clientX - stageX : 0;
    var dy = t ? t.clientY - stageY : 0;
    stageX = null;
    stageY = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  lbPrev.addEventListener("click", function () {
    go(-1);
  });
  lbNext.addEventListener("click", function () {
    go(1);
  });
  lbClose.addEventListener("click", closeLightbox);

  lb.addEventListener("click", function (e) {
    if (e.target === lb) closeLightbox();
  });

  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") {
      closeLightbox();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "Tab") {
      var focusable = [lbPrev, lbNext, lbClose].filter(Boolean);
      if (!focusable.length) return;
      var pos = focusable.indexOf(document.activeElement);
      var nextPos = e.shiftKey ? pos - 1 : pos + 1;
      if (pos === -1) nextPos = 0;
      if (nextPos < 0) nextPos = focusable.length - 1;
      if (nextPos >= focusable.length) nextPos = 0;
      e.preventDefault();
      focusable[nextPos].focus();
    }
  });

  /* свайп в полноэкранном просмотре */
  var lbX = null;
  lb.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) lbX = e.touches[0].clientX;
  }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (lbX === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    var dx = t ? t.clientX - lbX : 0;
    lbX = null;
    if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* соседние кадры подгружаем, когда галерея уже близко к экрану */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          warm();
          io.disconnect();
        }
      });
    }, { rootMargin: "350px 0px" });
    io.observe(album);
  } else {
    warm();
  }

  syncStage();
})();
