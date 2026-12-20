"use client";

import { useEffect, useRef } from "react";

import { BASE_URL_API, VISITOR_INIT_COOLDOWN } from "@/constant/constant";
import { useChatbotContext } from "@/context/ChatbotContext";
import { getLastInitAt, getVisitorId, setLastInitAt } from "@/lib/visitor";
import type { WidgetTheme } from "@/lib/theme";
import ChatbotFooter from "./ChatbotFooter";
import ChatbotHeader from "./ChatbotHeader";
import ChatHome from "./ChatbotHome";
import ChatbotMain from "./ChatbotMain";
import ChatbotTabs from "./ChatbotTabs";
import ChatMessagesLists from "./ChatMessagesLists";

type ChatbotWindowProps = {
  state: "open" | "closing";
  animation: WidgetTheme["animation"];
  onClose: () => void;
  fullscreen: boolean;
  width: number;
  maxHeight: number;
};

const ChatbotWindow = ({ state, animation, onClose, fullscreen, width, maxHeight }: ChatbotWindowProps) => {
  const { view, chatbotData, accountId, chatbotId, theme } = useChatbotContext();
  const submitRef = useRef<((msg: string) => void) | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Let the visitor's arrival be counted (at most every couple of minutes).
  useEffect(() => {
    if (!accountId || !chatbotId) return;
    if (Date.now() - getLastInitAt() < VISITOR_INIT_COOLDOWN) return;
    setLastInitAt(Date.now());
    fetch(`${BASE_URL_API}/api/visitor/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId,
        visitorId: getVisitorId(),
        platform: "chatbot",
        identifiers: { chatbotId },
      }),
    }).catch(() => undefined);
  }, [accountId, chatbotId]);

  // Move focus into the chat when it opens, for keyboard and screen-reader users.
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={chatbotData?.name || "Chat"}
      data-state={state}
      data-anim={animation}
      data-full={fullscreen}
      className="kc-window kyra-chat-window flex min-h-0 flex-col overflow-hidden bg-[#F8FAFC] outline-none"
      style={
        fullscreen
          ? { width: "100%", height: "100%", flex: "1 1 auto" }
          : {
              width,
              maxWidth: "100%",
              flex: `0 1 ${maxHeight}px`,
              borderRadius: theme.radius + 4,
              // No drop shadow: the iframe edge would cut it into a visible box. A thin outline keeps the edge on white pages.
              boxShadow: "0 0 0 1px rgba(15,23,42,0.10)",
            }
      }
    >
      <ChatbotHeader onClose={onClose} />

      <div className="relative min-h-0 flex-1">
        {view === "home" && <ChatHome />}
        {view === "chats" && <ChatMessagesLists />}
        {view === "messages area" && (
          <ChatbotMain
            config={chatbotData?.config || null}
            submitRef={submitRef}
            nodes={chatbotData?.flow?.nodes || []}
            edges={chatbotData?.flow?.edges || []}
            accountId={accountId}
            chatbotId={chatbotId}
          />
        )}
      </div>

      {view === "messages area" ? (
        <ChatbotFooter onSend={(m) => submitRef.current?.(m)} />
      ) : (
        <ChatbotTabs />
      )}

      {theme.branding && (
        <p className="kyra-chat-branding shrink-0 bg-white pb-2 text-center text-[11px] text-slate-400">
          {theme.branding}
        </p>
      )}
    </section>
  );
};

export default ChatbotWindow;
