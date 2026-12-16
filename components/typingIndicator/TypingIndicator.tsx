"use client";

import { useChatbotContext } from "@/context/ChatbotContext";
import BotAvatar from "../chatbot/BotAvatar";

/** "Typing…" dots shown while the bot prepares its reply. */
const TypingIndicator = () => {
  const { theme } = useChatbotContext();
  return (
    <div className="kc-msg-in flex items-end gap-2" role="status" aria-label="Typing">
      {theme.showAvatar && <BotAvatar size={26} />}
      <div
        className="flex items-center gap-1 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_0_0_1px_rgba(15,23,42,0.05)]"
        style={{ borderRadius: "var(--kc-radius)", borderBottomLeftRadius: 6 }}
      >
        {[0, 160, 320].map((d) => (
          <span key={d} className="kc-dot size-1.5 rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
};

export default TypingIndicator;
