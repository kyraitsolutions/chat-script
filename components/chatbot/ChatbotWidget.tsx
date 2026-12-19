"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { BASE_URL_API } from "@/constant/constant";
import { useChatbotContext } from "@/context/ChatbotContext";
import { configureTracking, track } from "@/lib/analytics";
import { isEmbedded, onHostMessage, postToHost } from "@/lib/bridge";
import { loadFont, themeVars } from "@/lib/theme";
import ChatbotButton from "./ChatbotButton";
import ChatbotWindow from "./ChatbotWindow";

/** Room around the launcher and window inside the iframe, so shadows and hover scale aren't clipped. */
const PAD = 16;
const GAP = 12;
const WINDOW_W = 380;
const WINDOW_H = 540; // chat window height on desktop (phones get the full screen)
const CLOSE_MS = 220;

type Phase = "closed" | "open" | "closing";

const ChatbotWidget = () => {
  const { setChatbotData, chatbotData, theme, accountId, chatbotId, setIds, setHost, fullscreen } =
    useChatbotContext();
  const [phase, setPhase] = useState<Phase>("closed");
  const [failed, setFailed] = useState(false);
  const launcherRef = useRef<HTMLDivElement>(null);
  const [launcherBox, setLauncherBox] = useState({ width: 0, height: 0 });

  const active = Boolean(chatbotData) && chatbotData?.status !== false && !failed;
  const isOpen = phase === "open";

  /* ---------- Connect to the page that embeds us ---------- */
  useEffect(() => {
    // Ids come in the iframe URL (new loader) or in INIT (any loader).
    const params = new URLSearchParams(window.location.search);
    const fromUrl = { accountId: params.get("accountId") || "", chatbotId: params.get("chatbotId") || "" };
    if (fromUrl.accountId && fromUrl.chatbotId) setIds(fromUrl);
    if (!isEmbedded()) {
      const mq = window.matchMedia("(max-width: 640px)");
      const sync = () => setHost({ mobile: mq.matches, width: window.innerWidth, height: window.innerHeight });
      sync();
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }

    const off = onHostMessage((msg) => {
      if (msg.type === "INIT") {
        const { accountId: a, chatbotId: c, ...host } = msg.payload;
        if (a && c) setIds({ accountId: a, chatbotId: c });
        setHost(host);
      } else if (msg.type === "HOST") {
        setHost(msg.payload);
      } else if (msg.type === "COMMAND") {
        const action = msg.payload.action;
        setPhase((p) => {
          const opening = action === "open" || (action === "toggle" && p !== "open");
          return opening ? "open" : p === "open" ? "closing" : p;
        });
      }
    });
    postToHost("READY");
    return off;
  }, [setHost, setIds]);

  /* ---------- Load the chatbot's settings and flow ---------- */
  useEffect(() => {
    if (!accountId || !chatbotId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${BASE_URL_API}/api/chatbot/${accountId}/${chatbotId}/flow`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setChatbotData(data?.result?.doc ?? null);
        if (!cancelled && data?.result?.doc) configureTracking(data.result.doc, chatbotId);
        if (!cancelled && !data?.result?.doc) setFailed(true);
      } catch (error) {
        console.error("[Kyra chatbot] Could not load the chatbot:", error);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, chatbotId, setChatbotData]);

  useEffect(() => {
    if (theme.font) loadFont(theme.font);
  }, [theme.font]);

  /* ---------- Open / close ---------- */
  // Analytics: one event per open and per close.
  const lastPhase = useRef<Phase>("closed");
  useEffect(() => {
    if (phase === "open" && lastPhase.current !== "open") track("open");
    if (phase === "closing" && lastPhase.current === "open") track("close");
    lastPhase.current = phase;
  }, [phase]);

  const close = useCallback(() => setPhase((p) => (p === "open" ? "closing" : p)), []);
  const toggle = useCallback(() => setPhase((p) => (p === "open" ? "closing" : "open")), []);

  useEffect(() => {
    if (phase !== "closing") return;
    const t = setTimeout(() => setPhase("closed"), theme.animation === "none" ? 0 : CLOSE_MS);
    return () => clearTimeout(t);
  }, [phase, theme.animation]);

  // Escape closes the chat.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  // Dashboard → Behaviour → "Open the chat by itself", once per visit.
  useEffect(() => {
    const seconds = (chatbotData?.config as { autoOpenAfterSeconds?: number | null } | undefined)?.autoOpenAfterSeconds;
    if (!active || seconds == null || seconds < 0) return;
    const key = `kc-auto-opened-${chatbotId}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      /* storage blocked */
    }
    const t = setTimeout(() => {
      setPhase((p) => (p === "closed" ? "open" : p));
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        /* storage blocked */
      }
    }, seconds * 1000);
    return () => clearTimeout(t);
  }, [active, chatbotData, chatbotId]);

  /* ---------- Tell the page how much room we need ---------- */
  useLayoutEffect(() => {
    const el = launcherRef.current;
    if (!el) return;
    const measure = () => setLauncherBox({ width: Math.ceil(el.offsetWidth), height: Math.ceil(el.offsetHeight) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, phase, theme.showLauncher]);

  useEffect(() => {
    if (!chatbotData && !failed) return; // still loading: stay hidden
    const launcherH = theme.showLauncher ? theme.launcherSize : 0;
    postToHost("LAYOUT", {
      state: !active ? "hidden" : phase === "closed" ? (theme.showLauncher ? "closed" : "hidden") : "open",
      position: theme.position,
      closed: { width: launcherBox.width + PAD * 2, height: launcherBox.height + PAD * 2 },
      open: {
        width: WINDOW_W + PAD * 2,
        height: WINDOW_H + (launcherH ? launcherH + GAP : 0) + PAD * 2,
      },
    });
  }, [active, chatbotData, failed, phase, launcherBox, theme.showLauncher, theme.launcherSize, theme.position]);

  if (!active) return null;

  const top = theme.position.startsWith("top");
  const left = theme.position.endsWith("left");
  const showWindow = phase !== "closed";
  const showLauncher = theme.showLauncher && !(fullscreen && showWindow);

  return (
    <div
      className="kc-root fixed inset-0 flex"
      style={{
        ...themeVars(theme),
        padding: fullscreen && showWindow ? 0 : PAD,
        gap: GAP,
        flexDirection: top ? "column-reverse" : "column",
        alignItems: left ? "flex-start" : "flex-end",
        justifyContent: "flex-end",
        ["--kc-origin" as string]: `${top ? "top" : "bottom"} ${left ? "left" : "right"}`,
        ["--kc-slide" as string]: top ? "-16px" : "16px",
        ["--kc-label-x" as string]: left ? "-8px" : "8px",
      }}
    >
      {theme.customCSS && <style>{theme.customCSS}</style>}

      {showWindow && (
        <ChatbotWindow
          state={phase === "closing" ? "closing" : "open"}
          animation={theme.animation}
          onClose={close}
          fullscreen={fullscreen}
          maxHeight={WINDOW_H}
          width={WINDOW_W}
        />
      )}

      {showLauncher && (
        <div ref={launcherRef} className="shrink-0">
          <ChatbotButton open={isOpen} onClick={toggle} align={left ? "left" : "right"} />
        </div>
      )}
    </div>
  );
};

export default ChatbotWidget;
