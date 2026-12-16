"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { TMessage } from "@/types/message.type";
import { Bubble, ChatImage, ChatVideo, LinkChip, ReplyChips, RichText, type ReplyOption } from "./parts";

type CarouselInteractive = Extract<Extract<TMessage, { type: "interactive" }>["interactive"], { type: "carousel" }>;

const CARD = 220;
const GAP = 10;

/** Swipeable cards (scroll-snap, so it works with touch, trackpad and the arrow buttons). */
export default function CarouselMessage({
  interactive,
  locked,
  chosen,
  onPick,
}: {
  interactive: CarouselInteractive;
  locked?: boolean;
  chosen?: string;
  onPick: (o: ReplyOption) => void;
}) {
  const cards = interactive.action?.cards || [];
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / (CARD + GAP)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const go = (to: number) => {
    const i = Math.max(0, Math.min(cards.length - 1, to));
    trackRef.current?.scrollTo({ left: i * (CARD + GAP), behavior: "smooth" });
  };

  return (
    <div className="w-full min-w-0 space-y-2">
      {interactive.body?.text && (
        <Bubble isBot>
          <RichText text={interactive.body.text} />
        </Bubble>
      )}

      <div className="relative">
        <div
          ref={trackRef}
          className="hide-scrollbar flex snap-x snap-mandatory overflow-x-auto pb-1"
          style={{ gap: GAP, scrollPaddingLeft: 0 }}
        >
          {cards.map((card, i) => {
            const action = card.action;
            const replies: ReplyOption[] =
              action && "buttons" in action
                ? action.buttons.flatMap((b) =>
                    b.type === "quick_reply" ? [b.quick_reply] : b.type === "reply" ? [b.reply] : [],
                  )
                : [];
            const link = action && "parameters" in action ? action.parameters : null;
            return (
              <div
                key={card.card_index ?? i}
                className="flex shrink-0 snap-start flex-col overflow-hidden bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06),0_0_0_1px_rgba(15,23,42,0.06)]"
                style={{ width: CARD, borderRadius: "var(--kc-radius)" }}
              >
                {card.header?.type === "image" && card.header.image?.link && (
                  <div className="[&_img]:h-36 [&_img]:w-full [&_img]:rounded-none">
                    <ChatImage src={card.header.image.link} rounded={false} />
                  </div>
                )}
                {card.header?.type === "video" && card.header.video?.link && (
                  <div className="[&_video]:h-36 [&_video]:w-full [&_video]:rounded-none">
                    <ChatVideo src={card.header.video.link} />
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-2.5 p-3" style={{ color: "var(--kc-bot-text)" }}>
                  {card.body?.text && <RichText text={card.body.text} className="text-[13px]" />}
                  <div className="mt-auto flex flex-col gap-1.5 [&>*]:w-full [&>*]:justify-center">
                    <ReplyChips options={replies} locked={locked} chosen={chosen} onPick={onPick} />
                    {link?.url && <LinkChip url={link.url} label={link.display_text} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {cards.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="Previous"
              className="absolute left-1 top-[72px] grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/95 text-slate-700 shadow-md ring-1 ring-black/5 transition hover:scale-105 disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index >= cards.length - 1}
              aria-label="Next"
              className="absolute right-1 top-[72px] grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/95 text-slate-700 shadow-md ring-1 ring-black/5 transition hover:scale-105 disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </>
        )}
      </div>

      {cards.length > 1 && (
        <div className="flex justify-center gap-1.5" aria-hidden>
          {cards.map((_, i) => (
            <span
              key={i}
              className="h-1.5 rounded-full transition-all"
              style={{ width: i === index ? 16 : 6, backgroundColor: i === index ? "var(--kc-main)" : "#CBD5E1" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
