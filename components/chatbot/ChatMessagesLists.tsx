"use client";

import { Loader2, MessageSquareText, MessagesSquare, Plus, Trash2 } from "lucide-react";

import { useChatbotContext } from "@/context/ChatbotContext";
import { useChatSessions } from "@/hooks/useChatSessions";
import { formatRelativeTime } from "@/utils/dateTime";

/** All of this visitor's conversations, with a button to start a new one. */
const ChatMessagesLists = () => {
  const { chatbotId, startConversation, openConversation, starting } = useChatbotContext();
  const { sessions, loaded, remove } = useChatSessions(chatbotId);

  return (
    <div className="kc-view-in absolute inset-0 flex flex-col bg-white">
      <div className="kc-scroll min-h-0 flex-1 overflow-y-auto">
        {sessions.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {sessions.map((s) => (
              <li key={s.sessionId} className="group relative">
                <button
                  type="button"
                  onClick={() => openConversation(s.sessionId)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 pr-12 text-left transition hover:bg-slate-50"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500">
                    <MessageSquareText className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-slate-800">
                      {s.fromVisitor && <span className="text-slate-400">You: </span>}
                      {s.preview || "Conversation"}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-400">{formatRelativeTime(s.updatedAt)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(s.sessionId)}
                  aria-label="Delete conversation"
                  className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-slate-400 opacity-100 transition hover:bg-red-50 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          loaded && (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-slate-100 text-slate-400">
                <MessagesSquare className="size-6" aria-hidden />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-800">No conversations yet</p>
              <p className="mt-1 text-[13px] text-slate-500">Your chats with us will show up here.</p>
            </div>
          )
        )}
      </div>

      <div className="shrink-0 border-t border-slate-100 p-3">
        <button
          type="button"
          disabled={starting}
          onClick={startConversation}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold shadow-[0_4px_14px_rgba(15,23,42,0.15)] transition hover:opacity-95 active:scale-[0.98] disabled:cursor-wait"
          style={{ backgroundColor: "var(--kc-main)", color: "var(--kc-on-main)" }}
        >
          {starting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          New conversation
        </button>
      </div>
    </div>
  );
};

export default ChatMessagesLists;
