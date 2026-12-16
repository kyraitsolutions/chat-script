"use client";

import { House, MessagesSquare, type LucideIcon } from "lucide-react";

import { useChatbotContext, type View } from "@/context/ChatbotContext";

const tabs: { label: string; value: View; icon: LucideIcon }[] = [
  { label: "Home", value: "home", icon: House },
  { label: "Messages", value: "chats", icon: MessagesSquare },
];

const ChatbotTabs = () => {
  const { view, setView } = useChatbotContext();

  return (
    <nav
      aria-label="Chat sections"
      className="kyra-chat-tabs flex shrink-0 border-t border-slate-200/80 bg-white px-2 pt-1.5"
      style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
    >
      {tabs.map(({ label, value, icon: Icon }) => {
        const active = view === value;
        return (
          <button
            key={label}
            type="button"
            onClick={() => setView(value)}
            aria-current={active ? "page" : undefined}
            className="flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-xl py-1.5 text-[12px] font-medium transition hover:bg-slate-50"
            style={{ color: active ? "var(--kc-main)" : "#94A3B8" }}
          >
            <Icon className="size-5" strokeWidth={active ? 2.4 : 2} aria-hidden />
            {label}
          </button>
        );
      })}
    </nav>
  );
};

export default ChatbotTabs;
