/**
 * Kyra chatbot loader: the only file a customer's website loads.
 *
 *   <script>window.eazbotConfig = { accountId: "…", chatbotId: "…" };</script>
 *   <script src="https://chatbot.kyraitsolutions.com/widget/chatbot-script.js" async></script>
 *
 * It adds one iframe (the chat app) and keeps it sized to what the chat needs:
 * just the launcher while closed, the chat window when open, the full screen on phones.
 * All animation happens inside the iframe; the iframe itself is always transparent.
 *
 * Source: widget/chatbot-script.js. Build with `npm run build:widget`, which writes
 * public/widget/chatbot-script.js (the file websites load).
 */
(function () {
  "use strict";

  var FRAME_ID = "kyra-chatbot-frame";
  var MOBILE_MAX = 640; // px: at or below this width the open chat fills the screen
  var EDGE = 4; // px between the iframe and the screen edge (the app adds its own padding)

  if (window.__kyraChatbotLoaded) return;
  window.__kyraChatbotLoaded = true;

  // Where the chat app lives: the origin this script was served from.
  var script =
    document.currentScript ||
    document.querySelector('script[src*="chatbot-script.js"]');
  var appOrigin = "https://chatbot.kyraitsolutions.com";
  try {
    if (script && script.src) appOrigin = new URL(script.src, location.href).origin;
  } catch {
    /* keep the default */
  }

  function readConfig() {
    var cfg = window.eazbotConfig || window.kyraChatbotConfig || {};
    var data = (script && script.dataset) || {};
    return {
      accountId: String(cfg.accountId || data.accountId || ""),
      chatbotId: String(cfg.chatbotId || data.chatbotId || ""),
    };
  }

  var frame = null;
  var styleEl = null;
  var state = "loading"; // loading | hidden | closed | open
  var position = "bottom-right";
  var closedSize = { width: 0, height: 0 };
  var openSize = { width: 412, height: 720 };
  var pending = []; // commands sent before the app is ready
  var ready = false;
  var lockedScroll = null;

  function isMobile() {
    var vv = window.visualViewport;
    return Math.min(window.innerWidth, vv ? vv.width : window.innerWidth) <= MOBILE_MAX;
  }

  function post(type, payload) {
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({ source: "kyra-host", type: type, payload: payload || {} }, appOrigin);
  }

  function hostInfo() {
    var vv = window.visualViewport;
    return {
      mobile: isMobile(),
      width: vv ? vv.width : window.innerWidth,
      height: vv ? vv.height : window.innerHeight,
      pageUrl: location.href,
      pageTitle: document.title,
    };
  }

  // The page's own CSS must never reach the iframe, so every rule is !important
  // and scoped to its id. color-scheme: normal keeps it transparent on dark-mode sites.
  function baseCss() {
    return (
      "#" + FRAME_ID + "{" +
      "position:fixed!important;display:block!important;border:0!important;margin:0!important;padding:0!important;" +
      "background:transparent!important;color-scheme:normal!important;box-shadow:none!important;outline:none!important;" +
      "max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;" +
      "transform:none!important;filter:none!important;opacity:1!important;visibility:visible!important;" +
      "transition:none!important;animation:none!important;clip-path:none!important;mask:none!important;" +
      "float:none!important;box-sizing:content-box!important;zoom:1!important;" +
      "z-index:2147483000!important;overflow:hidden!important;border-radius:0!important;pointer-events:auto!important;" +
      "inset:auto;" +
      "}" +
      "#" + FRAME_ID + "[data-state=hidden],#" + FRAME_ID + "[data-state=loading]{display:none!important}"
    );
  }

  function set(prop, value) {
    frame.style.setProperty(prop, value, "important");
  }

  function lockScroll(lock) {
    var html = document.documentElement;
    var body = document.body;
    if (lock && !lockedScroll) {
      lockedScroll = { html: html.style.overflow, body: body.style.overflow };
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
    } else if (!lock && lockedScroll) {
      html.style.overflow = lockedScroll.html;
      body.style.overflow = lockedScroll.body;
      lockedScroll = null;
    }
  }

  // The visible part of the screen. Positions use it rather than right/bottom, so the chat
  // stays on screen even on pages that overflow sideways or while the visitor pinch-zooms.
  function visibleBox() {
    var vv = window.visualViewport;
    if (vv) return { left: vv.offsetLeft, top: vv.offsetTop, width: vv.width, height: vv.height };
    var el = document.documentElement;
    return { left: 0, top: 0, width: el.clientWidth || window.innerWidth, height: window.innerHeight };
  }

  function layout() {
    if (!frame) return;
    frame.setAttribute("data-state", state);
    if (state === "hidden" || state === "loading") {
      lockScroll(false);
      return;
    }

    var box = visibleBox();
    var top = position.indexOf("top") === 0;
    var left = position.slice(-4) === "left";
    set("right", "auto");
    set("bottom", "auto");

    if (state === "open" && isMobile()) {
      // Full screen, following the visual viewport so the on-screen keyboard never hides the input.
      set("left", box.left + "px");
      set("top", box.top + "px");
      set("width", box.width + "px");
      set("height", box.height + "px");
      lockScroll(true);
      return;
    }

    lockScroll(false);
    var size = state === "open" ? openSize : closedSize;
    var w = Math.min(size.width, box.width - EDGE);
    var h = Math.min(size.height, box.height - EDGE * 2);
    set("width", w + "px");
    set("height", h + "px");
    set("left", (left ? box.left + EDGE : box.left + box.width - w - EDGE) + "px");
    set("top", (top ? box.top + EDGE : box.top + box.height - h - EDGE) + "px");
  }

  /* ---------- Analytics (dashboard → Chatbots → Tracking) ----------
   * Chat events go into this page's dataLayer (Google Tag Manager) and gtag (GA4), so they
   * count on the website's own analytics. Ids are checked strictly: only Google's tag is ever loaded. */
  function addScript(src) {
    var el = document.createElement("script");
    el.async = true;
    el.src = src;
    (document.head || document.documentElement).appendChild(el);
  }

  function hasTag(id, path) {
    return (
      (window.google_tag_manager && window.google_tag_manager[id]) ||
      document.querySelector('script[src*="' + path + "?id=" + id + '"]')
    );
  }

  function loadTags(p) {
    var gtm = /^GTM-[A-Z0-9]{4,12}$/.test(p.gtmId || "") ? p.gtmId : "";
    var ga4 = /^G-[A-Z0-9]{4,15}$/.test(p.ga4Id || "") ? p.ga4Id : "";
    window.dataLayer = window.dataLayer || [];
    if (gtm && !hasTag(gtm, "gtm.js")) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript("https://www.googletagmanager.com/gtm.js?id=" + gtm);
    }
    if (ga4 && !hasTag(ga4, "gtag/js")) {
      if (typeof window.gtag !== "function") {
        window.gtag = function () {
          window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
      }
      window.gtag("config", ga4);
      addScript("https://www.googletagmanager.com/gtag/js?id=" + ga4);
    }
  }

  function trackEvent(p) {
    var name = String(p.event || "");
    if (!/^kyra_chat_[a-z_]{2,20}$/.test(name)) return;
    var params = {};
    var raw = p.params || {};
    Object.keys(raw).forEach(function (k) {
      if (typeof raw[k] === "string" || typeof raw[k] === "number") params[k] = raw[k];
    });
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params));
    if (typeof window.gtag === "function") window.gtag("event", name, params);
  }

  function onMessage(event) {
    if (!frame || event.source !== frame.contentWindow || event.origin !== appOrigin) return;
    var data = event.data;
    if (!data || data.source !== "kyra-chatbot") return;
    var p = data.payload || {};

    switch (data.type) {
      case "READY":
        ready = true;
        var cfg = readConfig();
        post("INIT", Object.assign({}, cfg, hostInfo()));
        pending.splice(0).forEach(function (cmd) {
          post("COMMAND", { action: cmd });
        });
        break;
      case "LAYOUT":
        if (p.position) position = String(p.position).toLowerCase();
        if (p.closed) closedSize = p.closed;
        if (p.open) openSize = p.open;
        if (p.state) state = p.state;
        layout();
        break;
      case "ANALYTICS":
        loadTags(p);
        break;
      case "TRACK":
        trackEvent(p);
        break;
      case "OPEN_URL":
        // Links from the chat open in a new tab of the visitor's browser.
        if (/^https?:\/\//i.test(String(p.url || ""))) window.open(p.url, "_blank", "noopener");
        break;
    }
  }

  var lastMobile = null;
  function onViewportChange() {
    layout();
    var m = isMobile();
    if (ready && m !== lastMobile) post("HOST", hostInfo());
    lastMobile = m;
  }

  function command(action) {
    if (ready) post("COMMAND", { action: action });
    else {
      pending.push(action);
      mount(); // the site wants the chat now: don't wait for idle time
    }
  }

  function mount() {
    if (document.getElementById(FRAME_ID)) return;
    var cfg = readConfig();
    if (!cfg.accountId || !cfg.chatbotId) {
      console.warn("[Kyra chatbot] Missing accountId or chatbotId in window.eazbotConfig.");
      return;
    }

    styleEl = document.createElement("style");
    styleEl.setAttribute("data-kyra-chatbot", "");
    styleEl.textContent = baseCss();
    (document.head || document.documentElement).appendChild(styleEl);

    frame = document.createElement("iframe");
    frame.id = FRAME_ID;
    frame.title = "Chat with us";
    frame.setAttribute("data-state", "loading");
    frame.setAttribute("allow", "clipboard-write; autoplay; fullscreen");
    frame.setAttribute("allowtransparency", "true");
    frame.src =
      appOrigin +
      "/?accountId=" + encodeURIComponent(cfg.accountId) +
      "&chatbotId=" + encodeURIComponent(cfg.chatbotId) +
      "&embed=1";

    window.addEventListener("message", onMessage);
    window.addEventListener("resize", onViewportChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onViewportChange);
      window.visualViewport.addEventListener("scroll", onViewportChange);
    }
    lastMobile = isMobile();
    // On <html>, not <body>: a transform or filter on body would break position:fixed,
    // and apps that re-render body would remove the chat.
    document.documentElement.appendChild(frame);
  }

  // Small public API: KyraChat.open(), .close(), .toggle()
  window.KyraChat = {
    open: function () { command("open"); },
    close: function () { command("close"); },
    toggle: function () { command("toggle"); },
  };

  // Start the chat only once the website has finished loading and the browser is idle,
  // so the chat never competes with the site's own content (LCP) or blocks its first paint.
  var scheduled = false;
  function scheduleMount() {
    if (scheduled) return;
    scheduled = true;
    if (window.requestIdleCallback) window.requestIdleCallback(mount, { timeout: 2000 });
    else setTimeout(mount, 200);
  }
  if (document.readyState === "complete") scheduleMount();
  else window.addEventListener("load", scheduleMount);
})();
