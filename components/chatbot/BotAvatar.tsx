"use client";

import { Bot } from "lucide-react";
import { useState } from "react";

import { useChatbotContext } from "@/context/ChatbotContext";

/** The bot's picture (dashboard → Show a picture), or a bot icon in the main colour. */
const BotAvatar = ({ size = 28, onHeader = false }: { size?: number; onHeader?: boolean }) => {
  const { theme } = useChatbotContext();
  const [broken, setBroken] = useState<string | null>(null);
  const url = theme.avatarUrl && broken !== theme.avatarUrl ? theme.avatarUrl : "";

  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: onHeader
          ? theme.onMain === "#FFFFFF"
            ? "rgba(255,255,255,0.2)"
            : "rgba(0,0,0,0.08)"
          : "var(--kc-main)",
        color: "var(--kc-on-main)",
      }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" onError={() => setBroken(url)} />
      ) : (
        <Bot style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2} />
      )}
    </span>
  );
};

export default BotAvatar;
