/* Храм Иоанна Богослова · снег, сезон, появление блоков */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function isSummer() {
    return root.classList.contains("is-summer");
  }

  /* ---------- шапка и полоса прогресса ---------- */
  var bar = document.getElementById("bar");
  var progress = document.getElementById("progress");
  var totop = document.getElementById("totop");

  var onScroll = function () {
    if (bar) bar.classList.toggle("is-solid", window.scrollY > 90);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      progress.style.transform = "scaleX(" + p + ")";
    }
    if (totop) {
      totop.classList.toggle("is-on", window.scrollY > window.innerHeight * 0.85);
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  if (totop) {
    totop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* ---------- появление блоков ---------- */
  var items = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- статьи: на телефоне длинный список спрятан в папку ---------- */
  var folder = document.getElementById("articles-folder");
  var artGrid = document.getElementById("articles-grid");
  var foldMq = window.matchMedia("(max-width: 760px)");

  function setFolder(open) {
    if (!folder || !artGrid) return;
    folder.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      artGrid.classList.remove("is-folded");
      artGrid.classList.remove("is-opening");
      void artGrid.offsetWidth;
      artGrid.classList.add("is-opening");
    } else {
      artGrid.classList.remove("is-opening");
      artGrid.classList.add("is-folded");
    }
  }

  function syncFolder() {
    if (!folder || !artGrid) return;
    if (foldMq.matches) {
      folder.hidden = false;
      setFolder(false);
    } else {
      folder.hidden = true;
      folder.setAttribute("aria-expanded", "true");
      artGrid.classList.remove("is-folded");
      artGrid.classList.remove("is-opening");
    }
  }

  if (folder && artGrid) {
    syncFolder();
    folder.addEventListener("click", function () {
      setFolder(folder.getAttribute("aria-expanded") !== "true");
    });
    if (foldMq.addEventListener) foldMq.addEventListener("change", syncFolder);
    else if (foldMq.addListener) foldMq.addListener(syncFolder);
  }

  /* ---------- переключатель лето / зима ---------- */
  /* на пробе два переключателя (кленовый и берёзовый лист) - работают оба */
  var seasonBtns = Array.prototype.slice.call(document.querySelectorAll("[data-season]"));
  var seasonAt = -1e9;
  var waiting = false;

  function eachSeasonBtn(fn) {
    for (var b = 0; b < seasonBtns.length; b++) fn(seasonBtns[b]);
  }

  /* кадры другого сезона лежат с заглушкой вместо ссылки (data-src),
     чтобы не качать их тем, кто сезон не меняет */
  var BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  var heroSummer = document.querySelector(".hero__photo--summer");
  var figs = document.querySelectorAll(".season");
  var conn = navigator.connection || {};
  var slowNet = conn.saveData || /2g/.test(conn.effectiveType || "");

  function isLoaded(img) {
    return img.classList.contains("is-loaded");
  }

  function summerShot(fig) {
    return fig.querySelector(".season__img--summer");
  }

  function winterShot(fig) {
    return fig.querySelector(".season__img--winter");
  }

  function isSummerPicture(img) {
    return img.classList.contains("season__img--summer") ||
      (!!img.parentNode && img.parentNode.classList.contains("hero__photo--summer"));
  }

  /* ставим настоящую ссылку; true - кадр уже на месте */
  function request(el) {
    var img = el && el.tagName === "IMG" ? el : (el ? el.querySelector("img") : null);
    if (!img) return true;
    var src = img.getAttribute("data-src");
    if (src) {
      var source = el.querySelector("source[data-srcset]");
      if (source) {
        source.srcset = source.getAttribute("data-srcset");
        source.removeAttribute("data-srcset");
      }
      img.src = src;
      img.removeAttribute("data-src");
    }
    return isLoaded(img);
  }

  function requestAll(summer) {
    var i;
    if (summer) {
      if (heroSummer) request(heroSummer);
      for (i = 0; i < figs.length; i++) request(summerShot(figs[i]));
    } else {
      for (i = 0; i < figs.length; i++) request(winterShot(figs[i]));
    }
  }

  /* читалки экрана: неактуальный сезон скрыт */
  function syncAria() {
    var summer = isSummer();
    var all = document.querySelectorAll(".hero__photo img, .season__img");
    for (var i = 0; i < all.length; i++) {
      all[i].setAttribute("aria-hidden", isSummerPicture(all[i]) !== summer ? "true" : "false");
    }
  }

  /* кадр догрузился: показываем его и плавно меняем в рамке */
  document.addEventListener("load", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || img.naturalWidth < 2) return;
    img.classList.add("is-loaded");
    var fig = img.closest(".season");
    if (fig) {
      fig.classList.add(img === summerShot(fig) ? "has-summer" : "has-winter");
      if (fig.style.getPropertyValue("--fade")) {
        void fig.offsetWidth;
        fig.style.removeProperty("--fade");
      }
    }
    syncAria();
  }, true);

  function applySeason(summer, save) {
    if (summer !== isSummer()) seasonAt = performance.now();
    root.classList.toggle("is-summer", summer);
    eachSeasonBtn(function (btn) {
      var name = btn.getAttribute("data-name");
      btn.setAttribute("aria-pressed", summer ? "true" : "false");
      btn.title = (name ? name + " · " : "") + (summer ? "сейчас лето - нажмите, чтобы вернуть зиму" : "сейчас зима - нажмите, чтобы включить лето");
      btn.setAttribute("aria-label", (name ? name + ": " : "") + (summer ? "сейчас лето, переключить на зиму" : "сейчас зима, переключить на лето"));
    });
    if (save) {
      try {
        localStorage.setItem("hram-season", summer ? "summer" : "winter");
      } catch (e) {}
    }
    syncAria();
  }

  function stopWaiting() {
    waiting = false;
    eachSeasonBtn(function (btn) { btn.classList.remove("is-wait"); });
  }

  /* лето включаем, когда главный летний кадр уже на месте, - иначе первый экран мигнёт пустым */
  function showSummer() {
    var heroImg = heroSummer ? heroSummer.querySelector("img") : null;
    var timer;
    requestAll(true);
    if (!heroImg || isLoaded(heroImg)) {
      applySeason(true, true);
      return;
    }
    waiting = true;
    eachSeasonBtn(function (btn) { btn.classList.add("is-wait"); });
    timer = window.setTimeout(stopWaiting, 7000);
    heroImg.addEventListener("load", function () {
      window.clearTimeout(timer);
      stopWaiting();
      applySeason(true, true);
    }, { once: true });
    heroImg.addEventListener("error", function () {
      window.clearTimeout(timer);
      stopWaiting();
    }, { once: true });
  }

  applySeason(isSummer(), false);

  if (isSummer()) {
    /* открыли сразу лето: зимние кадры вниз откладываем, летние грузим */
    for (var i = 0; i < figs.length; i++) {
      var w = winterShot(figs[i]);
      if (w && !(w.complete && w.naturalWidth > 1)) {
        w.setAttribute("data-src", w.getAttribute("src"));
        w.src = BLANK;
      }
      figs[i].style.setProperty("--fade", "0s");
    }
    requestAll(true);
  } else if (!slowNet) {
    /* зимой летний главный кадр подтягиваем заранее: наведение на кнопку или тихая секунда после загрузки */
    var warm = function () {
      if (!isSummer() && heroSummer) request(heroSummer);
    };
    eachSeasonBtn(function (btn) {
      btn.addEventListener("pointerenter", warm);
      btn.addEventListener("focus", warm);
    });
    window.setTimeout(warm, 6000);
  }

  eachSeasonBtn(function (btn) {
    btn.addEventListener("click", function () {
      if (waiting) return;
      if (isSummer()) {
        requestAll(false);
        applySeason(false, true);
      } else {
        showSummer();
      }
    });
  });

  /* ---------- снег по всему сайту ---------- */
  var canvas = document.getElementById("snow");
  var flakes = [];
  var w = 0, h = 0, dpr = 1;
  var last = 0;
  var snowReady = false;

  function makeSprite(stops) {
    var s = 64;
    var cv = document.createElement("canvas");
    cv.width = s;
    cv.height = s;
    var c = cv.getContext("2d");
    var g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    return cv;
  }

  var spriteWhite = makeSprite([
    [0, "rgba(255,255,255,1)"],
    [0.34, "rgba(255,255,255,.82)"],
    [0.62, "rgba(255,255,255,.24)"],
    [1, "rgba(255,255,255,0)"]
  ]);

  var spriteGrey = makeSprite([
    [0, "rgba(154,166,184,.5)"],
    [0.42, "rgba(154,166,184,.26)"],
    [1, "rgba(154,166,184,0)"]
  ]);

  if (canvas && !reduce) {
    var ctx = canvas.getContext("2d");
    snowReady = true;

    var resize = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    };

    var build = function () {
      var count = w < 700 ? 30 : Math.min(110, Math.round(w / 13));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.8 + Math.random() * 2.1,
          vy: 8 + Math.random() * 18,
          drift: 5 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          a: 0.3 + Math.random() * 0.5
        });
      }
    };

    var frame = function (t) {
      window.requestAnimationFrame(frame);
      if (document.hidden || root.classList.contains("is-lb") || (isSummer() && t - seasonAt > 1400)) {
        ctx.clearRect(0, 0, w, h);
        last = 0;
        return;
      }
      if (!last) last = t;
      var dt = Math.min((t - last) / 1000, 0.05);
      last = t;

      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt * 0.6;
        f.x += Math.sin(f.phase) * f.drift * dt;
        if (f.y - f.r * 3 > h) { f.y = -f.r * 3; f.x = Math.random() * w; }
        if (f.x < -12) f.x = w + 12;
        if (f.x > w + 12) f.x = -12;

        var d = f.r * 6.4;
        var g = d * 1.15;
        ctx.globalAlpha = f.a * 0.5;
        ctx.drawImage(spriteGrey, f.x - g / 2, f.y - g / 2, g, g);
        ctx.globalAlpha = f.a;
        ctx.drawImage(spriteWhite, f.x - d / 2, f.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.requestAnimationFrame(frame);
  } else if (canvas) {
    canvas.style.display = "none";
  }

  /* ---------- ссылки на Дзен, если их скрывает блокировщик ----------
     Некоторые блокировщики (например, в браузере Telegram) прячут все
     ссылки на dzen.ru. Если ссылка на сайте скрыта, ведём её через свою
     страницу-переход dzen.html - она сразу открывает нужную статью. */
  (function () {
    var dzenLinks = Array.prototype.slice.call(document.querySelectorAll('a[href^="https://dzen.ru/"]'));
    if (!dzenLinks.length) return;

    function hiddenByFilter(el) {
      var s = window.getComputedStyle(el);
      return s.display === "none" || s.visibility === "hidden";
    }

    function checkDzen() {
      for (var i = 0; i < dzenLinks.length; i++) {
        var el = dzenLinks[i];
        var href = el.getAttribute("href") || "";
        if (href.indexOf("dzen.ru/") === -1) continue;
        if (!hiddenByFilter(el)) continue;
        var m = href.match(/^https:\/\/dzen\.ru\/(id|a)\/([A-Za-z0-9_-]+)/);
        if (!m) continue;
        el.setAttribute("data-dzen", href);
        el.setAttribute("href", "dzen.html#" + m[1] + "/" + m[2]);
      }
    }

    window.addEventListener("load", function () {
      checkDzen();
      setTimeout(checkDzen, 400);
      setTimeout(checkDzen, 1500);
    });
    document.addEventListener("click", function () {
      setTimeout(checkDzen, 60);
      setTimeout(checkDzen, 700);
    });
    if (document.readyState === "complete") {
      checkDzen();
      setTimeout(checkDzen, 400);
      setTimeout(checkDzen, 1500);
    }
  })();

})();
