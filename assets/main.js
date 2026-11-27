/* ==========================================================================
   Behaviour: certificate grid, scroll reveal, sticky header, clean-URL nav.
   Plain DOM, no dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Sections live at real-looking paths, e.g. /about instead of /#about.
     Vercel rewrites them to index.html (vercel.json); 404.html hands over any
     path the rewrites do not cover. */
  var STORE_KEY = "portfolio:route";
  var ROUTES = {
    "/": "top",
    "/about": "about",
    "/qualifications": "qualifications",
    "/academic": "academic",
    "/hobbies": "hobbies",
    "/contact": "contact"
  };

  // set while a programmatic scroll is animating, so the scroll watcher
  // does not fight it and rewrite the URL halfway through
  var scrollLockUntil = 0;
  var onScrollSettled = null;
  // a deep link still needs to be positioned once the page has fully settled
  var pendingDeepLink = null;
  // the section a visitor asked for by link; it wins over "whatever is last"
  var requestedId = null;

  /* ── paths ──────────────────────────────────────────────────────────── */

  function normalisePath(path) {
    if (!path) return "/";
    var clean = path.split("?")[0].split("#")[0].toLowerCase();
    if (clean.length > 1 && clean.charAt(clean.length - 1) === "/") {
      clean = clean.slice(0, -1);
    }
    if (clean === "" || clean === "/index.html" || clean === "/home") return "/";
    return clean;
  }

  function idFromPath(path) {
    var clean = normalisePath(path);
    return Object.prototype.hasOwnProperty.call(ROUTES, clean) ? ROUTES[clean] : null;
  }

  function pathForId(id) {
    for (var path in ROUTES) {
      if (ROUTES[path] === id) return path;
    }
    return "/";
  }

  /* ── certificate grid ───────────────────────────────────────────────── */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildThumb(cert) {
    var thumb = el("div", "cert-thumb");

    if (cert.image) {
      var img = new Image();
      img.src = cert.image;
      img.alt = cert.title + (cert.issuer ? " — " + cert.issuer : "");
      img.loading = "lazy";
      img.decoding = "async";
      // if the file is missing, fall back to the drawn mock
      img.addEventListener("error", function () {
        thumb.innerHTML = "";
        thumb.appendChild(paperMock(cert));
      });
      thumb.appendChild(img);
      return thumb;
    }

    thumb.appendChild(paperMock(cert));
    return thumb;
  }

  function paperMock() {
    var paper = el("div", "cert-paper");
    paper.setAttribute("aria-hidden", "true");
    paper.appendChild(el("div", "cert-paper-mark"));
    paper.appendChild(el("div", "cert-paper-line w-60"));
    paper.appendChild(el("div", "cert-paper-line w-38"));
    paper.appendChild(el("div", "cert-paper-line w-20"));
    return paper;
  }

  function buildCard(cert) {
    var href = cert.pdf || cert.image || null;
    var card = document.createElement(href ? "a" : "article");
    card.className = "cert reveal";

    if (href) {
      card.href = href;
      card.target = "_blank";
      card.rel = "noreferrer noopener";
      card.setAttribute(
        "aria-label",
        "Open certificate: " + cert.title + (cert.pdf ? " (PDF)" : "")
      );
    }

    card.appendChild(buildThumb(cert));

    var body = el("div", "cert-body");

    var kicker = el("div", "cert-kicker");
    var meta = [cert.issuer, cert.date].filter(Boolean).join(" · ");
    kicker.appendChild(el("span", null, meta || "Certificate"));

    var badge = cert.pdf ? "PDF" : cert.image ? "View" : null;
    if (badge) kicker.appendChild(el("span", "cert-pdf", badge));
    body.appendChild(kicker);

    body.appendChild(el("h3", "cert-title", cert.title));

    if (cert.tags && cert.tags.length) {
      var tags = el("div", "cert-tags");
      cert.tags.forEach(function (t) {
        tags.appendChild(el("span", "tag", t));
      });
      body.appendChild(tags);
    }

    card.appendChild(body);
    return card;
  }

  function renderCertificates() {
    var grid = document.getElementById("certGrid");
    if (!grid || typeof CERTIFICATES === "undefined") return;

    if (!CERTIFICATES.length) {
      grid.appendChild(el("p", "section-sub", "Certificates are being added."));
      return;
    }

    var frag = document.createDocumentFragment();
    CERTIFICATES.forEach(function (cert) {
      frag.appendChild(buildCard(cert));
    });
    grid.appendChild(frag);
  }

  /* ── scrolling between routes ───────────────────────────────────────── */

  function scrollToId(id, smooth) {
    var animate = smooth && !reduceMotion;
    var section = id && id !== "top" ? document.getElementById(id) : null;

    scrollLockUntil = Date.now() + (animate ? 820 : 140);
    if (onScrollSettled) {
      window.setTimeout(onScrollSettled, animate ? 880 : 200);
    }

    if (!section) {
      window.scrollTo({ top: 0, behavior: animate ? "smooth" : "instant" });
      return;
    }
    // scroll-padding-top on <html> keeps the sticky header clear
    section.scrollIntoView({
      behavior: animate ? "smooth" : "instant",
      block: "start"
    });
  }

  function onNavClick(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    var link = event.target.closest ? event.target.closest("a") : null;
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

    var href = link.getAttribute("href");
    if (!href || href.charAt(0) !== "/" || href.charAt(1) === "/") return;

    var id = idFromPath(href);
    if (!id) return;

    requestedId = id;
    event.preventDefault();

    var path = pathForId(id);
    if (normalisePath(window.location.pathname) !== path || window.location.search) {
      try {
        window.history.pushState({}, "", path);
      } catch (err) {
        /* file:// previews cannot change the path — scrolling still works */
      }
    }
    scrollToId(id, true);
  }

  function setupRouting() {
    // deep link that arrived through 404.html rather than a rewrite
    var stored = null;
    try {
      stored = window.sessionStorage.getItem(STORE_KEY);
      if (stored) window.sessionStorage.removeItem(STORE_KEY);
    } catch (err) {
      stored = null;
    }

    var startId = idFromPath(stored || window.location.pathname);
    if (startId) {
      var startPath = pathForId(startId);
      if (normalisePath(window.location.pathname) !== startPath) {
        try {
          window.history.replaceState({}, "", startPath);
        } catch (err) {
          /* ignore */
        }
      }
      if (startId !== "top") {
        requestedId = startId;
        pendingDeepLink = startId;
        // next frame for the first attempt, then again on load, because
        // fonts and images can still change the section offsets
        window.requestAnimationFrame(function () {
          scrollToId(startId, false);
        });
        window.addEventListener("load", function () {
          if (!pendingDeepLink) return;
          var id = pendingDeepLink;
          pendingDeepLink = null;
          scrollToId(id, false);
        });
        // if the visitor takes over first, leave them where they are
        ["wheel", "touchstart", "keydown"].forEach(function (type) {
          window.addEventListener(
            type,
            function () { pendingDeepLink = null; },
            { once: true, passive: true }
          );
        });
      }
    }

    document.addEventListener("click", onNavClick);

    window.addEventListener("popstate", function () {
      var id = idFromPath(window.location.pathname);
      if (id) scrollToId(id, true);
    });
  }

  /* ── scroll reveal ──────────────────────────────────────────────────── */

  function setupReveal() {
    var items = document.querySelectorAll(".reveal");

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    items.forEach(function (n) { io.observe(n); });
  }

  /* ── sticky header state ────────────────────────────────────────────── */

  function setupHeader() {
    var header = document.getElementById("siteHeader");
    if (!header) return;

    var lightZone = document.getElementById("contact");

    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
      if (lightZone) {
        // once the red → white fade has scrolled past, flip the header too
        header.classList.toggle(
          "theme-light",
          lightZone.getBoundingClientRect().top <= -200
        );
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ── active nav link + the path in the address bar ──────────────────── */

  function setupNavSync() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
    if (!links.length) return;

    var items = links.map(function (link) {
      var id = idFromPath(link.getAttribute("href"));
      return {
        link: link,
        id: id,
        section: id && id !== "top" ? document.getElementById(id) : null
      };
    });

    var activePath = null;
    var queued = false;

    function update() {
      queued = false;
      if (Date.now() < scrollLockUntil) return;

      var marker = window.scrollY + window.innerHeight * 0.35;
      var atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4;
      var active = items[0]; // Home

      items.forEach(function (item) {
        if (!item.section) return;
        var top = item.section.getBoundingClientRect().top + window.scrollY;
        if (top <= marker) active = item;
      });

      if (atBottom) {
        // the last section cannot always be scrolled to the top, so at the
        // bottom a requested section beats the one that happens to be last
        var wanted = null;
        for (var i = 0; i < items.length; i++) {
          if (items[i].id === requestedId) wanted = items[i];
        }
        if (wanted && wanted.section) {
          active = wanted;
        } else {
          for (var j = items.length - 1; j >= 0; j--) {
            if (items[j].section) { active = items[j]; break; }
          }
        }
      }

      items.forEach(function (item) {
        if (item.link) item.link.classList.toggle("is-active", item === active);
      });

      // a deep link is still scrolling into place: keep its path
      if (pendingDeepLink) return;

      var path = pathForId(active.id);

      if (path !== activePath) {
        activePath = path;
        if (normalisePath(window.location.pathname) !== path) {
          try {
            window.history.replaceState({}, "", path);
          } catch (err) {
            /* ignore */
          }
        }
      }
    }

    onScrollSettled = update;

    var request = function () {
      // a scroll we did not start hands control back to the scroll position
      if (Date.now() > scrollLockUntil) requestedId = null;
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
  }

  /* ── small-screen section menu ──────────────────────────────────────── */

  function setupNavToggle() {
    var toggle = document.getElementById("navToggle");
    var header = document.getElementById("siteHeader");
    var nav = document.getElementById("siteNav");
    if (!toggle || !header || !nav) return;

    function setOpen(open) {
      header.classList.toggle("is-nav-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    toggle.addEventListener("click", function () {
      setOpen(!header.classList.contains("is-nav-open"));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("click", function (event) {
      if (!header.classList.contains("is-nav-open")) return;
      if (header.contains(event.target)) return;
      setOpen(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 620) setOpen(false);
    });
  }

  /* ── boot ───────────────────────────────────────────────────────────── */

  function boot() {
    renderCertificates();
    setupReveal();
    setupHeader();
    setupNavToggle();
    // routing first: it claims the path before nav sync can rewrite it
    setupRouting();
    setupNavSync();

    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
