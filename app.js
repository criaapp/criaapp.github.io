(function () {
  var d = document, root = d.documentElement;
  root.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* reveal + counters */
  function count(el) {
    var end = +el.dataset.count, t0 = null, dur = 1400;
    if (reduce) { el.textContent = end; return; }
    el.textContent = "0";
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add("in");
        $$("[data-count]", el).forEach(count);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".rv").forEach(function (el, i) {
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sib, 6) * 60 + "ms";
      io.observe(el);
    });
  } else {
    $$(".rv").forEach(function (el) { el.classList.add("in"); });
  }

  /* nav glass, sticky bar, parallax, timeline */
  var nav = d.getElementById("nav"), bar = d.getElementById("wbar"), tl = d.getElementById("tl");
  var fill = tl && tl.querySelector(".fill"), steps = tl ? $$("li", tl) : [];
  var pws = $$(".stage .pw"), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    nav.classList.toggle("on", y > 20);
    var nearEnd = y + vh > d.body.scrollHeight - 160;
    bar.classList.toggle("on", y > vh * 0.6 && !nearEnd);
    if (!reduce && y < vh * 1.2) pws.forEach(function (p) { p.style.translate = "0 " + (y * (+p.dataset.depth || 0) / 100) + "px"; });
    if (tl) {
      var r = tl.getBoundingClientRect(), mid = vh * 0.6;
      var p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      fill.style.height = "calc((100% - 16px) * " + p + ")";
      steps.forEach(function (li) { li.classList.toggle("lit", li.getBoundingClientRect().top + 30 < mid); });
    }
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* business tabs */
  var tabs = $$(".tab"), screens = $$("#biz-phone .scr"), panels = $$("#biz-text [data-p]");
  var phone = d.getElementById("biz-phone"), text = d.getElementById("biz-text"), cur = 0;
  function show(i) {
    if (i === cur) return;
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
    var swap = function () {
      screens.forEach(function (s, k) { s.hidden = k !== i; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
      screens[i].classList.remove("fade"); text.classList.remove("fade");
    };
    cur = i;
    if (reduce) return swap();
    screens.forEach(function (s) { s.classList.add("fade"); }); text.classList.add("fade");
    setTimeout(function () { swap(); screens[i].classList.add("fade"); requestAnimationFrame(function () { requestAnimationFrame(function () { screens[i].classList.remove("fade"); text.classList.remove("fade"); }); }); }, 250);
  }
  tabs.forEach(function (t, k) {
    t.tabIndex = k === 0 ? 0 : -1;
    t.addEventListener("click", function () { show(k); t.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" }); });
    t.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!n) return;
      var j = (k + n + tabs.length) % tabs.length;
      tabs[j].focus(); tabs[j].click();
    });
  });

  /* flip cards */
  $$(".flip").forEach(function (f) {
    f.addEventListener("click", function () {
      var on = f.classList.toggle("on");
      f.setAttribute("aria-pressed", on);
    });
  });

  /* FAQ accordion: one open at a time, animated height */
  var dets = $$(".faq details");
  function close(dt) {
    var a = dt.querySelector(".ans");
    if (reduce) { dt.open = false; return; }
    a.style.height = a.scrollHeight + "px";
    requestAnimationFrame(function () { a.style.height = "0px"; });
    setTimeout(function () { dt.open = false; a.style.height = ""; }, 300);
  }
  dets.forEach(function (dt) {
    var a = dt.querySelector(".ans");
    dt.querySelector("summary").addEventListener("click", function (e) {
      e.preventDefault();
      if (dt.open) return close(dt);
      dets.forEach(function (o) { if (o !== dt && o.open) close(o); });
      dt.open = true;
      if (reduce) return;
      a.style.height = "0px";
      requestAnimationFrame(function () { a.style.height = a.scrollHeight + "px"; });
      setTimeout(function () { a.style.height = ""; }, 300);
    });
  });
})();
