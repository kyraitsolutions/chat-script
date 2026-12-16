"use client";

import { MessageCircleMore, X } from "lucide-react";

import { useChatbotContext } from "@/context/ChatbotContext";

type ChatbotButtonProps = {
  open: boolean;
  onClick: () => void;
  align: "left" | "right";
};

/** The round button that opens and closes the chat, with the optional label beside it. */
const ChatbotButton = ({ open, onClick, align }: ChatbotButtonProps) => {
  const { theme } = useChatbotContext();
  const size = theme.launcherSize;
  const icon = Math.round(size * 0.44);

  return (
    <div className={`flex items-center gap-3 ${align === "left" ? "flex-row-reverse" : ""}`}>
      {theme.launcherLabel && (
        <button
          type="button"
          onClick={onClick}
          tabIndex={open ? -1 : 0}
          aria-hidden={open}
          // Keeps its room while the chat is open so the frame doesn't jump when it closes.
          style={{ visibility: open ? "hidden" : "visible", color: "#1F2937" }}
          className="kc-label-in kyra-chat-launcher-label max-w-[220px] cursor-pointer truncate rounded-full bg-white px-4 py-2 text-[13px] font-medium shadow-[0_6px_24px_rgba(15,23,42,0.14),0_0_0_1px_rgba(15,23,42,0.06)] transition-transform hover:-translate-y-0.5"
        >
          {theme.launcherLabel}
        </button>
      )}

      <button
        type="button"
        onClick={onClick}
        aria-label={open ? "Close chat" : "Open chat"}
        aria-expanded={open}
        className="kc-launcher kc-launcher-in kyra-chat-launcher relative shrink-0 cursor-pointer rounded-full shadow-[0_8px_24px_rgba(15,23,42,0.22)] outline-none focus-visible:ring-4 focus-visible:ring-black/20"
        style={{ width: size, height: size, backgroundColor: "var(--kc-main)", color: "var(--kc-on-main)" }}
      >
        <span className="kc-launcher-icon" data-on={!open}>
          {theme.avatarUrl && theme.showAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={theme.avatarUrl} alt="" className="size-full rounded-full object-cover" />
          ) : (
            <MessageCircleMore style={{ width: icon, height: icon }} strokeWidth={2} aria-hidden />
          )}
        </span>
        <span className="kc-launcher-icon" data-on={open}>
          <X style={{ width: icon * 0.9, height: icon * 0.9 }} strokeWidth={2.4} aria-hidden />
        </span>
      </button>
    </div>
  );
};

export default ChatbotButton;
