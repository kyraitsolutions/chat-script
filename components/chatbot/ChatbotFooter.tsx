"use client";

import { CalendarDays, Hand, Loader2, Mail, Phone, Plus, SendHorizontal } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

import { useChatbotContext } from "@/context/ChatbotContext";
import DatePicker from "../ui/DatePicker/DatePicker";

type ChatbotFooterProps = {
  onSend: (message: string) => void;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;

function validate(type: string | undefined, value: string): string | null {
  if (type === "email" && !EMAIL_RE.test(value)) return "Please enter a valid email address.";
  if (type === "phone" && (!PHONE_RE.test(value) || value.replace(/\D/g, "").length < 7))
    return "Please enter a valid phone number.";
  return null;
}

const ChatbotFooter: React.FC<ChatbotFooterProps> = ({ onSend }) => {
  const { input, setInput, inputConfig, flowStatus, startConversation, starting, fullscreen } = useChatbotContext();
  // The error belongs to the question it was shown for; a new question starts clean.
  const [errorFor, setErrorFor] = useState<{ type?: string; text: string } | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const type = inputConfig?.type;
  const value = input || "";
  const error = errorFor && errorFor.type === type ? errorFor.text : null;
  const setError = (text: string | null) => setErrorFor(text ? { type, text } : null);

  // Grow the text box with its content (up to ~5 lines).
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value, type]);

  // Put the cursor in the box when a new question arrives (not on phones: it would pop the keyboard).
  useEffect(() => {
    if (fullscreen) return;
    (areaRef.current || fieldRef.current)?.focus({ preventScroll: true });
  }, [type, fullscreen]);

  const send = () => {
    const text = value.trim();
    if (!text || !inputConfig) return;
    const problem = validate(type, text);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    onSend(text);
    setInput("");
    setPickerKey((k) => k + 1);
  };

  // No question to answer: say what the conversation is waiting for.
  if (!inputConfig) {
    return (
      <div className="kyra-chat-input flex min-h-[60px] shrink-0 items-center justify-center gap-2 border-t border-slate-200/80 bg-white px-4 py-3 text-[13px] text-slate-500">
        {flowStatus === "choose" ? (
          <>
            <Hand className="size-4 text-slate-400" aria-hidden />
            Choose an option above to continue
          </>
        ) : flowStatus === "ended" ? (
          <>
            <span>This conversation has ended.</span>
            <button
              type="button"
              onClick={startConversation}
              disabled={starting}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
              style={{ color: "var(--kc-main)" }}
            >
              {starting ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
              Start a new one
            </button>
          </>
        ) : (
          <Loader2 className="size-4 animate-spin text-slate-300" aria-label="Loading" />
        )}
      </div>
    );
  }

  const fieldClass =
    "w-full min-w-0 bg-transparent text-base leading-6 text-slate-900 outline-none placeholder:text-slate-400 sm:text-[15px]";
  const Icon = type === "email" ? Mail : type === "phone" ? Phone : type === "date" || type === "date-range" ? CalendarDays : null;

  return (
    <div className="kyra-chat-input shrink-0 border-t border-slate-200/80 bg-white px-3 pt-2.5" style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        noValidate
      >
        <div
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-[22px] bg-slate-100 px-4 py-2 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-[color-mix(in_srgb,var(--kc-main)_45%,transparent)]"
          style={error ? { boxShadow: "0 0 0 1px #EF4444" } : undefined}
        >
          {Icon && <Icon className="size-4 shrink-0 text-slate-400" aria-hidden />}

          {type === "date" || type === "date-range" ? (
            <div className="min-w-0 flex-1 [&_button]:w-full">
              {type === "date" ? (
                <DatePicker
                  key={pickerKey}
                  onChange={(date) => date && setInput(date.toLocaleDateString("en-GB"))}
                  disablePast
                  placeholder="Pick a date"
                />
              ) : (
                <DatePicker
                  key={pickerKey}
                  mode="range"
                  onChange={(range) => {
                    if (!range.from) return;
                    const from = range.from.toLocaleDateString("en-GB");
                    setInput(range.to ? `${from} - ${range.to.toLocaleDateString("en-GB")}` : from);
                  }}
                  disablePast
                  placeholder="Pick dates"
                />
              )}
            </div>
          ) : type === "email" || type === "phone" ? (
            <input
              ref={fieldRef}
              type={type === "email" ? "email" : "tel"}
              inputMode={type === "email" ? "email" : "tel"}
              autoComplete={type === "email" ? "email" : "tel"}
              value={value}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder={type === "email" ? "name@example.com" : "Your phone number"}
              aria-label={type === "email" ? "Your email" : "Your phone number"}
              aria-invalid={Boolean(error)}
              className={fieldClass}
            />
          ) : (
            <textarea
              ref={areaRef}
              rows={1}
              value={value}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={inputConfig.placeholder || "Type a message…"}
              aria-label="Message"
              className={`${fieldClass} hide-scrollbar resize-none`}
            />
          )}
        </div>

        <button
          type="submit"
          disabled={!value.trim() || flowStatus === "busy"}
          aria-label="Send"
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full shadow-[0_4px_12px_rgba(15,23,42,0.18)] transition enabled:hover:scale-105 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          style={{ backgroundColor: "var(--kc-main)", color: "var(--kc-on-main)" }}
        >
          <SendHorizontal className="size-[18px]" aria-hidden />
        </button>
      </form>
      <p role="alert" className="min-h-0 px-3 pt-1 text-xs text-red-500 empty:hidden">
        {error}
      </p>
    </div>
  );
};

export default ChatbotFooter;
