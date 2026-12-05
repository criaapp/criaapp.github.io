(function () {
  var d = document, root = d.documentElement;
  root.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* one rAF loop for the whole page: tasks run every frame until they return false,
     hooks run once per frame when requested (scroll, resize, drag) */
  var tasks = [], need = {}, hooks = {}, queued = false;
  function frame(t) {
    queued = false;
    var cur = tasks; tasks = [];
    for (var i = 0; i < cur.length; i++) if (cur[i](t)) tasks.push(cur[i]);
    for (var k in need) if (need[k]) { need[k] = false; if (hooks[k]) hooks[k](t); }
    if (tasks.length) kick();
  }
  function kick() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function addTask(fn) { tasks.push(fn); kick(); }
  function req(name) { need[name] = true; kick(); }
  function tween(dur, fn, done) {
    var t0 = null;
    addTask(function (t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      if (fn(1 - Math.pow(1 - p, 3), p) === false) return false;
      if (p >= 1) { if (done) done(); return false; }
      return true;
    });
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* reveal + counters */
  function count(el) {
    var end = +el.dataset.count;
    if (reduce) { el.textContent = end; return; }
    el.textContent = "0";
    tween(1400, function (e) { el.textContent = Math.round(end * e); });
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
  var pws = $$(".stage .pw");
  var sy = window.pageYOffset, sx = window.pageXOffset, vh = window.innerHeight, docH = d.body.scrollHeight;
  var navOn = null, barOn = null;
  hooks.scroll = function () {
    var on = sy > 20;
    if (nav && on !== navOn) { navOn = on; nav.classList.toggle("on", on); }
    var b = sy > vh * 0.6 && !(sy + vh > docH - 160);
    if (bar && b !== barOn) { barOn = b; bar.classList.toggle("on", b); }
    if (!reduce && sy < vh * 1.2) pws.forEach(function (p) { p.style.translate = "0 " + (sy * (+p.dataset.depth || 0) / 100) + "px"; });
    if (tl) {
      var r = tl.getBoundingClientRect(), mid = vh * 0.6;
      var p = clamp((mid - r.top) / r.height, 0, 1);
      fill.style.height = "calc((100% - 16px) * " + p + ")";
      steps.forEach(function (li) { li.classList.toggle("lit", li.getBoundingClientRect().top + 30 < mid); });
    }
    if (hooks.jr) hooks.jr();
  };
  var measures = [];
  hooks.resize = function () {
    vh = window.innerHeight; docH = d.body.scrollHeight;
    sy = window.pageYOffset; sx = window.pageXOffset;
    measures.forEach(function (m) { m(); });
    hooks.scroll();
  };
  window.addEventListener("scroll", function () { sy = window.pageYOffset; sx = window.pageXOffset; req("scroll"); }, { passive: true });
  window.addEventListener("resize", function () { req("resize"); }, { passive: true });
  window.addEventListener("load", function () { req("resize"); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { req("resize"); }).observe(d.body);

  /* business tabs */
  var tabs = $$(".tab"), screens = $$("#biz-phone .scr"), panels = $$("#biz-text [data-p]");
  var phone = d.getElementById("biz-phone"), text = d.getElementById("biz-text"), cur = 0;
  var enterKF = [{ opacity: 0, transform: "translate3d(0,10px,0)" }, { opacity: 1, transform: "none" }];
  function show(i) {
    if (i === cur || !screens[i]) return;
    cur = i;
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
    /* swap at once: only the active screen and panel stay in the layout */
    screens.forEach(function (s, k) { s.hidden = k !== i; s.classList.remove("fade"); if (s.getAnimations) s.getAnimations().forEach(function (a) { a.cancel(); }); });
    panels.forEach(function (p, k) { p.hidden = k !== i; if (p.getAnimations) p.getAnimations().forEach(function (a) { a.cancel(); }); });
    if (text) text.classList.remove("fade");
    if (reduce || !screens[i].animate) return;
    screens[i].animate(enterKF, { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    if (panels[i]) panels[i].animate(enterKF, { duration: 320, delay: 40, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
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
  function close(dt) { dt.open = false; }
  dets.forEach(function (dt) {
    var a = dt.querySelector(".ans");
    dt.querySelector("summary").addEventListener("click", function (e) {
      e.preventDefault();
      if (dt.open) return close(dt);
      dets.forEach(function (o) { if (o !== dt && o.open) close(o); });
      dt.open = true;
      if (reduce || !a || !a.animate) return;
      a.animate([{ opacity: 0, transform: "translate3d(0,-6px,0)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
    });
  });

  /* ===================== A · MONTE SEU APP ===================== */
  (function () {
    var mk = d.getElementById("mk"); if (!mk) return;
    var g = function (id) { return d.getElementById(id); };
    var tray = g("mk-tray"), phoneEl = g("mk-phone"), zone = g("mk-zone"), nEl = g("mk-n"), toastEl = g("mk-toast"),
      pkgEl = g("mk-pkg"), priceEl = g("mk-price"), timeEl = g("mk-time"), listEl = g("mk-list"), wa = g("mk-wa"),
      resetBtn = g("mk-reset"), hint = g("mk-hint");
    var empty = zone.querySelector(".mk-empty"), lvls = $$(".mk-lvl i", mk), waBase = wa.getAttribute("href");
    var blocks = {}, list = [], widgets = {}, lis = {};
    $$(".blk", tray).forEach(function (b) {
      var l = b.querySelector(".blk-l");
      blocks[b.dataset.f] = { btn: b, name: l.firstChild.textContent.trim(), icon: b.querySelector(".blk-i").textContent, c: b.style.getPropertyValue("--c").trim() };
      b.setAttribute("aria-pressed", "false");
    });

    /* mini UIs */
    var qr = (function () {
      var s = '<svg viewBox="0 0 21 21" aria-hidden="true"><rect width="21" height="21" fill="#fff"/><g fill="#12162b">', seed = 11;
      function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      for (var y = 0; y < 21; y++) for (var x = 0; x < 21; x++) {
        if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
        if (r() > 0.5) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
      }
      [[0, 0], [14, 0], [0, 14]].forEach(function (p) {
        s += '<rect x="' + (p[0] + 0.5) + '" y="' + (p[1] + 0.5) + '" width="6" height="6" fill="none" stroke="#12162b"/><rect x="' + (p[0] + 2) + '" y="' + (p[1] + 2) + '" width="3" height="3"/>';
      });
      return s + "</g></svg>";
    })();
    var route = "M10 52 C40 52 40 14 75 26 S130 12 170 14";
    var UI = {
      catalogo: '<div class="mw-cards"><div><i>👟</i>R$ 89</div><div><i>👕</i>R$ 49</div><div><i>🧢</i>R$ 35</div></div>',
      carrinho: '<div class="mw-row"><span>🛒 <b class="mw-cnt">0</b> itens</span><b>R$ 138,00</b></div><div class="mw-btn">Finalizar pedido</div>',
      agenda: '<div class="mw-slots"><span>08:00</span><span>09:30</span><span class="on">10:00</span><span>11:30</span><span>14:00</span><span>15:30</span><span>16:00</span><span>17:30</span></div>',
      pix: '<div class="mw-pix">' + qr + '<div><b>Pix · R$ 138,00</b><br>Copia e cola ou cartão</div></div>',
      login: '<div class="mw-in">seu@email.com</div><div class="mw-in">••••••••</div><div class="mw-btn">Entrar</div>',
      mapa: '<div class="mw-map"><svg viewBox="0 0 180 64" aria-hidden="true"><path class="rt" d="' + route + '" fill="none" stroke="#b91c1c" stroke-width="3" stroke-linecap="round"/><circle cx="10" cy="52" r="4" fill="#b91c1c"/><circle cx="170" cy="14" r="5" fill="#fff" stroke="#b91c1c" stroke-width="2"/>' +
        (reduce ? '<circle cx="75" cy="26" r="5" fill="#c6ff3d" stroke="#0a0f24" stroke-width="1.5"/>' : '<circle r="5" fill="#c6ff3d" stroke="#0a0f24" stroke-width="1.5"><animateMotion dur="3.5s" repeatCount="indefinite" path="' + route + '"/></circle>') +
        '</svg></div><div class="mw-row"><span>Entregador a caminho</span><b>8 min</b></div>',
      avisos: '<div class="mw-tog"><span>Avisos de pedido</span><i></i></div>',
      fidelidade: '<div class="mw-row"><span class="mw-selos">★★★★★★★<span>★★★</span></span><b>7/10 selos</b></div><div class="mw-bar2"><i></i></div>',
      chat: '<div class="mw-bub">Oi! Meu pedido já saiu?</div><div class="mw-bub me">Saiu sim, chega em 20 min</div>',
      painel: '<div class="mw-row"><span>Vendas hoje</span><b>R$ 1.284</b></div><div class="mw-chart"><i style="height:40%"></i><i style="height:62%"></i><i style="height:48%"></i><i style="height:80%"></i><i style="height:58%"></i><i style="height:92%"></i><i style="height:74%"></i></div>'
    };

    var TIERS = [
      { n: "Vitrine", p: 1750, pre: "a partir de ", t: "2–3 semanas" },
      { n: "Essencial", p: 4200, pre: "", t: "4–6 semanas" },
      { n: "Profissional", p: 8400, pre: "", t: "6–10 semanas" },
      { n: "Sob medida", p: 17500, pre: "", t: "sob consulta" }
    ];
    function has(k) { return list.indexOf(k) > -1; }
    function tierOf() {
      var n = list.length;
      if (!n) return -1;
      if (has("mapa") && has("pix") && n >= 7) return 3;
      if (has("pix") || has("avisos") || has("fidelidade") || n >= 5) return 2;
      if (has("login") || has("agenda") || has("carrinho") || has("painel")) return 1;
      return 0;
    }
    var bumpKF = [{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }];
    function pop(el, dur) { if (!reduce && el.animate) el.animate(bumpKF, { duration: dur || 450, easing: "cubic-bezier(.3,1.6,.5,1)" }); }

    var shown = 0, priceTok = 0, curTier = -2;
    function paintPrice(v, t) {
      shown = v;
      priceEl.textContent = t < 0 && v < 5 ? "—" : (t >= 0 ? TIERS[t].pre : "") + "R$ " + (Math.round(v / 10) * 10).toLocaleString("pt-BR");
    }
    function animatePrice(t) {
      var tok = ++priceTok, from = shown, to = t < 0 ? 0 : TIERS[t].p;
      if (reduce) return paintPrice(to, t);
      tween(700, function (e) { if (tok !== priceTok) return false; paintPrice(from + (to - from) * e, t); }, function () { paintPrice(to, t); });
    }
    function update() {
      var n = list.length, t = tierOf();
      nEl.textContent = n + (n === 1 ? " bloco" : " blocos");
      zone.classList.toggle("has", n > 0);
      if (t !== curTier) {
        curTier = t;
        pkgEl.textContent = t < 0 ? "Escolha blocos" : TIERS[t].n;
        timeEl.textContent = t < 0 ? "—" : TIERS[t].t;
        lvls.forEach(function (l, i) { l.classList.toggle("on", i <= t); });
        if (t >= 0) pop(pkgEl, 500);
        animatePrice(t);
      }
      wa.setAttribute("href", n ? "https://wa.me/5517992466410?text=" + encodeURIComponent("Olá Roger, montei meu app no site: " + list.map(function (k) { return blocks[k].name; }).join(", ") + " (pacote " + TIERS[t].n + ")") : waBase);
    }

    /* toast queue */
    var tq = [], tBusy = false;
    function toast(icon, title, text) { tq.push([icon, title, text]); if (!tBusy) nextToast(); }
    function nextToast() {
      var m = tq.shift(); if (!m) { tBusy = false; return; }
      tBusy = true;
      toastEl.innerHTML = "<span>" + m[0] + "</span><span><b>" + m[1] + "</b>" + m[2] + "</span>";
      toastEl.classList.add("on");
      setTimeout(function () { toastEl.classList.remove("on"); setTimeout(nextToast, 450); }, 2600);
    }

    function cachePhone() { var r = phoneEl.getBoundingClientRect(); return { l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy, cx: r.left + sx + r.width / 2, cy: r.top + sy + r.height / 2 }; }

    function confetti() {
      if (reduce) return;
      var p = cachePhone(), box = d.createElement("div"), cols = ["#c6ff3d", "#8b5cf6", "#f472b6", "#22d3ee", "#fbbf24", "#fff"];
      box.className = "mk-conf";
      box.style.transform = "translate3d(" + (p.cx - sx) + "px," + (p.t - sy + (p.b - p.t) * 0.35) + "px,0)";
      for (var i = 0; i < 30; i++) {
        var c = d.createElement("i"), a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 110;
        c.style.background = cols[i % cols.length];
        box.appendChild(c);
        c.animate([
          { transform: "translate3d(0,0,0) rotate(0)", opacity: 1 },
          { transform: "translate3d(" + Math.cos(a) * r + "px," + (Math.sin(a) * r - 40) + "px,0) rotate(" + (Math.random() * 540 - 270) + "deg)", opacity: 1, offset: 0.6 },
          { transform: "translate3d(" + Math.cos(a) * r * 1.1 + "px," + (Math.sin(a) * r + 70) + "px,0) rotate(" + (Math.random() * 720) + "deg)", opacity: 0 }
        ], { duration: 1100 + Math.random() * 400, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
      }
      d.body.appendChild(box);
      setTimeout(function () { box.remove(); }, 1700);
    }
    function poof(x, y, c) {
      if (reduce) return;
      var p = d.createElement("div"), h = "<b></b>";
      p.className = "poof";
      p.style.cssText = "left:0;top:0;transform:translate3d(" + x + "px," + y + "px,0);--c:" + c;
      for (var i = 0; i < 8; i++) h += '<i style="--a:' + i * 45 + 'deg"></i>';
      p.innerHTML = h;
      d.body.appendChild(p);
      setTimeout(function () { p.remove(); }, 650);
    }
    function buzz() { if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} } }

    function add(k) {
      var b = blocks[k]; if (!b) return;
      if (has(k)) { pop(widgets[k]); return; }
      list.push(k);
      var w = d.createElement("div");
      w.className = "mw"; w.dataset.f = k; w.style.setProperty("--c", b.c);
      w.innerHTML = '<div class="mw-h"><span>' + b.icon + "</span>" + b.name + '</div><button class="mw-x" type="button" aria-label="Remover ' + b.name + '"></button>' + UI[k];
      zone.insertBefore(w, empty);
      widgets[k] = w;
      b.btn.classList.add("used"); b.btn.setAttribute("aria-pressed", "true");
      var li = d.createElement("li"); li.style.setProperty("--c", b.c); li.textContent = b.icon + " " + b.name;
      listEl.appendChild(li); lis[k] = li;
      if (k === "carrinho") w.querySelector(".mw-cnt").textContent = has("catalogo") ? 3 : 1;
      update();
      pop(phoneEl);
      buzz();
      zone.scrollTo({ top: zone.scrollHeight, behavior: reduce ? "auto" : "smooth" });
      if (list.length === 3) { confetti(); toast("🎉", "Seu app está nascendo!", "3 blocos no lugar. Continue montando."); }
      if (k === "avisos") toast("🔔", "Meu app", "Pedido #1042 saiu para entrega");
    }
    function remove(k, x, y) {
      if (!has(k)) return;
      list.splice(list.indexOf(k), 1);
      var w = widgets[k], b = blocks[k];
      delete widgets[k];
      if (x == null) { var r = w.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      poof(x, y, b.c);
      if (reduce) w.remove();
      else { w.classList.add("out"); setTimeout(function () { w.remove(); }, 360); }
      b.btn.classList.remove("used"); b.btn.setAttribute("aria-pressed", "false");
      if (lis[k]) { lis[k].remove(); delete lis[k]; }
      update();
      buzz();
    }
    function reset() {
      list.slice().forEach(function (k) {
        var w = widgets[k];
        if (reduce) w.remove(); else { w.classList.add("out"); setTimeout(function () { w.remove(); }, 360); }
        blocks[k].btn.classList.remove("used"); blocks[k].btn.setAttribute("aria-pressed", "false");
        delete widgets[k];
      });
      list = []; lis = {}; listEl.innerHTML = "";
      tq = [];
      update();
      pop(phoneEl);
      stopHint();
    }

    /* ---- drag with Pointer Events ---- */
    var drag = null, suppressUntil = 0;
    hooks.drag = function () {
      if (!drag || !drag.active) return;
      var px = drag.x + sx, py = drag.y + sy, P = drag.P;
      var over = px > P.l - 16 && px < P.r + 16 && py > P.t - 16 && py < P.b + 16;
      if (over !== drag.over) {
        drag.over = over;
        phoneEl.classList.toggle("over", over);
        zone.classList.toggle("over", over);
      }
      drag.ghost.style.transform = "translate3d(" + (drag.x - drag.ox) + "px," + (drag.y - drag.oy) + "px,0) rotate(" + (over ? 0 : -4) + "deg) scale(" + (over ? 0.92 : 1.06) + ")";
    };
    function startDrag() {
      if (!drag || drag.active) return;
      clearTimeout(drag.hold);
      drag.active = true;
      stopHint();
      var g = blocks[drag.k].btn.cloneNode(true);
      g.classList.remove("used", "lift");
      g.classList.add("mk-ghost");
      g.removeAttribute("aria-pressed");
      g.setAttribute("aria-hidden", "true");
      g.tabIndex = -1;
      g.style.width = drag.w + "px"; g.style.height = drag.h + "px";
      d.body.appendChild(g);
      drag.ghost = g;
      drag.src.classList.add(drag.fromZone ? "drag" : "lift");
      mk.classList.add("dragging");
      hooks.drag();
    }
    function endDrag(dropped) {
      var D = drag; drag = null;
      if (!D) return;
      clearTimeout(D.hold);
      if (!D.active) return;
      suppressUntil = Date.now() + 400;
      phoneEl.classList.remove("over"); zone.classList.remove("over");
      mk.classList.remove("dragging");
      D.src.classList.remove("lift", "drag");
      var G = D.ghost, over = dropped && D.over;
      var fin = function () { setTimeout(function () { G.remove(); }, 320); };
      if (!D.fromZone && over) {
        G.classList.add("back");
        G.style.transform = "translate3d(" + (D.P.cx - sx - D.w / 2) + "px," + (D.P.cy - sy - D.h / 2) + "px,0) scale(.3)";
        G.style.opacity = "0";
        fin();
        add(D.k);
      } else if (D.fromZone && !over && dropped) {
        G.remove();
        remove(D.k, D.x, D.y);
      } else {
        var r = D.home;
        G.classList.add("back");
        G.style.transform = "translate3d(" + (r.left + r.sx - sx) + "px," + (r.top + r.sy - sy) + "px,0) scale(" + (D.fromZone ? 0.5 : 1) + ")";
        G.style.opacity = D.fromZone ? "0" : "1";
        fin();
      }
    }
    function down(e, src, k, fromZone) {
      if (e.button > 0 || drag) return;
      stopHint();
      var r = (fromZone ? blocks[k].btn : src).getBoundingClientRect();
      var hr = src.getBoundingClientRect();
      drag = {
        id: e.pointerId, src: src, k: k, fromZone: fromZone, type: e.pointerType,
        x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
        w: r.width, h: r.height,
        ox: fromZone ? r.width / 2 : e.clientX - r.left, oy: fromZone ? r.height / 2 : e.clientY - r.top,
        home: { left: hr.left, top: hr.top, sx: sx, sy: sy },
        P: cachePhone(), active: false, over: false
      };
      try { src.setPointerCapture(e.pointerId); } catch (er) {}
      drag.hold = setTimeout(startDrag, e.pointerType === "mouse" ? 1e9 : 200);
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.active) {
        var dx = Math.abs(drag.x - drag.x0), dy = Math.abs(drag.y - drag.y0);
        if (drag.type === "mouse") { if (dx + dy > 5) startDrag(); }
        else if (dx > 10 || dy > 10) {
          /* the browser keeps horizontal swipes in the tray (and vertical ones in the phone) for scrolling */
          var mobileTray = !drag.fromZone && tray.scrollWidth > tray.clientWidth + 2;
          if ((mobileTray && dy > dx) || (drag.fromZone && dx > dy) || (!mobileTray && !drag.fromZone)) startDrag();
          else { clearTimeout(drag.hold); drag = null; return; }
        }
      }
      if (drag && drag.active) req("drag");
    }
    function up(e) { if (drag && e.pointerId === drag.id) endDrag(true); }
    function cancel(e) { if (drag && e.pointerId === drag.id) endDrag(false); }

    tray.addEventListener("pointerdown", function (e) { var b = e.target.closest(".blk"); if (b) down(e, b, b.dataset.f, false); });
    zone.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".mw-x")) return;
      var w = e.target.closest(".mw"); if (w && widgets[w.dataset.f] === w) down(e, w, w.dataset.f, true);
    });
    [tray, zone].forEach(function (el) {
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", cancel);
      el.addEventListener("lostpointercapture", function (e) { if (drag && e.pointerId === drag.id && !drag.active) { clearTimeout(drag.hold); drag = null; } });
      /* once a drag is live, keep the page from scrolling under the finger */
      el.addEventListener("touchmove", function (e) { if (drag && drag.active) e.preventDefault(); }, { passive: false });
      el.addEventListener("contextmenu", function (e) { if (drag) e.preventDefault(); });
    });

    /* taps and keyboard */
    tray.addEventListener("click", function (e) {
      var b = e.target.closest(".blk"); if (!b) return;
      if (Date.now() < suppressUntil) return;
      stopHint();
      var k = b.dataset.f;
      if (has(k)) remove(k); else add(k);
    });
    zone.addEventListener("click", function (e) {
      var x = e.target.closest(".mw-x");
      if (x) { var w = x.closest(".mw"); remove(w.dataset.f, e.clientX || null, e.clientY || null); return; }
      var card = e.target.closest(".mw-cards div");
      if (card && Date.now() >= suppressUntil) { pop(card, 300); var c = zone.querySelector(".mw-cnt"); if (c) { c.textContent = +c.textContent + 1; pop(c, 300); } }
    });
    resetBtn.addEventListener("click", reset);

    /* hint: a hand dragging a block, until the first interaction */
    var hinted = false;
    function placeHint() {
      if (hinted) return;
      var m = mk.getBoundingClientRect(), b = tray.querySelector(".blk").getBoundingClientRect(), p = phoneEl.getBoundingClientRect();
      hint.style.setProperty("--x0", (b.left - m.left + b.width / 2) + "px");
      hint.style.setProperty("--y0", (b.top - m.top + b.height / 2) + "px");
      hint.style.setProperty("--x1", (p.left - m.left + p.width / 2) + "px");
      hint.style.setProperty("--y1", (p.top - m.top + p.height * 0.45) + "px");
    }
    function stopHint() { if (hinted) return; hinted = true; hint.classList.remove("on"); if (hio) hio.disconnect(); }
    var hio = null;
    if (!reduce && "IntersectionObserver" in window) {
      measures.push(placeHint);
      hio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (hinted) return; if (en.isIntersecting) placeHint(); hint.classList.toggle("on", en.isIntersecting); });
      }, { threshold: 0.35 });
      hio.observe(mk);
    } else hinted = true;
    mk.addEventListener("keydown", stopHint);

    update();
  })();

  /* ===================== B · JORNADA ===================== */
  (function () {
    var jr = d.getElementById("jornada"), track = d.getElementById("jr-track");
    if (!jr || !track) return;
    var lis = $$("#jr-steps > li");
    if (reduce || !lis.length) { lis.forEach(function (li) { li.classList.add("on"); }); return; }
    var svg = d.getElementById("jr-svg"), base = d.getElementById("jr-base"), lit = d.getElementById("jr-lit"),
      obj = d.getElementById("jr-obj"), cap = d.getElementById("jr-cap"), prog = d.getElementById("jr-prog"), stage = d.getElementById("jr-stage");
    var N = lis.length, SHORT = ["Ideia", "Proposta", "Protótipo", "Código", "Teste", "Lojas", "Clientes"];
    var data = lis.map(function (li) { return { b: li.querySelector(":scope > b").textContent, s: li.querySelector(":scope > small").textContent }; });
    data[N - 1].s = data[N - 1].s.indexOf("90") > -1 ? data[N - 1].s : data[N - 1].s;
    /* the moving object holds a copy of every stage's art; only the active one shows */
    obj.innerHTML = "";
    var arts = lis.map(function (li) { var a = li.querySelector(".jr-art").cloneNode(true); obj.appendChild(a); return a; });
    prog.innerHTML = SHORT.slice(0, N).map(function (s, i) { return "<li><em>" + (i + 1) + "</em><span>" + s + "</span></li>"; }).join("");
    var bars = $$("li", prog);
    var NS = "http://www.w3.org/2000/svg", dots = [];
    jr.classList.add("live");

    var M = { top: 0, range: 1, len: 1, segs: [0], ok: false };
    function catmull(pts) {
      var s = "M" + pts[0][0] + " " + pts[0][1];
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        s += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
          (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
      }
      return s;
    }
    function measure() {
      var r = stage.getBoundingClientRect(), w = r.width, h = r.height;
      if (!w || !h) return;
      var tr = track.getBoundingClientRect(), stickyTop = 64, stickyH = vh - stickyTop;
      M.top = tr.top + sy - stickyTop;
      M.range = Math.max(1, track.offsetHeight - stickyH);
      var pts = [], i, capH = Math.min(110, h * 0.22), top = Math.min(90, h * 0.16), bot = h - capH - Math.min(70, h * 0.12);
      if (w < h * 0.9) {
        for (i = 0; i < N; i++) pts.push([i % 2 ? w * 0.7 : w * 0.3, top + (bot - top) * i / (N - 1)]);
      } else {
        var pad = Math.min(110, w * 0.1);
        for (i = 0; i < N; i++) pts.push([pad + (w - pad * 2) * i / (N - 1), i % 2 ? bot : top + (bot - top) * 0.25]);
      }
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      var dPath = catmull(pts);
      base.setAttribute("d", dPath); lit.setAttribute("d", dPath);
      M.len = base.getTotalLength();
      /* length at each stage point, measured on partial paths */
      var tmp = d.createElementNS(NS, "path");
      svg.appendChild(tmp);
      M.segs = [0];
      for (i = 1; i < N; i++) { tmp.setAttribute("d", catmull(pts.slice(0, i + 1))); M.segs.push(tmp.getTotalLength()); }
      tmp.remove();
      lit.style.strokeDasharray = M.len + " " + M.len;
      dots.forEach(function (c) { c.remove(); });
      dots = pts.map(function (p) {
        var c = d.createElementNS(NS, "circle");
        c.setAttribute("class", "jr-dot"); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", 6);
        svg.appendChild(c); return c;
      });
      M.ok = true; cur = -1;
    }
    measures.push(measure);

    var cur = -1, counted = false, lastF = [];
    function setStage(k) {
      if (k === cur) return;
      var prev = cur; cur = k;
      arts.forEach(function (a, i) { a.classList.toggle("on", i === k); });
      lis.forEach(function (li, i) { li.classList.toggle("on", i === k); });
      bars.forEach(function (b, i) { b.classList.toggle("on", i <= k); });
      dots.forEach(function (c, i) { c.classList.toggle("lit", i <= k); });
      cap.innerHTML = '<span class="jr-n">' + ("0" + (k + 1)).slice(-2) + "</span><b>" + data[k].b + "</b><small>" + data[k].s + "</small>";
      if (prev > -1 && cap.animate) cap.animate([{ opacity: 0.2, transform: "translate3d(-50%,8px,0)" }, { opacity: 1, transform: "translate3d(-50%,0,0)" }], { duration: 380, easing: "ease-out" });
      if (k === N - 1 && !counted) {
        counted = true;
        var cnt = obj.querySelector(".jr-cnt");
        if (cnt) { var end = +cnt.textContent || 128; tween(1200, function (e) { cnt.textContent = Math.round(end * e); }); }
      }
    }
    hooks.jr = function () {
      if (!M.ok) return;
      var p = clamp((sy - M.top) / M.range, 0, 1);
      var v = p * (N - 1), k = Math.min(N - 2, Math.floor(v)), f = v - k;
      /* pause at each stage, travel between them */
      var e = clamp((f - 0.2) / 0.6, 0, 1); e = e * e * (3 - 2 * e);
      var dist = M.segs[k] + (M.segs[k + 1] - M.segs[k]) * e;
      var pt = base.getPointAtLength(dist);
      obj.style.transform = "translate3d(" + pt.x.toFixed(1) + "px," + pt.y.toFixed(1) + "px,0)";
      lit.style.strokeDashoffset = (M.len - dist).toFixed(1);
      for (var i = 0; i < bars.length; i++) {
        var fi = clamp(p * N - i, 0, 1);
        if (lastF[i] !== fi) { lastF[i] = fi; bars[i].style.setProperty("--f", fi.toFixed(3)); }
      }
      var stageIdx = clamp(Math.round(v), 0, N - 1);
      setStage(stageIdx);
      obj.style.setProperty("--lp", stageIdx === 5 ? clamp(v - 4.5, 0, 1).toFixed(3) : 0);
    };
  })();

  req("resize");
})();
