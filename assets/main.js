/* ==========================================================================
   Mohammad Tahmeed Ryan — portfolio
   Behaviour: scene router, eclipse intro, laptop sequencing, paper slides,
   the letter composer. Plain DOM, no dependencies.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Sections are full-screen scenes. Each keeps a real-looking path, e.g.
     /about instead of /#about; Vercel rewrites them to index.html
     (vercel.json) and 404.html hands over any path the rewrites miss. */
  var ROUTES = {
    "/": { scene: "home" },
    "/about": { scene: "about" },
    "/qualifications": { scene: "qualifications", tab: "certificates" },
    "/skills": { scene: "qualifications", tab: "skills" },
    "/academic": { scene: "academic" },
    "/contact": { scene: "contact" },
    "/hobbies": { scene: "qualifications", tab: "skills" }
  };

  var SCENE_PATHS = {
    home: "/",
    about: "/about",
    qualifications: "/qualifications",
    academic: "/academic",
    contact: "/contact"
  };

  /* the order the sections sit in when you scroll through the site */
  var SCENE_ORDER = ["home", "about", "qualifications", "academic", "contact"];

  function sceneIndex(name) {
    var i = SCENE_ORDER.indexOf(name);
    return i < 0 ? 0 : i;
  }

  var scenes = {};
  var sceneNodes = document.querySelectorAll(".scene");
  for (var s = 0; s < sceneNodes.length; s++) {
    scenes[sceneNodes[s].getAttribute("data-scene")] = sceneNodes[s];
  }

  var currentScene = null;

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

  function routeFor(path) {
    var clean = normalisePath(path);
    return Object.prototype.hasOwnProperty.call(ROUTES, clean) ? ROUTES[clean] : null;
  }

  function canonicalPath(route) {
    if (route.scene === "qualifications" && route.tab === "skills") return "/skills";
    return SCENE_PATHS[route.scene] || "/";
  }

  /* ── small helpers ──────────────────────────────────────────────────── */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function sceneBody(scene) {
    return scene ? scene.querySelector(".scene-body") : null;
  }

  function scrollSceneTo(el, scene) {
    var body = sceneBody(scene);
    if (!body || !el) return;
    var top = el.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
    var target = Math.max(0, top - Math.min(120, body.clientHeight * 0.18));
    if (typeof body.scrollTo === "function") {
      body.scrollTo({ top: target, behavior: reduceMotion ? "auto" : "smooth" });
    } else {
      body.scrollTop = target;
    }
  }

  /* ── certificate grid ───────────────────────────────────────────────── */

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
        thumb.appendChild(paperMock());
      });
      thumb.appendChild(img);
      return thumb;
    }

    thumb.appendChild(paperMock());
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

  function buildCard(cert, index) {
    var href = cert.pdf || cert.image || null;
    // the card is never a link itself: a verification link has to sit inside it,
    // and a link inside a link is invalid. The title carries a stretched link
    // instead, so the whole card still opens the document.
    var card = document.createElement("article");
    card.className = "paper paper--cert";
    card.style.setProperty("--tilt", (index % 2 ? 0.55 : -0.55) + "deg");
    card.style.setProperty("--i", String(index));

    card.appendChild(buildThumb(cert));

    var body = el("div", "cert-body");

    var kicker = el("div", "cert-kicker");
    var meta = [cert.issuer, cert.date].filter(Boolean).join(" · ");
    kicker.appendChild(el("span", null, meta || "Certificate"));

    var badge = cert.pdf ? "PDF" : cert.image ? "View" : null;
    if (badge) kicker.appendChild(el("span", "cert-pdf", badge));
    body.appendChild(kicker);

    if (href) {
      var open = el("a", "cert-open", cert.title);
      open.href = href;
      open.target = "_blank";
      open.rel = "noreferrer noopener";
      open.setAttribute(
        "aria-label",
        "Open certificate: " + cert.title + (cert.pdf ? " (PDF)" : "")
      );
      var heading = el("h3", "cert-title");
      heading.appendChild(open);
      body.appendChild(heading);
    } else {
      body.appendChild(el("h3", "cert-title", cert.title));
    }

    if (cert.tags && cert.tags.length) {
      var tags = el("div", "cert-tags");
      cert.tags.forEach(function (t) {
        tags.appendChild(el("span", "tag", t));
      });
      body.appendChild(tags);
    }

    if (cert.verify) {
      var verify = el("a", "cert-verify", "Verify \u2197");
      verify.href = cert.verify;
      verify.target = "_blank";
      verify.rel = "noreferrer noopener";
      verify.title = "Verify this certificate on " + (cert.issuer || "the issuer");
      verify.setAttribute(
        "aria-label",
        "Verify " + cert.title + " on " + (cert.issuer || "the issuer") + " (opens in a new tab)"
      );
      body.appendChild(verify);
    }

    card.appendChild(body);
    return card;
  }

  function renderCertificates() {
    var papers = document.getElementById("papers");
    if (!papers || typeof CERTIFICATES === "undefined") return;

    if (!CERTIFICATES.length) {
      papers.appendChild(el("p", "section-sub", "Certificates are being added."));
      return;
    }

    // certificates go first; the note and the skills paper stay after them
    var first = papers.firstElementChild;
    CERTIFICATES.forEach(function (cert, i) {
      papers.insertBefore(buildCard(cert, i), first);
    });
  }

  /* ── scene switching ────────────────────────────────────────────────── */

  function showScene(name, opts) {
    var next = scenes[name];
    if (!next) return;

    var options = opts || {};
    var changed = currentScene !== next;
    var prev = currentScene;

    // the direction tells the stylesheet which way the new section travels
    var stage = document.getElementById("stage");
    if (stage && changed) stage.setAttribute("data-dir", reduceMotion ? "none" : options.dir || "none");

    if (changed) {
      if (prev) {
        prev.classList.remove("is-active");
        prev.classList.add("is-leaving");
        prev.setAttribute("aria-hidden", "true");
        try { prev.inert = true; } catch (err) { /* older engines */ }
        (function (node) {
          window.setTimeout(function () {
            // came back before the fade finished: leave its lighting alone
            if (node.classList.contains("is-active")) return;
            node.classList.remove("is-leaving", "is-lit");
          }, 780);
        })(prev);
        var pb = sceneBody(prev);
        if (pb) pb.scrollTop = 0;
      }

      next.classList.remove("is-leaving");
      next.classList.add("is-active");
      next.removeAttribute("aria-hidden");
      try { next.inert = false; } catch (err) { /* older engines */ }

      var nb = sceneBody(next);
      if (nb) nb.scrollTop = 0;

      currentScene = next;

      // the homepage runs its own eclipse intro; every other scene is lit here
      if (name === "home") {
        playHomeIntro();
      } else {
        next.classList.add("is-lit");
      }
      if (name === "qualifications") playQualSequence();

      var heading = next.querySelector("h1, h2");
      if (heading && !options.keepFocus) {
        try {
          heading.focus({ preventScroll: true });
        } catch (err) {
          heading.focus();
        }
      }
    }

    syncNav();
  }

  function syncNav() {
    var links = document.querySelectorAll(".nav a[data-route]");
    Array.prototype.forEach.call(links, function (link) {
      var route = routeFor(link.getAttribute("href"));
      var on = !!route && !!currentScene && route.scene === currentScene.getAttribute("data-scene");
      link.classList.toggle("is-active", on);
      if (on) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function navigate(path, opts) {
    var options = opts || {};
    var route = routeFor(path) || { scene: "home" };

    var from = currentScene ? currentScene.getAttribute("data-scene") : null;
    var dir = "none";
    if (!options.instant && from) {
      var step = sceneIndex(route.scene) - sceneIndex(from);
      dir = step > 0 ? "down" : step < 0 ? "up" : "none";
    }

    showScene(route.scene, { keepFocus: options.instant, dir: dir });

    if (route.scene === "qualifications") {
      setTab(route.tab || "certificates", {
        animate: options.animateTab !== false && route.tab === "skills"
      });
    }

    var canonical = canonicalPath(route);
    try {
      if (options.push) {
        window.history.pushState({}, "", canonical);
      } else if (options.replace || normalisePath(window.location.pathname) !== canonical) {
        window.history.replaceState({}, "", canonical);
      }
    } catch (err) {
      /* file:// previews cannot change the path — the scenes still switch */
    }
  }

  /* ── qualifications: certificates / skills ──────────────────────────── */

  function setTab(tab, opts) {
    var options = opts || {};
    var skills = document.getElementById("skillsPaper");
    var tabs = document.querySelectorAll(".subtab");

    Array.prototype.forEach.call(tabs, function (link) {
      var on = link.getAttribute("data-tab") === tab;
      link.classList.toggle("is-active", on);
      if (on) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (!skills) return;

    if (tab === "skills") {
      if (skills.hidden) {
        skills.hidden = false;
        // one frame of layout so the slide-in has somewhere to slide from
        void skills.offsetWidth;
      }
      skills.classList.add("is-in");
      if (options.animate) {
        window.setTimeout(function () {
          scrollSceneTo(skills, scenes.qualifications);
        }, 240);
      }
    } else {
      skills.classList.remove("is-in");
      skills.hidden = true;
    }
  }

  /* ── the eclipse ────────────────────────────────────────────────────── */

  var homePlayed = false;

  function playHomeIntro() {
    var home = scenes.home;
    if (!home) return;

    if (reduceMotion || homePlayed) {
      homePlayed = true;
      home.classList.add("is-lit");
      return;
    }

    home.classList.remove("is-lit");
    homePlayed = true;
    window.setTimeout(function () { home.classList.add("is-lit"); }, 1250);
    // if anything above ever throws, the homepage still arrives
    window.setTimeout(function () { home.classList.add("is-lit"); }, 3600);
  }

  /* ── qualifications: type the address, close, lay the papers down ───── */

  var QUAL_URL = "gravityking.info/qualifications";
  var qualTimers = [];
  var qualTyping = null;

  function later(fn, ms) {
    qualTimers.push(window.setTimeout(fn, ms));
  }

  function clearQualTimers() {
    qualTimers.forEach(window.clearTimeout);
    qualTimers = [];
    if (qualTyping) {
      window.clearInterval(qualTyping);
      qualTyping = null;
    }
  }

  function qualFinish() {
    var scene = scenes.qualifications;
    if (!scene) return;
    scene.classList.add("q-done");
    var skip = document.getElementById("skipIntro");
    if (skip) skip.hidden = true;

    // lean in to the papers that were just set down
    var body = sceneBody(scene);
    var papers = document.getElementById("papers");
    if (!body || !papers || reduceMotion) return;
    if (window.innerWidth < 900) return; // stacked layout: the reader scrolls
    // only lean in when the documents really run past the fold
    if (body.scrollHeight <= body.clientHeight + 120) return;
    window.setTimeout(function () {
      if (!scene.classList.contains("is-active")) return;
      if (body.scrollTop > 24) return;
      body.scrollTo({ top: Math.min(160, body.scrollHeight - body.clientHeight), behavior: "smooth" });
    }, 260);
  }

  function skipQual() {
    var scene = scenes.qualifications;
    if (!scene) return;
    clearQualTimers();
    var url = document.getElementById("urlText");
    if (url) url.textContent = QUAL_URL;
    scene.classList.remove("q-typing", "q-zoomed", "q-closing");
    scene.classList.add("q-open", "q-placed", "q-done");
    var skip = document.getElementById("skipIntro");
    if (skip) skip.hidden = true;
  }

  function playQualSequence() {
    var scene = scenes.qualifications;
    if (!scene) return;

    clearQualTimers();

    // a reader who has scrolled down watches the sequence from the top
    var body = sceneBody(scene);
    if (body) body.scrollTop = 0;

    var url = document.getElementById("urlText");
    var skip = document.getElementById("skipIntro");
    // the sequence runs on every arrival, unless the reader asked for less motion
    var fast = reduceMotion;

    scene.classList.remove("q-open", "q-typing", "q-zoomed", "q-closing", "q-placed", "q-done");

    if (url) url.textContent = fast ? QUAL_URL : "";
    if (skip) skip.hidden = fast;

    if (fast) {
      scene.classList.add("q-open", "q-placed", "q-done");
      return;
    }

    scene.classList.add("q-open", "q-typing");

    var i = 0;
    var step = window.innerWidth < 620 ? 40 : 55;

    // the window settles first, then the address types itself
    later(function () {
      qualTyping = window.setInterval(function () {
        i++;
        if (url) url.textContent = QUAL_URL.slice(0, i);
        if (i < QUAL_URL.length) return;

        window.clearInterval(qualTyping);
        qualTyping = null;
        scene.classList.remove("q-typing");

        // a beat to read the finished address, then the camera move
        later(function () { scene.classList.add("q-zoomed"); }, 520);
        later(function () {
          scene.classList.remove("q-zoomed");
          scene.classList.add("q-closing");
        }, 1450);
        later(function () { scene.classList.add("q-placed"); }, 2200);
        later(qualFinish, 2750);
      }, step);
    }, 600);

    // a sequence that stalls must never keep the papers off the screen
    later(function () {
      if (!scene.classList.contains("q-placed")) skipQual();
    }, 8000);
  }

  /* ── routing ────────────────────────────────────────────────────────── */

  function onLinkClick(event) {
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

    var link = event.target.closest ? event.target.closest("a[data-route]") : null;
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

    var route = routeFor(link.getAttribute("href"));
    if (!route) return;

    event.preventDefault();
    var sameScene = currentScene && route.scene === currentScene.getAttribute("data-scene");

    navigate(link.getAttribute("href"), {
      push: true,
      animateTab: sameScene && route.tab === "skills"
    });

    if (sameScene && route.scene === "qualifications") {
      if (route.tab === "skills") {
        revealSkills(); // the tab you are already on still shows its paper
      } else {
        playQualSequence(); // choosing Qualifications again sets the papers down
      }
    }
  }

  function revealSkills() {
    var skills = document.getElementById("skillsPaper");
    if (!skills || skills.hidden) return;
    scrollSceneTo(skills, scenes.qualifications);
  }

  function setupRouting() {
    navigate(window.location.pathname, { replace: true, instant: true, animateTab: false });

    document.addEventListener("click", onLinkClick);

    window.addEventListener("popstate", function () {
      navigate(window.location.pathname, { animateTab: false });
    });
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
      // stops the section behind the menu from scrolling under it
      document.documentElement.classList.toggle("nav-open", open);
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
      if (event.key !== "Escape") return;
      if (!header.classList.contains("is-nav-open")) return;
      setOpen(false);
      // the button that opened it gets the focus back
      toggle.focus();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 720) setOpen(false);
    });
  }

  /* ── the letter ─────────────────────────────────────────────────────── */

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
    var letter = document.getElementById("letter");
    if (!openBtn || !letter) return;

    if (typeof letter.scrollIntoView !== "function") return;

    var blank = document.getElementById("letterBlank");
    var closeLetterBtn = document.getElementById("composerClose");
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

    function isOpen() {
      return letter.classList.contains("is-open");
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

    function openLetter() {
      letter.classList.add("is-open");
      blank.hidden = true;
      closeLetterBtn.hidden = false;
      openBtn.setAttribute("aria-expanded", "true");
      showView("write");
      sync();
      window.setTimeout(function () {
        scrollSceneTo(letter, scenes.contact);
      }, 60);
      window.setTimeout(function () {
        if (window.innerWidth > 620) {
          try {
            email.focus({ preventScroll: true });
          } catch (err) {
            email.focus();
          }
        }
      }, 340);
    }

    function resetLetter() {
      form.reset();
      editor.innerHTML = "";
      lastMessage = null;
      doneCopy.textContent = "Copy message";
      showEmailError(false);
      showView("write");
      sync();
      markToolbar();
    }

    function closeLetter() {
      letter.classList.remove("is-open");
      blank.hidden = false;
      closeLetterBtn.hidden = true;
      openBtn.setAttribute("aria-expanded", "false");
      resetLetter();
      try {
        openBtn.focus({ preventScroll: true });
      } catch (err) {
        openBtn.focus();
      }
    }

    function requestCancel() {
      if (words() === 0 && email.value.trim() === "") {
        closeLetter();
        return;
      }
      showView("confirm");
      confirmReturn.focus();
    }

    openBtn.addEventListener("click", function () {
      if (isOpen()) {
        revealLetter();
        return;
      }
      openLetter();
    });

    function revealLetter() {
      scrollSceneTo(letter, scenes.contact);
    }

    closeLetterBtn.addEventListener("click", requestCancel);
    cancelBtn.addEventListener("click", requestCancel);

    confirmReturn.addEventListener("click", function () {
      showView("write");
      (words() ? editor : email).focus();
    });

    confirmSure.addEventListener("click", closeLetter);
    doneClose.addEventListener("click", closeLetter);

    email.addEventListener("input", function () {
      showEmailError(false);
    });

    editor.addEventListener("input", sync);

    document.addEventListener("selectionchange", function () {
      if (!isOpen() || form.hidden) return;
      markToolbar();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !isOpen()) return;
      if (!doneView.hidden) {
        closeLetter();
        return;
      }
      if (!confirmView.hidden) {
        showView("write");
        return;
      }
      requestCancel();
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
      doneNote.textContent =
        "Your mail window opened with this message ready. Press Send there — it comes straight to me, and a copy stays in your Sent folder. If nothing opened, copy the message and mail it to the address below.";
      copyRich(html, plain).catch(function () {
        /* the copy button stays available for a manual copy */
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

  /* ── moving between sections ─────────────────────────────────────────── */

  /* Each section keeps its own scroll, and reaching an end never hands you on
     by itself: the edge has to be held for a moment, and then pushed through
     with a real gesture, so a stray notch of the wheel or a nervous trackpad
     twitch leaves you exactly where you were. A deliberate push carries you
     to the next section, which slides in under the same motion. */
  function setupGlide() {
    var stage = document.getElementById("stage");
    if (!stage || reduceMotion) return;

    var GAP = 160; // ms between wheel events that still reads as one gesture
    var HOLD = 320; // ms of continuous pushing before a handoff can happen
    var PUSH = 200; // ...and the travel that has to come with it
    var LOCK = 1500; // ms after a handoff before another is allowed
    var SWIPE = 140; // px of touch travel that counts as deliberate
    var AXIS = 1.8; // a swipe must be this much more vertical than sideways

    var lockedUntil = 0;
    var pushStart = 0;
    var lastEvent = 0;
    var acc = 0;
    var lastSign = 0;

    function resetMotion() {
      pushStart = 0;
      lastEvent = 0;
      acc = 0;
      lastSign = 0;
    }

    function edgesOf(body) {
      return {
        top: body.scrollTop <= 2,
        bottom: body.scrollTop + body.clientHeight >= body.scrollHeight - 2
      };
    }

    function glide(delta) {
      var name = currentScene ? currentScene.getAttribute("data-scene") : null;
      if (!name) return;
      var next = SCENE_ORDER[sceneIndex(name) + delta];
      if (!next) return;
      lockedUntil = Date.now() + LOCK;
      resetMotion();
      navigate(SCENE_PATHS[next], { push: true });
    }

    window.addEventListener(
      "wheel",
      function (event) {
        if (event.ctrlKey) return;
        var now = Date.now();
        if (now < lockedUntil) return;

        var body = sceneBody(currentScene);
        if (!body) return;

        var edges = edgesOf(body);
        var down = event.deltaY > 0;
        var atEdge = down ? edges.bottom : edges.top;
        if (!atEdge) { resetMotion(); return; }

        // one event is never enough: a handoff needs a push that goes on
        var sign = down ? 1 : -1;
        if (sign !== lastSign || now - lastEvent > GAP) {
          lastSign = sign;
          pushStart = now;
          acc = 0;
        }
        lastEvent = now;
        acc += Math.abs(event.deltaY);

        if (now - pushStart < HOLD || acc < PUSH) return;
        glide(sign);
      },
      { passive: true }
    );

    var startX = 0;
    var startY = 0;
    var tracking = false;

    stage.addEventListener(
      "touchstart",
      function (event) {
        // never steal a swipe from the letter or a form field
        tracking =
          event.touches.length === 1 &&
          !(event.target.closest && event.target.closest("input, textarea, [contenteditable], .editor"));
        if (!tracking) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchend",
      function (event) {
        if (!tracking) return;
        tracking = false;
        if (Date.now() < lockedUntil) return;
        var touch = event.changedTouches[0];
        if (!touch) return;
        var dx = startX - touch.clientX;
        var dy = startY - touch.clientY;
        // a short drag is a scroll, not a request for the next section
        if (Math.abs(dy) < SWIPE || Math.abs(dy) < Math.abs(dx) * AXIS) return;
        var body = sceneBody(currentScene);
        if (!body) return;
        var edges = edgesOf(body);
        if (dy > 0 && edges.bottom) glide(1);
        if (dy < 0 && edges.top) glide(-1);
      },
      { passive: true }
    );
  }

  /* ── boot ───────────────────────────────────────────────────────────── */

  function boot() {
    renderCertificates();
    setupNavToggle();
    setupComposer();
    setupRouting();
    setupGlide();

    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());

    if (currentScene && currentScene.getAttribute("data-scene") === "home") {
      playHomeIntro();
    }

    var skip = document.getElementById("skipIntro");
    if (skip) skip.addEventListener("click", skipQual);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
