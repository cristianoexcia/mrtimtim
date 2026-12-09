/* As Aventuras do Mr. TimTim — comportamento do site (sem bibliotecas). */
(function () {
  "use strict";
  var doc = document, cfg = window.MT_CONFIG || {};
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  doc.documentElement.classList.add("js");

  /* ---------- links do GitHub / download ---------- */
  function githubRepo() {
    if (cfg.repo) return String(cfg.repo).replace(/^\/+|\/+$/g, "");
    var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
    if (!m) return "";
    var seg = location.pathname.split("/").filter(Boolean)[0];
    if (seg && seg.indexOf(".") === -1) return m[1] + "/" + seg;       // site de projeto: usuario.github.io/repo/
    return m[1] + "/" + m[1] + ".github.io";                            // site de usuario: usuario.github.io
  }
  var repo = githubRepo();
  var dl = cfg.downloadUrl || (repo ? "https://github.com/" + repo + "/releases/latest/download/" + encodeURIComponent(cfg.assetName || "") : "");
  var external = /^https?:\/\/(drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com)\//.test(dl);
  $$("[data-download]").forEach(function (a) {
    a.href = dl || "#baixar";
    if (external) { a.target = "_blank"; a.rel = "noopener"; }   // a pagina de aviso do Drive abre em outra aba
  });
  $$("[data-drive-note]").forEach(function (n) { if (external) n.classList.add("show"); });
  if (!dl) { var warn = $(".download__warn"); if (warn) warn.classList.add("show"); }
  $$("[data-releases]").forEach(function (a) {
    if (repo && !cfg.downloadUrl) a.href = "https://github.com/" + repo + "/releases"; else (a.parentNode || a).hidden = true;
  });
  $$("[data-repo]").forEach(function (a) { if (repo) a.href = "https://github.com/" + repo; else a.hidden = true; });
  $$("[data-notify]").forEach(function (a) { if (cfg.notifyUrl) { a.href = cfg.notifyUrl; a.classList.add("show"); } });
  $$("[data-year]").forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* ---------- copiar (chave PIX, hash) ---------- */
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, fail) {
      var ta = doc.createElement("textarea");
      ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy") ? ok() : fail(); } catch (e) { fail(e); }
      doc.body.removeChild(ta);
    });
  }
  $$("[data-copy]").forEach(function (b) {
    var label = b.innerHTML;
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy"), live = $("#" + (b.getAttribute("data-live") || "copied"));
      copyText(text).then(function () {
        b.textContent = "Copiado!";
        if (live) live.textContent = "Copiado para a área de transferência.";
      }, function () {
        if (live) live.textContent = "Não consegui copiar sozinho: selecione o texto e use Ctrl+C.";
      }).then(function () {
        setTimeout(function () { b.innerHTML = label; if (live) live.textContent = ""; }, 2600);
      });
    });
  });

  /* ---------- menu (celular) ---------- */
  var toggle = $(".nav-toggle"), nav = $("#nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.focus(); } });
  }

  /* ---------- destaque do menu e revelar ao rolar ---------- */
  if ("IntersectionObserver" in window) {
    var links = {};
    $$("#nav a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); });
          links[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = doc.getElementById(id); if (s) spy.observe(s); });
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); rv.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    $$(".reveal").forEach(function (e) { rv.observe(e); });
  } else {
    $$(".reveal").forEach(function (e) { e.classList.add("in"); });
  }

  /* ---------- abas dos mundos ---------- */
  var tablist = $("[role='tablist']");
  if (tablist) {
    var tabs = $$("[role='tab']", tablist);
    var select = function (t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", on ? "true" : "false");
        x.tabIndex = on ? 0 : -1;
        var p = doc.getElementById(x.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = -1;
        if (k === "ArrowRight") n = (i + 1) % tabs.length;
        else if (k === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
        else if (k === "Home") n = 0; else if (k === "End") n = tabs.length - 1;
        if (n >= 0) { e.preventDefault(); select(tabs[n], true); }
      });
    });
  }

  /* ---------- galeria: filtros + lightbox ---------- */
  var figs = $$(".gallery figure");
  $$(".filters button").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      $$(".filters button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      figs.forEach(function (fg) {
        var cats = (fg.getAttribute("data-cat") || "").split(" ");
        fg.hidden = !(f === "all" || cats.indexOf(f) !== -1);
      });
    });
  });
  var lb = $(".lightbox");
  if (lb) {
    var lbImg = $("img", lb), lbCap = $("figcaption", lb), cur = 0, last = null, list = [];
    var show = function (i) {
      list = figs.filter(function (f) { return !f.hidden; });
      if (!list.length) return;
      cur = (i + list.length) % list.length;
      var a = $("a", list[cur]);
      lbImg.src = a.getAttribute("href");
      lbImg.alt = $("img", list[cur]).alt;
      lbCap.textContent = ($("figcaption", list[cur]) || {}).textContent || "";
    };
    var openLb = function (fig) {
      list = figs.filter(function (f) { return !f.hidden; });
      last = doc.activeElement;
      lb.setAttribute("open", ""); doc.body.style.overflow = "hidden";
      show(list.indexOf(fig));
      $(".lb-close", lb).focus();
    };
    var closeLb = function () {
      lb.removeAttribute("open"); doc.body.style.overflow = ""; lbImg.removeAttribute("src");
      if (last) last.focus();
    };
    figs.forEach(function (fg) {
      $("a", fg).addEventListener("click", function (e) { e.preventDefault(); openLb(fg); });
    });
    $(".lb-close", lb).addEventListener("click", closeLb);
    $(".lb-prev", lb).addEventListener("click", function () { show(cur - 1); });
    $(".lb-next", lb).addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    doc.addEventListener("keydown", function (e) {
      if (!lb.hasAttribute("open")) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft") show(cur - 1);
      else if (e.key === "ArrowRight") show(cur + 1);
      else if (e.key === "Tab") {
        var f = $$("button", lb), i = f.indexOf(doc.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---------- QR Code do PIX (opcional) ---------- */
  var qr = $("#pix-qr");
  if (qr && cfg.pixQr) {
    var im = new Image();
    im.onload = function () {
      im.alt = "QR Code da chave PIX";
      qr.appendChild(im);
      var t = doc.createElement("span"); t.textContent = "Ou leia o QR Code"; qr.appendChild(t);
    };
    im.src = "img/pix-qr.png";
  }

  /* ---------- um video por vez ---------- */
  var vids = $$("video");
  vids.forEach(function (v) {
    v.addEventListener("play", function () { vids.forEach(function (o) { if (o !== v) o.pause(); }); });
  });
})();
