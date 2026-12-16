"use client";

import { ChevronRight, Loader2, MessageSquareText, SendHorizontal } from "lucide-react";

import { useChatbotContext } from "@/context/ChatbotContext";
import { useChatSessions } from "@/hooks/useChatSessions";
import { formatRelativeTime } from "@/utils/dateTime";
import BotAvatar from "./BotAvatar";

const ChatHome = () => {
  const { theme, chatbotId, startConversation, openConversation, starting, setView } = useChatbotContext();
  const { sessions } = useChatSessions(chatbotId);
  const recent = sessions.slice(0, 3);

  return (
    <div className="kc-view-in kc-scroll absolute inset-0 overflow-y-auto">
      {/* Greeting, flowing out of the header colour */}
      <div
        className="px-5 pb-10 pt-4"
        style={{
          background: "linear-gradient(180deg, var(--kc-main) 0%, color-mix(in srgb, var(--kc-main) 78%, #F8FAFC) 100%)",
          color: "var(--kc-on-main)",
        }}
      >
        <p className="text-[22px] font-semibold leading-tight">{theme.greeting}</p>
        <p className="mt-1.5 text-[15px] opacity-90">{theme.greetingSub}</p>
      </div>

      <div className="-mt-6 space-y-3 px-4 pb-4">
        {/* Start a conversation */}
        <button
          type="button"
          onClick={startConversation}
          disabled={starting}
          className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-[0_4px_16px_rgba(15,23,42,0.08),0_0_0_1px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.05)] disabled:cursor-wait"
        >
          <BotAvatar size={40} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-slate-900">Send us a message</span>
            <span className="mt-0.5 block text-[13px] text-slate-500">
              {theme.replyDelayMs ? "We reply in a moment" : "We reply instantly"}
            </span>
          </span>
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full transition group-hover:translate-x-0.5"
            style={{ backgroundColor: "var(--kc-main)", color: "var(--kc-on-main)" }}
          >
            {starting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <SendHorizontal className="size-4" aria-hidden />
            )}
          </span>
        </button>

        {/* Recent conversations */}
        {recent.length > 0 && (
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_4px_16px_rgba(15,23,42,0.06),0_0_0_1px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <p className="text-[13px] font-semibold text-slate-900">Recent conversations</p>
              {sessions.length > 3 && (
                <button
                  type="button"
                  onClick={() => setView("chats")}
                  className="cursor-pointer text-[13px] font-medium hover:underline"
                  style={{ color: "var(--kc-main)" }}
                >
                  See all
                </button>
              )}
            </div>
            <ul>
              {recent.map((s) => (
                <li key={s.sessionId}>
                  <button
                    type="button"
                    onClick={() => openConversation(s.sessionId)}
                    className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500">
                      <MessageSquareText className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-slate-800">
                        {s.fromVisitor && <span className="text-slate-400">You: </span>}
                        {s.preview || "Conversation"}
                      </span>
                      <span className="block text-[11px] text-slate-400">{formatRelativeTime(s.updatedAt)}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-slate-300" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatHome;
