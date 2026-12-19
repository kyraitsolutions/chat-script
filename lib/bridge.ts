/**
 * Messages between the chat app (this iframe) and the loader on the customer's page
 * (widget/chatbot-script.js). Every message carries a `source` so other scripts'
 * postMessage traffic is ignored, and only the parent window is listened to.
 */

export type HostInfo = {
  mobile: boolean;
  width: number;
  height: number;
  pageUrl?: string;
  pageTitle?: string;
};

export type InitPayload = HostInfo & { accountId: string; chatbotId: string };

export type HostMessage =
  | { type: "INIT"; payload: InitPayload }
  | { type: "HOST"; payload: HostInfo }
  | { type: "COMMAND"; payload: { action: "open" | "close" | "toggle" } };

export type LayoutState = "hidden" | "closed" | "open";

export type Size = { width: number; height: number };

let hostOrigin = "*";

export const isEmbedded = () =>
  typeof window !== "undefined" && window.parent && window.parent !== window;

export function postToHost(type: "READY"): void;
export function postToHost(
  type: "LAYOUT",
  payload: { state: LayoutState; position: string; closed?: Size; open?: Size },
): void;
export function postToHost(type: "OPEN_URL", payload: { url: string }): void;
export function postToHost(type: "ANALYTICS", payload: { gtmId: string; ga4Id: string }): void;
export function postToHost(
  type: "TRACK",
  payload: { event: string; params: Record<string, string | number> },
): void;
export function postToHost(type: string, payload: object = {}) {
  if (!isEmbedded()) return;
  window.parent.postMessage({ source: "kyra-chatbot", type, payload }, hostOrigin);
}

export function onHostMessage(handler: (msg: HostMessage) => void) {
  const listener = (event: MessageEvent) => {
    if (event.source !== window.parent) return;
    const data = event.data;
    if (!data || typeof data !== "object" || data.source !== "kyra-host") return;
    // Reply only to the page that embedded us.
    if (data.type === "INIT") hostOrigin = event.origin;
    handler({ type: data.type, payload: data.payload } as HostMessage);
  };
  window.addEventListener("message", listener);
  return () => window.removeEventListener("message", listener);
}

/** Open a link from the chat: in a new tab of the visitor's browser. */
export function openExternal(url: string) {
  if (!/^https?:\/\//i.test(url)) return;
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) postToHost("OPEN_URL", { url });
}
