/* Hammad Javed · portfolio
   Inertia scroll, scroll-driven type, section dots. No libraries. */

(function () {
  "use strict";

  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var peek = new URLSearchParams(location.search).get("peek");

  /* ---------- intro curtain ---------- */
  var intro = document.getElementById("intro");
  function finishIntro() {
    if (intro) intro.classList.add("is-done");
    docEl.classList.add("is-ready");
    requestAnimationFrame(revealInView);
  }
  if (reduceMotion) {
    finishIntro();
  } else {
    window.addEventListener("load", function () {
      setTimeout(finishIntro, 950);
    });
    /* safety: never trap the visitor behind the curtain */
    setTimeout(finishIntro, 2600);
  }

  /* ---------- inertia smooth scroll ---------- */
  var smooth = document.getElementById("smooth");
  var current = window.scrollY;
  var target = window.scrollY;
  var useSmooth = !reduceMotion && !("ontouchstart" in window) && smooth && !peek;

  function setBodyHeight() {
    if (!useSmooth) return;
    document.body.style.height = smooth.scrollHeight + "px";
  }

  if (useSmooth) {
    docEl.classList.add("has-smooth");
    setBodyHeight();
    window.addEventListener("resize", setBodyHeight);
    if ("ResizeObserver" in window) {
      new ResizeObserver(setBodyHeight).observe(smooth);
    }
  }

  function scrollPos() { return useSmooth ? current : window.scrollY; }

  /* ---------- scroll-driven pieces ---------- */

  /* ink-fill paragraphs: wrap words once */
  var inkBlocks = [];
  document.querySelectorAll("[data-inkfill]").forEach(function (p) {
    var words = p.textContent.trim().split(/\s+/);
    p.textContent = "";
    words.forEach(function (word, i) {
      var s = document.createElement("span");
      s.className = "w";
      s.textContent = word;
      p.appendChild(s);
      if (i < words.length - 1) p.appendChild(document.createTextNode(" "));
    });
    inkBlocks.push({ el: p, words: p.querySelectorAll(".w"), inked: -1 });
  });

  function updateInk(y, vh) {
    inkBlocks.forEach(function (blk) {
      var r = blk.el.getBoundingClientRect();
      var start = vh * 0.82;
      var end = vh * 0.38;
      var t = (start - r.top) / (start - end + r.height);
      t = Math.max(0, Math.min(1, t));
      var upto = Math.floor(t * blk.words.length);
      if (upto === blk.inked) return;
      for (var i = 0; i < blk.words.length; i++) {
        blk.words[i].classList.toggle("is-inked", i < upto);
      }
      blk.inked = upto;
    });
  }

  /* ripple type wall: rows grow as the panel passes through the viewport */
  var ripple = document.querySelector("[data-ripple]");
  var rippleRows = ripple ? ripple.querySelectorAll("span") : [];

  function updateRipple(vh) {
    if (!ripple) return;
    var r = ripple.getBoundingClientRect();
    var t = (vh - r.top) / (vh + r.height);
    t = Math.max(0, Math.min(1, t));
    var n = rippleRows.length;
    for (var i = 0; i < n; i++) {
      var rowT = Math.max(0, Math.min(1, t * (n + 2) - i));
      var scale = 0.35 + rowT * (0.5 + i * i * 0.16);
      rippleRows[i].style.setProperty("--rs", scale.toFixed(3));
      rippleRows[i].style.setProperty("--ro", (0.25 + rowT * 0.75).toFixed(2));
    }
  }

  /* word swap: sticky stage, words keyed to progress through the tall wrap */
  var swapWrap = document.querySelector(".swap-wrap");
  var swapWords = document.querySelectorAll(".swap-word");
  var swapIndex = 0;

  function updateSwap(vh) {
    if (!swapWrap || !swapWords.length) return;
    var r = swapWrap.getBoundingClientRect();
    var span = r.height - vh;
    var t = span > 0 ? -r.top / span : 0;
    t = Math.max(0, Math.min(0.999, t));
    var idx = Math.floor(t * swapWords.length);
    if (idx === swapIndex) return;
    swapIndex = idx;
    swapWords.forEach(function (w, i) {
      w.classList.toggle("is-on", i === idx);
      w.classList.toggle("is-past", i < idx);
    });
  }

  /* counters */
  var counters = document.querySelectorAll("[data-count]");
  var counted = false;

  function formatCount(n) {
    return n >= 1000 ? n.toLocaleString("en-US").replace(/,/g, " ") : String(n);
  }

  function runCounters() {
    if (counted) return;
    counted = true;
    counters.forEach(function (el) {
      var end = parseInt(el.getAttribute("data-count"), 10);
      var roundTo = parseInt(el.getAttribute("data-round") || "1", 10);
      var suffix = el.getAttribute("data-suffix") || "";
      var t0 = performance.now();
      var dur = 1400;
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = Math.round((end * eased) / roundTo) * roundTo;
        el.textContent = formatCount(val) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- reveals ---------- */
  var revealables = document.querySelectorAll(".reveal, .reveal-panel");

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      if (entry.target.querySelector("[data-count]") || entry.target.closest(".band-stats")) runCounters();
      io.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });

  revealables.forEach(function (el) { io.observe(el); });
  document.querySelectorAll(".band-stats").forEach(function (el) { io.observe(el); });

  /* hero words rise with the curtain */
  document.querySelectorAll(".hero-title, .contact-mail").forEach(function (el) { io.observe(el); });

  function revealInView() {
    /* mark things already on screen at load */
    revealables.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9) el.classList.add("is-revealed");
    });
    document.querySelectorAll(".hero-title").forEach(function (el) { el.classList.add("is-revealed"); });
  }

  /* ---------- section dots + to-top ---------- */
  var sections = document.querySelectorAll("[data-section]");
  var dots = {};
  document.querySelectorAll("[data-dot]").forEach(function (d) {
    dots[d.getAttribute("data-dot")] = d;
  });
  var toTop = document.getElementById("toTop");
  var activeDot = null;

  function updateNav(y, vh) {
    var currentKey = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= vh * 0.4) {
        currentKey = s.getAttribute("data-section");
      }
    });
    if (currentKey !== activeDot) {
      activeDot = currentKey;
      Object.keys(dots).forEach(function (k) {
        dots[k].classList.toggle("is-active", k === currentKey);
      });
    }
    if (toTop) toTop.classList.toggle("is-shown", y > vh * 0.8);
  }

  /* ---------- anchors ---------- */
  function scrollToEl(el) {
    var y = scrollPos() + el.getBoundingClientRect().top;
    if (useSmooth) {
      /* jump the native scrollbar, the lerp glides the page there */
      window.scrollTo(0, Math.max(0, y - 10));
    } else {
      window.scrollTo({ top: y - 10, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href").slice(1);
      var elTarget = document.getElementById(id);
      if (!elTarget) return;
      e.preventDefault();
      scrollToEl(elTarget);
    });
  });

  if (toTop) {
    toTop.addEventListener("click", function () {
      if (useSmooth) { window.scrollTo(0, 0); } else { window.scrollTo({ top: 0, behavior: "smooth" }); }
    });
  }

  /* ---------- video slots ---------- */
  document.querySelectorAll(".media-slot[data-video]").forEach(function (slot) {
    var src = slot.getAttribute("data-video");
    var video = document.createElement("video");
    /* iOS Safari needs these as ATTRIBUTES, not just JS properties,
       or dynamically created videos refuse to autoplay and stay black */
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("loop", "");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    /* real first frame as poster so the card is never blank, even
       when autoplay is blocked (e.g. Low Power Mode) */
    video.poster = src.replace(/^media\//, "media/posters/").replace(/\.mp4$/, ".jpg");
    video.setAttribute("aria-label", slot.getAttribute("data-label") || "Work sample");
    var source = document.createElement("source");
    source.src = src;
    source.type = "video/mp4";
    video.appendChild(source);

    var readied = false;
    function ready() {
      if (readied) return;
      readied = true;
      slot.classList.add("has-media");
      /* sound toggle */
      var btn = document.createElement("button");
      btn.className = "sound-tag";
      btn.type = "button";
      btn.textContent = "Sound on";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        video.muted = !video.muted;
        btn.classList.toggle("is-on", !video.muted);
        btn.textContent = video.muted ? "Sound on" : "Sound off";
        btn.setAttribute("aria-pressed", String(!video.muted));
        if (!video.muted) { video.currentTime = 0; video.play().catch(function () {}); }
      });
      slot.appendChild(btn);
      setBodyHeight();
    }
    ["loadedmetadata", "loadeddata", "canplay", "playing"].forEach(function (ev) {
      video.addEventListener(ev, ready);
    });
    /* if the file isn't there yet the designed poster simply stays */
    video.addEventListener("error", function () { video.remove(); });
    source.addEventListener("error", function () { video.remove(); });

    slot.insertBefore(video, slot.firstChild);
    video.load();

    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { video.play().catch(function () {}); }
        else if (!video.paused) { video.pause(); }
      });
    }, { threshold: 0.35 });
    vio.observe(slot);
  });

  /* ---------- lens strip drag ---------- */
  document.querySelectorAll("[data-drag]").forEach(function (strip) {
    var down = false, startX = 0, startLeft = 0, moved = false;
    strip.addEventListener("pointerdown", function (e) {
      down = true; moved = false;
      startX = e.clientX;
      startLeft = strip.scrollLeft;
      strip.setPointerCapture(e.pointerId);
    });
    strip.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add("is-dragging"); }
      strip.scrollLeft = startLeft - dx;
    });
    function up() { down = false; strip.classList.remove("is-dragging"); }
    strip.addEventListener("pointerup", up);
    strip.addEventListener("pointercancel", up);
    strip.addEventListener("click", function (e) { if (moved) e.preventDefault(); }, true);
  });

  /* ---------- main loop ---------- */
  function frame() {
    var vh = window.innerHeight;
    if (useSmooth) {
      target = window.scrollY;
      current += (target - current) * 0.085;
      if (Math.abs(target - current) < 0.05) current = target;
      smooth.style.transform = "translate3d(0," + (-current) + "px,0)";
    }
    var y = scrollPos();
    updateInk(y, vh);
    updateRipple(vh);
    updateSwap(vh);
    updateNav(y, vh);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (peek) {
    window.addEventListener("load", function () {
      var px = parseInt(peek, 10) || 0;
      /* headless QA: shift with a transform, no real scroll needed */
      document.body.style.overflow = "hidden";
      if (smooth) smooth.style.transform = "translate3d(0,-" + px + "px,0)";
      docEl.classList.add("is-ready");
      if (intro) intro.style.display = "none";
      revealables.forEach(function (el) { el.classList.add("is-revealed"); });
      document.querySelectorAll(".hero-title, .contact-mail").forEach(function (el) { el.classList.add("is-revealed"); });
      runCounters();
    });
  }

  /* footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
