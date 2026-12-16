"use client";

import { Check, ChevronDown, List } from "lucide-react";
import { useId, useState } from "react";

import type { TMessage } from "@/types/message.type";
import { Bubble, RichText, type ReplyOption } from "./parts";

type ListInteractive = Extract<Extract<TMessage, { type: "interactive" }>["interactive"], { type: "list" }>;

/** A bot message with a menu of options (WhatsApp-style list), opening in place. */
export default function ListMessage({
  interactive,
  locked,
  chosen,
  onPick,
}: {
  interactive: ListInteractive;
  locked?: boolean;
  chosen?: string;
  onPick: (o: ReplyOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const sections = interactive.action?.sections || [];

  return (
    <Bubble isBot flush className="w-64 max-w-full">
      <div className="space-y-1.5 px-3.5 pb-2.5 pt-2.5">
        {interactive.header?.type === "text" && interactive.header.text && (
          <p className="font-semibold">{interactive.header.text}</p>
        )}
        {interactive.body?.text && <RichText text={interactive.body.text} />}
        {interactive.footer?.text && <p className="text-xs text-slate-400">{interactive.footer.text}</p>}
      </div>

      <button
        type="button"
        disabled={locked}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full cursor-pointer items-center justify-center gap-2 border-t border-slate-100 py-2.5 text-[13px] font-semibold transition enabled:hover:bg-slate-50 disabled:cursor-default disabled:opacity-50"
        style={{ color: "var(--kc-main)" }}
      >
        <List className="size-4" aria-hidden />
        {interactive.action?.button || "Options"}
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && !locked && (
        <div id={panelId} className="kc-view-in max-h-64 overflow-y-auto border-t border-slate-100 py-1">
          {sections.map((section, si) => (
            <div key={`${section.title}-${si}`}>
              {section.title && (
                <p className="px-3.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {section.title}
                </p>
              )}
              {section.rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onPick({ id: row.id, title: row.title });
                  }}
                  className="flex w-full cursor-pointer items-start gap-2 px-3.5 py-2 text-left transition hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-slate-800">{row.title}</span>
                    {row.description && <span className="mt-0.5 block text-xs text-slate-500">{row.description}</span>}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {locked && chosen && (
        <p className="flex items-center gap-1.5 border-t border-slate-100 px-3.5 py-2 text-xs text-slate-500">
          <Check className="size-3.5" style={{ color: "var(--kc-main)" }} aria-hidden />
          {chosen}
        </p>
      )}
    </Bubble>
  );
}
