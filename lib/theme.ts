import type { TChatBotData } from "@/types/chat-bot.type";

/**
 * The chatbot's look, read from the settings saved in the Kyra dashboard
 * (Chatbots → builder). Field meanings match the dashboard's live preview:
 * backgroundColor is the main colour (header, visitor bubbles, buttons, launcher),
 * userMessageColor is the text on it, messageColor is the bot's text colour.
 */
export const DEFAULT_MAIN = "#E11D48";

export type WidgetTheme = {
  main: string;
  onMain: string;
  botText: string;
  font: string;
  fontSize: number;
  radius: number;
  showAvatar: boolean;
  avatarUrl: string;
  position: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  animation: "slide" | "fade" | "scale" | "none";
  showLauncher: boolean;
  launcherSize: number;
  launcherLabel: string;
  showTimestamps: boolean;
  customCSS: string;
  branding: string;
  showTyping: boolean;
  replyDelayMs: number;
  greeting: string;
  greetingSub: string;
  welcome: string;
  /** Dashboard → Messages → "At the end of the chat". */
  thanks: string;
};

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function readableOn(hex: string) {
  const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  const n = parseInt(full.slice(1, 7), 16);
  if (Number.isNaN(n)) return "#FFFFFF";
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#111827" : "#FFFFFF";
}

const POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"] as const;
const ANIMATIONS = ["slide", "fade", "scale", "none"] as const;

export function resolveTheme(data: TChatBotData | null): WidgetTheme {
  const t = (data?.theme ?? {}) as Partial<TChatBotData["theme"]>;
  const c = (data?.config ?? {}) as Partial<TChatBotData["config"]> & {
    enableBrandLabel?: boolean;
    brandLabelText?: string;
  };
  const conv = (data?.conversation ?? {}) as Partial<TChatBotData["conversation"]>;

  // A white "main colour" (the old schema default) would make the header invisible.
  const rawMain = String(t.backgroundColor || "");
  const main = HEX.test(rawMain) && !/^#f{3}(f{3})?$/i.test(rawMain) ? rawMain : DEFAULT_MAIN;
  const onMain = HEX.test(String(t.userMessageColor || "")) ? String(t.userMessageColor) : readableOn(main);
  const position = POSITIONS.includes(String(t.widgetPosition).toLowerCase() as never)
    ? (String(t.widgetPosition).toLowerCase() as WidgetTheme["position"])
    : "bottom-right";
  const animation = ANIMATIONS.includes(t.animationStyle as never)
    ? (t.animationStyle as WidgetTheme["animation"])
    : "slide";

  const brandText = c.enableBrandLabel && c.brandLabelText?.trim() ? c.brandLabelText.trim() : "Powered by Kyra";
  const online = c.widgetMessageOnline;

  return {
    main,
    onMain,
    botText: HEX.test(String(t.messageColor || "")) ? String(t.messageColor) : "#1F2937",
    font: t.typeface || "Inter",
    fontSize: Math.min(18, Math.max(12, Number(t.fontSize) || 14)),
    radius: t.roundedCorners === false ? 6 : 16,
    showAvatar: t.showAvatar !== false,
    avatarUrl: /^https?:\/\/\S+\.\S+/i.test(String(t.avatarUrl || "").trim()) ? String(t.avatarUrl).trim() : "",
    position,
    animation,
    showLauncher: t.showLauncher !== false,
    launcherSize: Math.min(72, Math.max(44, Number(t.launcherSize) || 56)),
    launcherLabel: String(t.launcherLabel || "").trim(),
    showTimestamps: t.showTimestamps !== false,
    customCSS: String(t.customCSS || ""),
    branding: c.showBranding === false ? "" : brandText,
    showTyping: c.showTypingIndicator !== false,
    replyDelayMs: Math.min(2, Math.max(0, Number(c.responseInterval) || 0)) * 1000,
    greeting: online?.content?.trim() || "Hi there 👋",
    greetingSub: online?.subHeading?.trim() || "How can we help you today?",
    welcome: conv.showWelcomeMessage === false ? "" : String(conv.welcomeMessage || "").trim(),
    thanks: String(conv.thankyouMessage || "").trim(),
  };
}

/** Google-hosted fonts the dashboard offers; Arial and Helvetica are system fonts. */
const GOOGLE_FONTS: Record<string, string> = {
  Inter: "Inter:wght@400;500;600;700",
  Roboto: "Roboto:wght@400;500;700",
  "Open Sans": "Open+Sans:wght@400;500;600;700",
  Lato: "Lato:wght@400;700",
};

export function loadFont(font: string) {
  const family = GOOGLE_FONTS[font];
  if (!family || document.querySelector(`link[data-kyra-font="${font}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  link.dataset.kyraFont = font;
  document.head.appendChild(link);
}

/** Theme as CSS variables on the widget root, so every component can use them. */
export function themeVars(t: WidgetTheme): React.CSSProperties {
  return {
    "--kc-main": t.main,
    "--kc-on-main": t.onMain,
    "--kc-bot-text": t.botText,
    "--kc-radius": `${t.radius}px`,
    "--kc-font-size": `${t.fontSize}px`,
    "--kc-launcher": `${t.launcherSize}px`,
    fontFamily: `"${t.font}", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`,
    fontSize: t.fontSize,
  } as React.CSSProperties;
}
