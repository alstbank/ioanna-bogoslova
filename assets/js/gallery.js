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
  var narrowMq = window.matchMedia ? window.matchMedia("(max-width: 760px)") : { matches: false };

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
  var lbWant = "";

  /* Кеш уже загруженных кадров: держим последние 12 картинок, чтобы
     листание было мгновенным и браузер не грузил их заново. */
  var cache = {};
  var cacheOrder = [];
  var CACHE_MAX = 12;

  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  /* compact = кадр 800 px (-md.jpg) для рамки на телефоне; полный - 1600 px */
  function photoUrl(key, i, compact) {
    var a = ALBUMS[key];
    return BASE + a.prefix + "-" + pad(a.order[i]) + (compact ? "-md" : "") + ".jpg";
  }

  function stageCompact() {
    return narrowMq.matches;
  }

  function photoPos(key, i) {
    var a = ALBUMS[key];
    return a.pos[a.order[i]] || "50% 50%";
  }

  function photoAlt(key, i) {
    var a = ALBUMS[key];
    return "Храм апостола Иоанна Богослова, " + a.what + " - фото " + (i + 1) + " из " + a.order.length;
  }

  function getImage(url) {
    var im = cache[url];
    if (im) return im;
    im = new Image();
    im.decoding = "async";
    im.src = url;
    cache[url] = im;
    cacheOrder.push(url);
    while (cacheOrder.length > CACHE_MAX) {
      var old = cacheOrder.shift();
      if (old !== url) delete cache[old];
    }
    return im;
  }

  function preload(key, i, compact) {
    var a = ALBUMS[key];
    var n = a.order.length;
    var k = ((i % n) + n) % n;
    var url = photoUrl(key, k, compact);
    var im = getImage(url);
    /* декодируем заранее, чтобы кадр не тормозил в момент показа */
    if (im.decode) im.decode().catch(function () {});
  }

  function preloadNeighbors() {
    if (!warmStarted) return;
    var compact = stageCompact();
    var d;
    for (d = -2; d <= 2; d++) {
      if (d !== 0) preload(current, index[current] + d, compact);
    }
    if (!lb.hidden) {
      for (d = -1; d <= 1; d++) preload(current, index[current] + d, false);
    }
  }

  function warm() {
    if (warmStarted) return;
    warmStarted = true;
    preloadNeighbors();
    var other = current === "ext" ? "int" : "ext";
    preload(other, index[other], stageCompact());
  }

  function syncStage() {
    var a = ALBUMS[current];
    var i = index[current];
    var n = a.order.length;
    var url = photoUrl(current, i, stageCompact());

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
    var full = photoUrl(current, i);
    var compact = photoUrl(current, i, true);
    lbImg.alt = photoAlt(current, i);
    lbCap.textContent = a.name;
    lbCount.textContent = (i + 1) + " / " + n;
    lbWant = full;

    /* на компьютере рамка и просмотр показывают один и тот же полный кадр */
    if (!stageCompact()) {
      if (lbImg.getAttribute("src") !== full) lbImg.src = full;
      return;
    }

    /* На телефоне полный кадр 1600 px может ещё грузиться: сначала показываем
       уже загруженный кадр 800 px, затем подменяем полным, когда он готов. */
    var ready = cache[full];
    if (ready && ready.complete && ready.naturalWidth) {
      if (lbImg.getAttribute("src") !== full) lbImg.src = full;
      return;
    }
    if (lbImg.getAttribute("src") !== compact) lbImg.src = compact;
    var im = getImage(full);
    var swap = function () {
      if (lbWant !== full) return;
      if (im.naturalWidth) lbImg.src = full;
    };
    if (im.complete && im.naturalWidth) swap();
    else im.addEventListener("load", swap);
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
    document.documentElement.classList.add("is-lb");
    requestAnimationFrame(function () {
      lb.classList.add("is-open");
    });
    document.body.style.overflow = "hidden";
    preloadNeighbors();
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove("is-open");
    lb.hidden = true;
    document.documentElement.classList.remove("is-lb");
    lbWant = "";
    document.body.style.overflow = "";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  /* мягкое появление нового кадра - через анимацию без пересчёта вёрстки */
  var popAnim = null;
  img.addEventListener("load", function () {
    if (reduce || !img.animate) return;
    if (popAnim && popAnim.cancel) popAnim.cancel();
    popAnim = img.animate([{ opacity: 0.35 }, { opacity: 1 }], {
      duration: 420,
      easing: "cubic-bezier(.16,1,.3,1)"
    });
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
    if (Date.now() - swipeAt < 400) return;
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

  /* свайп по большому кадру: кадр следует за пальцем и плавно возвращается */
  var stageX = null;
  var stageY = null;
  var stageLock = false;
  var swipeAt = 0;

  function stageReset() {
    img.style.transition = "transform .28s cubic-bezier(.16,1,.3,1)";
    img.style.transform = "";
  }

  stage.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) {
      stageX = e.touches[0].clientX;
      stageY = e.touches[0].clientY;
      stageLock = false;
      img.style.transition = "none";
    }
  }, { passive: true });
  stage.addEventListener("touchmove", function (e) {
    if (stageX === null || !e.touches || e.touches.length !== 1) return;
    var t = e.touches[0];
    var dx = t.clientX - stageX;
    var dy = t.clientY - stageY;
    if (!stageLock) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      stageLock = Math.abs(dx) > Math.abs(dy);
    }
    if (!stageLock) return;
    var shift = Math.max(-64, Math.min(64, dx * 0.36));
    img.style.transform = "translate3d(" + shift + "px,0,0)";
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (stageX === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    var dx = t ? t.clientX - stageX : 0;
    var dy = t ? t.clientY - stageY : 0;
    var moved = stageLock;
    stageX = null;
    stageY = null;
    stageLock = false;
    stageReset();
    if (moved && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      swipeAt = Date.now();
      go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  stage.addEventListener("touchcancel", function () {
    stageX = null;
    stageY = null;
    stageLock = false;
    stageReset();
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

  /* свайп в полноэкранном просмотре: кадр следует за пальцем */
  var lbX = null;
  var lbY = null;
  var lbLock = false;

  function lbReset() {
    lbImg.style.transition = "transform .28s cubic-bezier(.16,1,.3,1)";
    lbImg.style.transform = "";
  }

  lb.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) {
      lbX = e.touches[0].clientX;
      lbY = e.touches[0].clientY;
      lbLock = false;
      lbImg.style.transition = "none";
    }
  }, { passive: true });
  lb.addEventListener("touchmove", function (e) {
    if (lbX === null || !e.touches || e.touches.length !== 1) return;
    var t = e.touches[0];
    var dx = t.clientX - lbX;
    var dy = t.clientY - lbY;
    if (!lbLock) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      lbLock = Math.abs(dx) > Math.abs(dy);
    }
    if (!lbLock) return;
    var shift = Math.max(-80, Math.min(80, dx * 0.4));
    lbImg.style.transform = "translate3d(" + shift + "px,0,0)";
  }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (lbX === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    var dx = t ? t.clientX - lbX : 0;
    var dy = t ? t.clientY - lbY : 0;
    var moved = lbLock;
    lbX = null;
    lbY = null;
    lbLock = false;
    lbReset();
    if (moved && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.1) {
      go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  lb.addEventListener("touchcancel", function () {
    lbX = null;
    lbY = null;
    lbLock = false;
    lbReset();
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

  /* при смене ширины (поворот телефона) переключаем размер кадра рамки */
  if (narrowMq.addEventListener) {
    narrowMq.addEventListener("change", function () {
      lastStageUrl = "";
      render();
    });
  }

  syncStage();
})();
