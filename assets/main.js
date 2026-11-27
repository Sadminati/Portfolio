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

  /* ── message composer ───────────────────────────────────────────────── */

  var MAIL_TO = "tahmeedryan@gravityking.info";
  var MIN_WORDS = 15;
  var GMAIL_COMPOSE = "https://mail.google.com/mail/?view=cm&fs=1";

  function countWords(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean ? clean.split(" ").length : 0;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /* A page cannot send mail as the visitor — that needs their password, and
     no static site has it. So the finished message is handed to their own
     mail client, which is the only way it truly leaves their address and is
     filed under Sent along with everything else they write. */
  function setupComposer() {
    var openBtn = document.getElementById("composerOpen");
    var dialog = document.getElementById("composerDialog");
    if (!openBtn || !dialog) return;

    // no <dialog> support: keep a working mail link rather than a dead button
    if (typeof dialog.showModal !== "function") {
      openBtn.addEventListener("click", function () {
        window.open(
          GMAIL_COMPOSE + "&to=" + encodeURIComponent(MAIL_TO),
          "_blank",
          "noopener"
        );
      });
      return;
    }

    var form = document.getElementById("composerForm");
    var email = document.getElementById("composerEmail");
    var emailError = document.getElementById("composerEmailError");
    var editor = document.getElementById("composerBody");
    var toolbar = document.getElementById("composerToolbar");
    var count = document.getElementById("composerCount");
    var foot = document.getElementById("composerFoot");
    var send = document.getElementById("composerSend");
    var cancelBtn = document.getElementById("composerCancel");
    var confirmView = document.getElementById("composerConfirm");
    var confirmSure = document.getElementById("confirmSure");
    var confirmReturn = document.getElementById("confirmReturn");
    var doneView = document.getElementById("composerDone");
    var doneNote = document.getElementById("composerDoneNote");
    var doneClose = document.getElementById("doneClose");
    var doneCopy = document.getElementById("doneCopy");
    var lastMessage = null;

    var boldBtn = toolbar.querySelector('[data-cmd="bold"]');
    var italicBtn = toolbar.querySelector('[data-cmd="italic"]');
    var markBtn = toolbar.querySelector('[data-cmd="hiliteColor"]');

    try {
      // makes the commands emit inline styles, which survive a paste into mail
      document.execCommand("styleWithCSS", false, true);
    } catch (err) {
      /* old engines keep the tag-based commands; both paste fine */
    }

    function words() {
      return countWords(editor.textContent);
    }

    function showView(view) {
      form.hidden = view !== "write";
      confirmView.hidden = view !== "confirm";
      doneView.hidden = view !== "done";
    }

    function sync() {
      var n = words();
      count.textContent = String(n);
      foot.classList.toggle("is-ready", n >= MIN_WORDS);
      send.disabled = n < MIN_WORDS;
      editor.classList.toggle("is-empty", !editor.textContent.trim());
    }

    function emailOk() {
      return email.value.trim() !== "" && email.checkValidity();
    }

    function showEmailError(show) {
      var bad = show && !emailOk();
      emailError.hidden = !bad;
      email.setAttribute("aria-invalid", bad ? "true" : "false");
    }

    function insideEditor() {
      var sel = window.getSelection();
      return !!(sel && sel.anchorNode && editor.contains(sel.anchorNode));
    }

    function markToolbar() {
      var inside = insideEditor();

      function active(cmd) {
        if (!inside) return false;
        try {
          return document.queryCommandState(cmd);
        } catch (err) {
          return false;
        }
      }

      [[boldBtn, "bold"], [italicBtn, "italic"], [markBtn, "hiliteColor"]].forEach(
        function (pair) {
          var on = !!active(pair[1]);
          pair[0].classList.toggle("is-on", on);
          pair[0].setAttribute("aria-pressed", on ? "true" : "false");
        }
      );
    }

    function setDoneNote(formatted) {
      doneNote.textContent = formatted
        ? "Your mail window opened with this message ready. Click into it, press Ctrl+A then Ctrl+V to bring the formatting across, then send from there. If nothing opened, copy the message and mail it to the address below."
        : "Your mail window opened with this message ready. Press Send there — it comes straight to me, and a copy stays in your Sent folder. If nothing opened, copy the message and mail it to the address below.";
    }

    /* the styled copy, so a paste keeps bold, italics, size and highlight */
    function copyRich(html, plain) {
      if (!navigator.clipboard || !window.ClipboardItem) return Promise.reject();
      try {
        return navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([plain], { type: "text/plain" })
          })
        ]);
      } catch (err) {
        return Promise.reject(err);
      }
    }

    function copyPlain(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text);
      }
      return Promise.reject();
    }

    /* if the clipboard API is refused, a selected textarea still copies */
    function copyAncient(text) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      document.body.appendChild(area);
      area.select();

      var copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (err) {
        copied = false;
      }
      document.body.removeChild(area);
      return copied;
    }

    function openDialog() {
      if (dialog.open) return;
      dialog.showModal();
      document.body.style.setProperty(
        "--scrollbar-w",
        Math.max(0, window.innerWidth - document.documentElement.clientWidth) + "px"
      );
      document.body.classList.add("is-composing");
      showView("write");
      sync();
      if (window.innerWidth > 620) email.focus();
    }

    function requestCancel() {
      // nothing worth confirming: just get out of the way
      if (words() === 0 && email.value.trim() === "") {
        dialog.close();
        return;
      }
      showView("confirm");
      confirmReturn.focus();
    }

    openBtn.addEventListener("click", openDialog);

    dialog.addEventListener("close", function () {
      document.body.classList.remove("is-composing");
      document.body.style.removeProperty("--scrollbar-w");
      form.reset();
      editor.innerHTML = "";
      lastMessage = null;
      doneCopy.textContent = "Copy message";
      showEmailError(false);
      showView("write");
      sync();
      markToolbar();
    });

    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      if (!doneView.hidden) {
        dialog.close();
        return;
      }
      if (!confirmView.hidden) {
        showView("write");
        return;
      }
      requestCancel();
    });

    email.addEventListener("input", function () {
      showEmailError(false);
    });

    editor.addEventListener("input", sync);

    document.addEventListener("selectionchange", function () {
      if (!dialog.open || form.hidden) return;
      markToolbar();
    });

    /* keep the caret while a toolbar button is pressed */
    toolbar.addEventListener("mousedown", function (event) {
      if (event.target.closest("button")) event.preventDefault();
    });

    toolbar.addEventListener("click", function (event) {
      var btn = event.target.closest("button");
      if (!btn) return;

      var cmd = btn.getAttribute("data-cmd");
      var size = btn.getAttribute("data-size");

      if (!insideEditor()) editor.focus();

      try {
        if (cmd) document.execCommand(cmd, false, btn.getAttribute("data-color") || null);
        if (size) document.execCommand("fontSize", false, size);
      } catch (err) {
        /* an engine that refuses the command simply leaves the text alone */
      }

      editor.focus();
      sync();
      markToolbar();
    });

    cancelBtn.addEventListener("click", requestCancel);

    confirmReturn.addEventListener("click", function () {
      showView("write");
      (words() ? editor : email).focus();
    });

    confirmSure.addEventListener("click", function () {
      dialog.close();
    });

    doneClose.addEventListener("click", function () {
      dialog.close();
    });

    doneCopy.addEventListener("click", function () {
      if (!lastMessage) return;

      var report = function (ok) {
        doneCopy.textContent = ok ? "Copied" : "Press Ctrl+C";
        window.setTimeout(function () {
          doneCopy.textContent = "Copy message";
        }, 2400);
      };

      copyRich(lastMessage.html, lastMessage.plain)
        .then(function () {
          report(true);
        })
        .catch(function () {
          copyPlain(lastMessage.plain)
            .then(function () {
              report(true);
            })
            .catch(function () {
              report(copyAncient(lastMessage.plain));
            });
        });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (words() < MIN_WORDS) {
        sync();
        return;
      }

      if (!emailOk()) {
        showEmailError(true);
        email.focus();
        return;
      }
      showEmailError(false);

      var from = email.value.trim();
      var text = (editor.innerText || editor.textContent || "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      var plain = "From: " + from + "\n\n" + text;
      var html =
        '<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;">' +
        '<p style="margin:0 0 16px;font-size:13px;color:#666666;">From: ' +
        escapeHtml(from) +
        "</p>" +
        editor.innerHTML +
        "</div>";

      lastMessage = { html: html, plain: plain };
      setDoneNote(true);
      copyRich(html, plain).catch(function () {
        setDoneNote(false);
      });

      var url =
        GMAIL_COMPOSE +
        "&to=" +
        encodeURIComponent(MAIL_TO) +
        "&su=" +
        encodeURIComponent("Portfolio message from " + from) +
        "&body=" +
        encodeURIComponent(plain);

      // opened without noopener so a blocked popup is detectable; the handle is
      // severed immediately, which is what noopener would have done anyway
      var tab = window.open(url, "_blank");
      if (tab) {
        try {
          tab.opener = null;
        } catch (err) {
          /* cross-origin handle: already detached */
        }
      } else {
        // blocked: go there in this tab rather than leave a button that did nothing
        window.location.href = url;
      }
      showView("done");
      doneClose.focus();
    });

    sync();
  }

  /* ── boot ───────────────────────────────────────────────────────────── */

  function boot() {
    renderCertificates();
    setupReveal();
    setupHeader();
    setupNavToggle();
    setupComposer();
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
