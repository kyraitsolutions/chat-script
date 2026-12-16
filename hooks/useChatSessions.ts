"use client";

import { useCallback, useEffect, useState } from "react";

import type { TMessage } from "@/types/message.type";
import { deleteSession, getAllSessionsByChatbot } from "@/utils/chatbot/chatbotIndexDb";

export type SessionItem = {
  sessionId: string;
  preview: string;
  fromVisitor: boolean;
  updatedAt: number;
};

function previewOf(m?: TMessage): string {
  if (!m) return "";
  switch (m.type) {
    case "text":
      return m.body?.text || "";
    case "interactive":
      return m.interactive?.body?.text || "";
    case "question":
      return m.question?.text || "";
    case "image":
      return "Photo";
    case "video":
      return "Video";
    case "document":
      return "Document";
    default:
      return "";
  }
}

/** The visitor's saved conversations with this chatbot (kept in this browser), newest first. */
export function useChatSessions(chatbotId: string) {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!chatbotId) return;
    try {
      const all = await getAllSessionsByChatbot(chatbotId);
      setSessions(
        all
          .filter((s) => s.messages && s.messages.length > 0)
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map((s) => {
            const last = s.messages?.at(-1);
            return {
              sessionId: s.sessionId,
              preview: previewOf(last),
              fromVisitor: last?.from === "user",
              updatedAt: s.updatedAt,
            };
          }),
      );
    } catch {
      setSessions([]);
    } finally {
      setLoaded(true);
    }
  }, [chatbotId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(async (sessionId: string) => {
    await deleteSession(sessionId).catch(() => undefined);
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
  }, []);

  return { sessions, loaded, remove };
}
