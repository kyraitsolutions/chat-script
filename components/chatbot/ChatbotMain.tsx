"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import WebSocketClient from "@/config/websocketClient";
import { WEBSOCKET_EVENTS, WEBSOCKET_URL } from "@/constant/constant";
import { useChatbotContext } from "@/context/ChatbotContext";
import { track } from "@/lib/analytics";
import { getVisitorId } from "@/lib/visitor";
import { TChatBotData, TChatbotEdge, TChatbotNode } from "@/types/chat-bot.type";
import { TMessage } from "@/types/message.type";
import { getSession, updateSession } from "@/utils/chatbot/chatbotIndexDb";
import { executeNode } from "@/utils/chatbot/flow/executeNode";
import { resolveNextNode } from "@/utils/chatbot/flow/resolveNextNode";
import { generateMessageId } from "@/utils/generateMessageId";
import { detectFieldFromQuestion } from "@/utils/leadFieldMapper";
import { persistMessages } from "@/utils/persistMessage";
import TypingIndicator from "../typingIndicator/TypingIndicator";
import ChatbotMessage from "./ChatbotMessage";

type ChatbotMainProps = {
  submitRef: React.RefObject<((msg: string) => void) | null>;
  config: TChatBotData["config"] | null;
  nodes: TChatbotNode[];
  edges: TChatbotEdge[];
  accountId: string;
  chatbotId: string;
};

export type Lead = {
  name: string;
  email: string;
  phone: string;
  customFields: Record<string, string>;
};

const EMPTY_LEAD: Lead = { name: "", email: "", phone: "", customFields: {} };

