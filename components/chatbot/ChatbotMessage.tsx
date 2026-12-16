"use client";

import React from "react";

import type { TMessage } from "@/types/message.type";
import CarouselMessage from "./Messages/CarouselMessage";
import ListMessage from "./Messages/ListMessage";
import {
  Bubble,
  ChatImage,
  ChatVideo,
  DocumentCard,
  LinkChip,
  MessageRow,
  ReplyChips,
  RichText,
  type ReplyOption,
} from "./Messages/parts";

export type ButtonReply = { id: string; title: string; messageId: string };

type MessageProps = {
  message: TMessage;
  groupStart?: boolean;
  groupEnd?: boolean;
  /** The visitor has already answered after this message. */
  locked?: boolean;
  /** The option the visitor picked for this message, if any. */
  chosen?: string;
  onButtonClick?: (reply: ButtonReply) => void;
};

type Interactive = Extract<TMessage, { type: "interactive" }>["interactive"];
type Header = Extract<Interactive, { type: "button" }>["header"];

function HeaderMedia({ header }: { header?: Header }) {
  if (!header) return null;
  switch (header.type) {
    case "image":
      return header.image?.link ? <ChatImage src={header.image.link} /> : null;
    case "video":
      return header.video?.link ? <ChatVideo src={header.video.link} /> : null;
    case "document":
      return header.document?.link ? <DocumentCard url={header.document.link} /> : null;
    case "text":
    default:
      return header.text ? <p className="font-semibold">{header.text}</p> : null;
  }
}

const ChatbotMessage: React.FC<MessageProps> = ({ message, groupStart, groupEnd, locked, chosen, onButtonClick }) => {
  const isBot = message.from === "bot";
  const row = { isBot, groupStart, groupEnd, sentAt: message.sentAt };
  const pick = (o: ReplyOption) => onButtonClick?.({ id: o.id, title: o.title, messageId: message.messageId });

  switch (message.type) {
    case "text":
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot}>
            <RichText text={message.body?.text || ""} />
          </Bubble>
        </MessageRow>
      );

    case "question":
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot}>
            <RichText text={message.question?.text || ""} />
          </Bubble>
        </MessageRow>
      );

    case "image": {
      const img = message.media?.image;
      if (!img?.link) return null;
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot} flush className="p-1">
            <ChatImage src={img.link} alt={img.caption || ""} />
            {img.caption && <RichText text={img.caption} className="px-2.5 pb-1.5 pt-2" />}
          </Bubble>
        </MessageRow>
      );
    }

    case "video": {
      const link = message.media?.video?.link;
      if (!link) return null;
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot} flush className="p-1">
            <ChatVideo src={link} />
          </Bubble>
        </MessageRow>
      );
    }

    case "document": {
      const link = message.media?.document?.link;
      if (!link) return null;
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot} flush className="p-1.5">
            <DocumentCard url={link} />
          </Bubble>
        </MessageRow>
      );
    }

    case "interactive": {
      const it = message.interactive;
      if (it.type === "list") {
        return (
          <MessageRow {...row}>
            <ListMessage interactive={it} locked={locked} chosen={chosen} onPick={pick} />
          </MessageRow>
        );
      }
      if (it.type === "carousel") {
        return (
          <MessageRow {...row} wide>
            <CarouselMessage interactive={it} locked={locked} chosen={chosen} onPick={pick} />
          </MessageRow>
        );
      }
      // Buttons
      const action = it.action;
      const replies: ReplyOption[] =
        action && "buttons" in action
          ? action.buttons.flatMap((b) =>
              b.type === "reply" ? [b.reply] : b.type === "quick_reply" ? [b.quick_reply] : [],
            )
          : [];
      const link = action && "parameters" in action ? action.parameters : null;
      return (
        <MessageRow {...row}>
          <Bubble isBot={isBot}>
            <div className="space-y-2">
              <HeaderMedia header={it.header} />
              {it.body?.text && <RichText text={it.body.text} />}
              {it.footer?.text && <p className="text-xs text-slate-400">{it.footer.text}</p>}
            </div>
          </Bubble>
          <ReplyChips options={replies} locked={locked} chosen={chosen} onPick={pick} />
          {link?.url && <LinkChip url={link.url} label={link.display_text} />}
        </MessageRow>
      );
    }

    default:
      return null;
  }
};

export default ChatbotMessage;
