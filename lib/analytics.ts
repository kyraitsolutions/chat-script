import type { TChatBotData } from "@/types/chat-bot.type";
import { postToHost } from "./bridge";

/**
 * Chat events for the customer's Google Tag Manager / GA4 (dashboard → Chatbots → Tracking).
 * The chat runs in an iframe on our own domain, so events are handed to the loader on the
 * customer's page, which pushes them to that page's dataLayer / gtag: they then count on the
 * customer's own website and analytics property. Never send what the visitor typed, nor names,
 * emails or phone numbers.
 */
export type ChatEvent = "open" | "close" | "start" | "message" | "option" | "lead" | "end";

const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;
const GA4_ID = /^G-[A-Z0-9]{4,15}$/;

let enabled = false;
let base: Record<string, string> = {};

type TrackingConfig = { trackEvents?: boolean; gtmId?: string; ga4MeasurementId?: string };

export function configureTracking(data: TChatBotData | null, chatbotId: string) {
  const c = (data?.config ?? {}) as TrackingConfig;
  enabled = c.trackEvents === true;
  if (!enabled) return;
  base = { chatbot_id: chatbotId, chatbot_name: String(data?.name || "") };
  const gtmId = String(c.gtmId || "").trim().toUpperCase();
  const ga4Id = String(c.ga4MeasurementId || "").trim().toUpperCase();
  postToHost("ANALYTICS", {
    gtmId: GTM_ID.test(gtmId) ? gtmId : "",
    ga4Id: GA4_ID.test(ga4Id) ? ga4Id : "",
  });
}

export function track(event: ChatEvent, params: Record<string, string | number> = {}) {
  if (!enabled) return;
  postToHost("TRACK", { event: `kyra_chat_${event}`, params: { ...base, ...params } });
}