const ChatbotMain: React.FC<ChatbotMainProps> = ({ submitRef, nodes, edges, accountId, config, chatbotId }) => {
  const { activeSessionId, conversationId, setInputConfig, inputConfig, theme, setFlowStatus } = useChatbotContext();
  const wsRef = useRef<WebSocketClient | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<TMessage[]>([]);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [ready, setReady] = useState(false);
  /** "After the visitor writes first": the flow waits for the first message. */
  const [awaitingFirst, setAwaitingFirst] = useState(false);
  const leadRef = useRef<Lead>(EMPTY_LEAD);
  const leadIdRef = useRef<string | null>(null);
  /** The end-of-chat message is sent once per conversation. */
  const thankedRef = useRef(false);
  /** Analytics: "lead" and "end" once per conversation. */
  const leadTrackedRef = useRef(false);
  const endTrackedRef = useRef(false);

  const flowOptions = useMemo(
    () => ({ showTyping: theme.showTyping, replyDelayMs: theme.replyDelayMs }),
    [theme.showTyping, theme.replyDelayMs],
  );

  /* ---------- Saving messages to the Kyra inbox ---------- */
  const persist = useCallback(
    async (list: TMessage[]) => {
      const visitorId = getVisitorId();
      for (const m of list) {
        await persistMessages({
          ...m,
          chatbotId,
          accountId: String(accountId),
          visitorId,
          ...(conversationId ? { conversationId: String(conversationId) } : {}),
        });
      }
    },
    [accountId, chatbotId, conversationId],
  );

  const run = useCallback(
    (nodeId: string, sourceHandle?: string) =>
      executeNode({
        nodeId,
        nodes,
        edges,
        sourceHandle,
        setMessages,
        setTypingIndicator: setTyping,
        setCurrentNodeId,
        setInputConfig,
        onMessages: persist,
        ...flowOptions,
      }),
    [nodes, edges, setInputConfig, persist, flowOptions],
  );

  const addVisitorMessage = useCallback(
    (text: string, context?: { messageId?: string; message?: string }) => {
      const message: TMessage = {
        messageId: generateMessageId({ direction: "inbound", platform: "chatbot", type: "text" }),
        from: "user",
        type: "text",
        body: { text },
        status: "delivered",
        direction: "inbound",
        platform: "chatbot",
        sentAt: Date.now(),
        ...(context && { context }),
      };
      setMessages((prev) => [...prev, message]);
      void persist([message]);
    },
    [persist],
  );

  /* ---------- Lead capture: answers to question steps go into the visitor's lead ---------- */
  const sendLead = useCallback(() => {
    const lead = leadRef.current;
    const identifies = Boolean(lead.name || lead.email || lead.phone);
    if (!identifies) return; // wait until we know who they are
    if (!leadTrackedRef.current) {
      leadTrackedRef.current = true;
      // Which details were given, never the details themselves.
      track("lead", { fields: (["name", "email", "phone"] as const).filter((k) => lead[k]).join(",") });
    }
    const id = leadIdRef.current;
    wsRef.current?.send({
      event: id ? WEBSOCKET_EVENTS["Chatbot Lead Updated"] : WEBSOCKET_EVENTS["Chatbot Lead Created"],
      data: { ...(id && { id }), accountId, source: { name: "chatbot" }, ...lead },
    });
  }, [accountId]);

  const recordAnswer = useCallback(
    (answer: string) => {
      const node = nodes.find((n) => n.id === currentNodeId);
      if (node?.data.type !== "question") return;
      const { inputType, text } = node.data.payload.question;
      const lead = { ...leadRef.current, customFields: { ...leadRef.current.customFields } };
      const field =
        inputType === "email" ? "email" : inputType === "phone" ? "phone" : detectFieldFromQuestion(text);
      if (field === "name" || field === "email" || field === "phone") lead[field] = answer;
      else lead.customFields[text || node.data.label || "Answer"] = answer;
      leadRef.current = lead;
      if (activeSessionId) void updateSession(activeSessionId, { lead });
      sendLead();
    },
    [nodes, currentNodeId, activeSessionId, sendLead],
  );

  /* ---------- Visitor actions ---------- */
  const handleSend = useCallback(
    (msg: string) => {
      const text = msg.trim();
      if (!text) return;
      addVisitorMessage(text);
      track("message", { input: inputConfig?.type || "text" });

      if (awaitingFirst) {
        setAwaitingFirst(false);
        if (nodes[0]) void run(nodes[0].id);
        else setInputConfig(null);
        return;
      }
      if (!currentNodeId) return;
      recordAnswer(text);
      const next = resolveNextNode({ edges, currentNodeId });
      if (next?.target) void run(next.target);
      else setInputConfig(null);
    },
    [addVisitorMessage, awaitingFirst, nodes, run, setInputConfig, currentNodeId, recordAnswer, edges, inputConfig],
  );

  const handleButtonReply = useCallback(
    ({ id, title, messageId }: { id: string; title: string; messageId: string }) => {
      if (!id) return;
      track("option", { option: title.slice(0, 100) });
      const source = messages.find((m) => m.messageId === messageId);
      addVisitorMessage(title, {
        messageId,
        message: source?.type === "interactive" ? source.interactive?.body?.text : "",
      });
      const next = resolveNextNode({ edges, sourceHandle: id });
      if (next?.target) void run(next.target, id);
      else setInputConfig(null);
    },
    [messages, addVisitorMessage, edges, run, setInputConfig],
  );

  useEffect(() => {
    submitRef.current = handleSend;
  }, [handleSend, submitRef]);

  /* ---------- Load or start the session ---------- */
  useEffect(() => {
    if (!activeSessionId) return;
    let cancelled = false;
    (async () => {
      setReady(false);
      setMessages([]);
      const session = await getSession(activeSessionId);
      if (cancelled) return;
      leadRef.current = (session?.lead as Lead) || EMPTY_LEAD;
      leadIdRef.current = session?.leadId || null;
      thankedRef.current = Boolean(session?.messages?.length); // resumed chats aren't thanked again
      endTrackedRef.current = thankedRef.current;
      leadTrackedRef.current = Boolean(session?.lead && ((session.lead as Lead).email || (session.lead as Lead).phone || (session.lead as Lead).name));

      if (session?.messages?.length) {
        setMessages(session.messages);
        setCurrentNodeId(session.currentNodeId || null);
        const node = nodes.find((n) => n.id === session.currentNodeId);
        const last = session.messages.at(-1);
        // Resume where the visitor left off.
        setInputConfig(
          node?.data.type === "question" && last?.from !== "user"
            ? { type: node.data.payload.question.inputType }
            : null,
        );
        setReady(true);
        return;
      }

      setReady(true);
      if (theme.welcome) {
        const welcome: TMessage = {
          messageId: generateMessageId({ direction: "outbound", platform: "chatbot", type: "text" }),
          from: "bot",
          type: "text",
          body: { text: theme.welcome },
          status: "delivered",
          direction: "outbound",
          platform: "chatbot",
          sentAt: Date.now(),
        };
        setMessages([welcome]);
        void persist([welcome]);
      }

      if (config?.initiateChatbot === "action" || !nodes[0]) {
        setAwaitingFirst(Boolean(nodes[0]));
        setInputConfig({ type: "text" });
        return;
      }
      void run(nodes[0].id);
    })();
    return () => {
      cancelled = true;
    };
    // Only when the conversation changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId]);

  /* ---------- Save the conversation in this browser ---------- */
  useEffect(() => {
    if (!activeSessionId || !ready || messages.length === 0) return;
    const t = setTimeout(() => {
      void updateSession(activeSessionId, { currentNodeId, messages, conversationId });
    }, 300);
    return () => clearTimeout(t);
  }, [messages, currentNodeId, activeSessionId, ready, conversationId]);

  /* ---------- Live connection (lead ids) ---------- */
  useEffect(() => {
    if (!accountId) return;
    const ws = new WebSocketClient(
      `${WEBSOCKET_URL}?accountId=${encodeURIComponent(accountId)}&visitorId=${encodeURIComponent(getVisitorId())}`,
    );
    wsRef.current = ws;
    ws.connect((res) => {
      if (res?.event !== WEBSOCKET_EVENTS["Chatbot Lead Created"]) return;
      const created = res.data?.lead;
      const mine = leadRef.current;
      // The server tells every visitor of this account about new leads: keep only ours.
      const isMine =
        created &&
        ((mine.email && created.email === mine.email) || (mine.phone && created.phone === mine.phone));
      if (!isMine || leadIdRef.current) return;
      leadIdRef.current = String(created._id || created.id);
      if (activeSessionId) void updateSession(activeSessionId, { leadId: leadIdRef.current });
    });
    return () => ws.close();
  }, [accountId, activeSessionId]);

  /* ---------- Keep the newest message in view ---------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: messages.length > 1 ? "smooth" : "auto" });
  }, [messages, typing]);

  // A reply button can be used until the visitor has answered after it.
  const lastVisitorIndex = messages.map((m) => m.from).lastIndexOf("user");

  // Tell the footer what we're waiting for when there's no question to type into.
  const last = messages.at(-1);
  const waitingChoice =
    last?.from === "bot" &&
    last.type === "interactive" &&
    (last.interactive.type !== "button" || "buttons" in (last.interactive.action || {}));
  const ended = ready && !typing && !waitingChoice && !inputConfig;
  useEffect(() => {
    if (!ready || typing) setFlowStatus("busy");
    else if (waitingChoice) setFlowStatus("choose");
    else if (!inputConfig) setFlowStatus("ended");
    else setFlowStatus("idle");
  }, [ready, typing, waitingChoice, inputConfig, setFlowStatus]);

  // Dashboard → Messages → "At the end of the chat": once the flow is done and the visitor took part.
  useEffect(() => {
    if (!ended || !messages.some((m) => m.from === "user")) return;
    if (!endTrackedRef.current) {
      endTrackedRef.current = true;
      track("end", { messages: messages.length });
    }
    if (thankedRef.current || !theme.thanks) return;
    thankedRef.current = true;
    const thanks: TMessage = {
      messageId: generateMessageId({ direction: "outbound", platform: "chatbot", type: "text" }),
      from: "bot",
      type: "text",
      body: { text: theme.thanks },
      status: "delivered",
      direction: "outbound",
      platform: "chatbot",
      sentAt: Date.now(),
    };
    setMessages((prev) => [...prev, thanks]);
    void persist([thanks]);
  }, [ended, messages, theme.thanks, persist]);
  const chosen = useMemo(() => {
    const map = new Map<string, string>();
    messages.forEach((m) => {
      if (m.from === "user" && m.context?.messageId && m.type === "text") map.set(m.context.messageId, m.body.text);
    });
    return map;
  }, [messages]);

  return (
    <div ref={scrollRef} className="kc-scroll kyra-chat-messages absolute inset-0 overflow-y-auto overflow-x-hidden">
      <div className="flex min-h-full flex-col justify-end gap-3 px-3.5 py-4">
        {messages.map((msg, idx) => {
          const prev = messages[idx - 1];
          const next = messages[idx + 1];
          return (
            <ChatbotMessage
              key={msg.messageId || idx}
              message={msg}
              groupStart={!prev || prev.from !== msg.from}
              groupEnd={!next || next.from !== msg.from}
              locked={idx < lastVisitorIndex}
              chosen={chosen.get(msg.messageId)}
              onButtonClick={handleButtonReply}
            />
          );
        })}
        {typing && <TypingIndicator />}
      </div>
    </div>
  );
};

export default ChatbotMain;
