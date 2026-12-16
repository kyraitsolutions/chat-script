"use client";

import { ChevronLeft, X } from "lucide-react";

import { useChatbotContext } from "@/context/ChatbotContext";
import BotAvatar from "./BotAvatar";

type ChatbotHeaderProps = {
  onClose: () => void;
};

const ChatbotHeader = ({ onClose }: ChatbotHeaderProps) => {
  const { view, setView, chatbotData, theme } = useChatbotContext();
  const name = chatbotData?.name?.trim() || "Chat";
  const replies = theme.replyDelayMs ? "Replies in a moment" : "Replies instantly";

  return (
    <header
      className="kyra-chat-header relative flex shrink-0 items-center gap-2.5 px-3 py-3"
      style={{
        backgroundColor: "var(--kc-main)",
        color: "var(--kc-on-main)",
        paddingTop: "max(12px, env(safe-area-inset-top))",
      }}
    >
      {view !== "home" && (
        <button
          type="button"
          onClick={() => setView(view === "messages area" ? "chats" : "home")}
          aria-label="Back"
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full transition hover:bg-black/10 active:scale-95"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      )}

      {theme.showAvatar && <BotAvatar size={36} onHeader />}

      <div className="min-w-0 flex-1 pl-0.5">
        <h2 className="truncate text-[15px] font-semibold leading-tight">{name}</h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs opacity-85">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
          </span>
          Online · {replies}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close chat"
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full transition hover:bg-black/10 active:scale-95"
      >
        <X className="size-5" aria-hidden />
      </button>
    </header>
  );
};

export default ChatbotHeader;
