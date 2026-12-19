"use client";

import { track } from "@/lib/analytics";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

import type { HostInfo } from "@/lib/bridge";
import { resolveTheme, type WidgetTheme } from "@/lib/theme";
import { getVisitorId } from "@/lib/visitor";
import { initConversation } from "@/services/conversation";
import type { TChatBotData } from "@/types/chat-bot.type";
import { createSession, getSession } from "@/utils/chatbot/chatbotIndexDb";

export type View = "home" | "chats" | "messages area" | null;

export type TInputType = "text" | "email" | "phone" | "date" | "date-range" | "textarea";

/** What the conversation is waiting for, when it isn't waiting for typed input. */
export type FlowStatus = "busy" | "choose" | "ended" | "idle";

export type TInputConfig = {
  type: TInputType;
  placeholder?: string;
} | null;

interface ChatbotContextType {
  input: string | null;
  setInput: (input: string) => void;
  view: View;
  setView: (view: View) => void;
  activeSessionId: string | null;
  setActiveSessionId: (sessionId: string) => void;
  conversationId: string | null;
  setConversationId: (conversationId: string) => void;
  chatbotData: TChatBotData | null;
  setChatbotData: React.Dispatch<React.SetStateAction<TChatBotData | null>>;
  inputConfig: TInputConfig;
  setInputConfig: React.Dispatch<React.SetStateAction<TInputConfig>>;

  /** The look, from the dashboard settings. */
  theme: WidgetTheme;
  accountId: string;
  chatbotId: string;
  setIds: (ids: { accountId: string; chatbotId: string }) => void;
  host: HostInfo | null;
  setHost: (host: HostInfo) => void;
  /** True when the open chat fills the screen (phones). */
  fullscreen: boolean;
  starting: boolean;
  flowStatus: FlowStatus;
  setFlowStatus: (s: FlowStatus) => void;
  /** Start a new conversation and show it. */
  startConversation: () => Promise<void>;
  /** Show a saved conversation. */
  openConversation: (sessionId: string) => Promise<void>;
}

const ChatbotContext = createContext<ChatbotContextType | undefined>(undefined);

export const ChatbotProvider = ({ children }: Readonly<{ children: React.ReactNode }>) => {
  const [chatbotData, setChatbotData] = useState<TChatBotData | null>(null);
  const [input, setInput] = useState<string | null>(null);
  const [view, setView] = useState<View>("home");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [ids, setIds] = useState({ accountId: "", chatbotId: "" });
  const [host, setHost] = useState<HostInfo | null>(null);
  const [starting, setStarting] = useState(false);
  const [flowStatus, setFlowStatus] = useState<FlowStatus>("idle");
  const [inputConfig, setInputConfig] = useState<TInputConfig>({
    type: "text",
    placeholder: "Type a message…",
  });

  const theme = useMemo(() => resolveTheme(chatbotData), [chatbotData]);

  const startConversation = useCallback(async () => {
    if (starting || !ids.accountId || !ids.chatbotId) return;
    setStarting(true);
    track("start");
    try {
      const response = await initConversation({
        accountId: ids.accountId,
        visitorId: getVisitorId(),
        platform: "chatbot",
        identifiers: { chatbotId: ids.chatbotId },
      });
      const newConversationId: string | null = response?.success ? response.result?.doc?.id ?? null : null;
      const sessionId = crypto.randomUUID();
      await createSession({
        sessionId,
        chatbotId: ids.chatbotId,
        conversationId: newConversationId,
        messages: [],
        currentNodeId: null,
        leadId: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      setConversationId(newConversationId ?? "");
      setInputConfig({ type: "text", placeholder: "Type a message…" });
      setActiveSessionId(sessionId);
      setView("messages area");
    } finally {
      setStarting(false);
    }
  }, [ids, starting]);

  const openConversation = useCallback(async (sessionId: string) => {
    const session = await getSession(sessionId);
    setConversationId(session?.conversationId ?? "");
    setActiveSessionId(sessionId);
    setView("messages area");
  }, []);

  return (
    <ChatbotContext.Provider
      value={{
        input,
        setInput,
        view,
        setView,
        activeSessionId,
        setActiveSessionId,
        conversationId,
        setConversationId,
        chatbotData,
        setChatbotData,
        inputConfig,
        setInputConfig,
        theme,
        accountId: ids.accountId,
        chatbotId: ids.chatbotId,
        setIds,
        host,
        setHost,
        fullscreen: Boolean(host?.mobile),
        starting,
        flowStatus,
        setFlowStatus,
        startConversation,
        openConversation,
      }}
    >
      {children}
    </ChatbotContext.Provider>
  );
};

export const useChatbotContext = () => {
  const context = useContext(ChatbotContext);
  if (!context) throw new Error("useChatbotContext must be used within a ChatbotProvider");
  return context;
};
