"use client";

import {
  Check,
  Download,
  ExternalLink,
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import { Fragment, useState } from "react";

import { openExternal } from "@/lib/bridge";
import { useChatbotContext } from "@/context/ChatbotContext";
import { formatTime } from "@/utils/dateTime";
import BotAvatar from "../BotAvatar";

/* ---------- Message row: avatar, bubble(s), time ---------- */

export type RowProps = {
  isBot: boolean;
  groupStart?: boolean;
  groupEnd?: boolean;
  sentAt?: number;
  children: React.ReactNode;
  /** Wider rows for carousels. */
  wide?: boolean;
};

export function MessageRow({ isBot, groupEnd = true, sentAt, children, wide }: RowProps) {
  const { theme } = useChatbotContext();
  return (
    <div className={`kc-msg-in flex flex-col gap-1 ${isBot ? "items-start" : "items-end"}`}>
      <div className={`flex w-full items-end gap-2 ${isBot ? "" : "justify-end"}`}>
        {isBot && theme.showAvatar && (groupEnd ? <BotAvatar size={26} /> : <span className="w-[26px] shrink-0" />)}
        <div className={`flex min-w-0 flex-col gap-1.5 ${isBot ? "items-start" : "items-end"} ${wide ? "flex-1" : "max-w-[82%]"}`}>
          {children}
        </div>
      </div>
      {groupEnd && theme.showTimestamps && sentAt && (
        <span className={`text-[11px] text-slate-400 ${isBot && theme.showAvatar ? "pl-[34px]" : ""}`}>{formatTime(sentAt)}</span>
      )}
    </div>
  );
}

export function Bubble({
  isBot,
  children,
  className = "",
  flush = false,
}: {
  isBot: boolean;
  children: React.ReactNode;
  className?: string;
  /** No padding, for media that fills the bubble. */
  flush?: boolean;
}) {
  return (
    <div
      className={`${isBot ? "kyra-chat-bubble-bot" : "kyra-chat-bubble-user"} max-w-full overflow-hidden ${flush ? "" : "px-3.5 py-2.5"} ${className}`}
      style={{
        borderRadius: "var(--kc-radius)",
        ...(isBot
          ? {
              backgroundColor: "#FFFFFF",
              color: "var(--kc-bot-text)",
              boxShadow: "0 1px 2px rgba(15,23,42,0.06), 0 0 0 1px rgba(15,23,42,0.05)",
              borderBottomLeftRadius: 6,
            }
          : { backgroundColor: "var(--kc-main)", color: "var(--kc-on-main)", borderBottomRightRadius: 6 }),
      }}
    >
      {children}
    </div>
  );
}

/* ---------- Text with clickable links ---------- */

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(URL_RE);
  return (
    <p className={`whitespace-pre-wrap break-words leading-relaxed [overflow-wrap:anywhere] ${className}`}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
          >
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </p>
  );
}

/* ---------- Media ---------- */

export function ChatImage({ src, alt = "", rounded = true }: { src: string; alt?: string; rounded?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="grid h-32 w-56 place-items-center bg-slate-100 text-slate-400">
        <FileImage className="size-6" aria-hidden />
      </div>
    );
  }
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="block">
      {/* Plain <img>: flows use images from any website, which next/image would refuse. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`block max-h-72 w-64 max-w-full object-cover ${rounded ? "rounded-[calc(var(--kc-radius)-4px)]" : ""}`}
      />
    </a>
  );
}

export function ChatVideo({ src }: { src: string }) {
  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      className="block max-h-72 w-64 max-w-full rounded-[calc(var(--kc-radius)-4px)] bg-black"
    />
  );
}

function fileMeta(url: string): { label: string; icon: LucideIcon; color: string; bg: string } {
  const ext = (url.split("?")[0].split(".").pop() || "").toLowerCase();
  if (ext === "pdf") return { label: "PDF", icon: FileText, color: "#DC2626", bg: "#FEF2F2" };
  if (["doc", "docx", "txt", "rtf"].includes(ext)) return { label: "Document", icon: FileText, color: "#2563EB", bg: "#EFF6FF" };
  if (["xls", "xlsx", "csv"].includes(ext)) return { label: "Spreadsheet", icon: FileSpreadsheet, color: "#059669", bg: "#ECFDF5" };
  if (["ppt", "pptx"].includes(ext)) return { label: "Presentation", icon: Presentation, color: "#EA580C", bg: "#FFF7ED" };
  if (["zip", "rar", "7z"].includes(ext)) return { label: "Archive", icon: FileArchive, color: "#7C3AED", bg: "#F5F3FF" };
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return { label: "Image", icon: FileImage, color: "#0891B2", bg: "#ECFEFF" };
  return { label: "File", icon: File, color: "#64748B", bg: "#F1F5F9" };
}

export function fileName(url?: string) {
  if (!url) return "Document";
  try {
    return decodeURIComponent(url.split("?")[0].split("/").pop() || "Document");
  } catch {
    return "Document";
  }
}

export function DocumentCard({ url }: { url: string }) {
  const meta = fileMeta(url);
  const Icon = meta.icon;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      download
      className="flex w-64 max-w-full items-center gap-3 rounded-xl bg-slate-50 p-2.5 text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-100"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: meta.bg, color: meta.color }}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{fileName(url)}</span>
        <span className="block text-[11px] text-slate-500">{meta.label}</span>
      </span>
      <Download className="size-4 shrink-0 text-slate-400" aria-hidden />
    </a>
  );
}

/* ---------- Reply options under a bot message ---------- */

export type ReplyOption = { id: string; title: string };

export function ReplyChips({
  options,
  locked,
  chosen,
  onPick,
}: {
  options: ReplyOption[];
  locked?: boolean;
  chosen?: string;
  onPick: (o: ReplyOption) => void;
}) {
  if (!options.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a reply">
      {options.map((o) => {
        const picked = chosen === o.title;
        return (
          <button
            key={o.id}
            type="button"
            disabled={locked}
            onClick={() => onPick(o)}
            className="kyra-chat-option inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-[13px] font-medium transition enabled:hover:-translate-y-px enabled:hover:shadow-sm enabled:active:scale-95 disabled:cursor-default"
            style={{
              borderColor: picked ? "var(--kc-main)" : "color-mix(in srgb, var(--kc-main) 45%, white)",
              color: "var(--kc-main)",
              opacity: locked && !picked ? 0.45 : 1,
              backgroundColor: picked ? "color-mix(in srgb, var(--kc-main) 8%, white)" : "#FFFFFF",
            }}
          >
            {picked && <Check className="size-3.5 shrink-0" aria-hidden />}
            <span className="truncate">{o.title}</span>
          </button>
        );
      })}
    </div>
  );
}

export function LinkChip({ url, label }: { url: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => openExternal(url)}
      className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border bg-white px-3.5 py-1.5 text-[13px] font-medium transition hover:-translate-y-px hover:shadow-sm"
      style={{ borderColor: "color-mix(in srgb, var(--kc-main) 45%, white)", color: "var(--kc-main)" }}
    >
      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{label || "Open link"}</span>
    </button>
  );
}
