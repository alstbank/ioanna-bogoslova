/* Галерея храма: фильтр «снаружи / внутри» и просмотр фото на весь экран */
(function () {
  var grid = document.getElementById('galGrid');
  var lb = document.getElementById('lightbox');
  if (!grid || !lb) return;

  var items = Array.prototype.slice.call(grid.querySelectorAll('.gal__item'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.gal__tab'));
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbCount = document.getElementById('lbCount');
  var btnPrev = lb.querySelector('[data-lb="prev"]');
  var btnNext = lb.querySelector('[data-lb="next"]');
  var btnClose = lb.querySelector('[data-lb="close"]');
  var current = [];
  var index = 0;
  var lastFocus = null;
  var touchX = null;

  function visibleItems() {
    return items.filter(function (el) {
      return !el.classList.contains('is-hidden');
    });
  }

  function preload(i) {
    if (!current.length) return;
    var n = current.length;
    [i - 1, i + 1].forEach(function (k) {
      var el = current[(k % n + n) % n];
      if (!el) return;
      var src = el.getAttribute('data-src');
      if (src) {
        var im = new Image();
        im.src = src;
      }
    });
  }

  function show(i, keepFocus) {
    if (!current.length) return;
    var n = current.length;
    index = (i % n + n) % n;
    var el = current[index];
    var img = el.querySelector('img');
    lbImg.src = el.getAttribute('data-src');
    lbImg.alt = img ? img.alt : '';
    lbCap.textContent = el.getAttribute('data-kind') === 'ext' ? 'Снаружи' : 'Внутри';
    lbCount.textContent = (index + 1) + ' / ' + n;
    if (!keepFocus) {
      preload(index);
    }
  }

  function open(list, i) {
    if (!list.length) return;
    current = list;
    lastFocus = document.activeElement;
    show(i, true);
    lb.hidden = false;
    requestAnimationFrame(function () {
      lb.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';
    if (btnClose) btnClose.focus({ preventScroll: true });
  }

  function close() {
    lb.classList.remove('is-open');
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus({ preventScroll: true });
    }
  }

  items.forEach(function (el) {
    el.addEventListener('click', function () {
      var list = visibleItems();
      open(list, list.indexOf(el));
    });
  });

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var filter = tab.getAttribute('data-filter');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      items.forEach(function (el) {
        var hide = filter !== 'all' && el.getAttribute('data-kind') !== filter;
        el.classList.toggle('is-hidden', hide);
      });
    });
  });

  btnPrev.addEventListener('click', function () {
    show(index - 1);
  });
  btnNext.addEventListener('click', function () {
    show(index + 1);
  });
  btnClose.addEventListener('click', close);

  lb.addEventListener('click', function (e) {
    if (e.target === lb) close();
  });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });

  lb.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length === 1) touchX = e.touches[0].clientX;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    var dx = t.clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 48) {
      show(index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
})();
