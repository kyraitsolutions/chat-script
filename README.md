# Kyra chat widget

The chatbot that Kyra customers put on their websites. It has two parts:

| Part | Where | What it does |
| --- | --- | --- |
| **Loader** | `widget/chatbot-script.js` → built to `public/widget/chatbot-script.js` | The only file a website loads. It adds one transparent iframe and keeps it sized: the launcher while closed, the chat window when open, the full screen on phones. |
| **Chat app** | Next.js app (`app/`, `components/`) | Runs inside the iframe: launcher, window, flows, messages, lead capture. |

## Install on a website

The dashboard shows this snippet under Chatbots → Install:

```html
<script>window.eazbotConfig = { accountId: "…", chatbotId: "…" };</script>
<script src="https://chatbot.kyraitsolutions.com/widget/chatbot-script.js" async></script>
```

Websites can also open or close the chat from their own buttons: `KyraChat.open()`, `KyraChat.close()`
and `KyraChat.toggle()`.

## Works on any website

- The iframe's styles are all `!important` and scoped to `#kyra-chatbot-frame`, so a site's own CSS
  (`iframe { … }`, transitions, `max-width`) can't change it.
- It stays transparent on dark-mode sites (`color-scheme: normal`).
- It attaches to `<html>`, so a `transform` on `body` doesn't break it, and apps that re-render `body`
  don't remove it.
- It's positioned against the visible screen, so it stays put on pages that overflow sideways and
  while the visitor pinch-zooms. On phones it follows the on-screen keyboard.
- Messages between page and iframe are checked by origin and source.
- The visitor id is kept in localStorage. Browsers block cookies in iframes on other websites.

## Fast on every website

- The loader is minified on every build (`npm run build` runs `build:widget` first, so Vercel
  rebuilds it on each deploy): about 6 KB, 2.5 KB gzipped.
- It waits until the website has finished loading and the browser is idle before it starts the
  chat, so it never slows the site's own first paint. `KyraChat.open()` starts it right away.
- The loader is cached for 5 minutes in browsers and served from the CDN in between, so a release
  reaches every website within minutes. The chat app's files are cached for good (hashed names).
- The chat page may be framed by any website (`frame-ancestors *`); never add `X-Frame-Options`.

## Google Tag Manager / Analytics

Dashboard → Chatbots → Tracking. When "Send chat events to Google Analytics" is on, the loader
pushes these events into the website's `dataLayer` and calls `gtag` if the site has it:

| Event | When | Extra fields |
| --- | --- | --- |
| `kyra_chat_open` / `kyra_chat_close` | Chat window opened / closed | |
| `kyra_chat_start` | Visitor starts a conversation | |
| `kyra_chat_message` | Visitor sends a message | `input` (text, email, phone, date) |
| `kyra_chat_option` | Visitor clicks an option | `option` (the option's label) |
| `kyra_chat_lead` | Visitor first gives a name, email or phone | `fields` (which ones, not the values) |
| `kyra_chat_end` | The flow finishes | `messages` |

Every event carries `chatbot_id` and `chatbot_name`. What the visitor types is never sent. If the
dashboard has a GTM container id (`GTM-…`) or GA4 measurement id (`G-…`) that the website doesn't
already load, the loader adds Google's tag for it. In GTM, use a Custom Event trigger on
`kyra_chat_.*` (regex).

## Look and behaviour

Everything comes from the chatbot's settings in the dashboard, which matches the dashboard's live
preview: main colour, text colours, font and size, corners, picture, position, open animation (slide,
fade, scale or none), launcher size and label, timestamps, typing indicator, reply speed, welcome
message, end-of-chat message, auto-open, "start after the visitor writes first", branding line, and
custom CSS. The date picker for date questions uses the same colour, corners and font. These
stable class names work in custom CSS: `.kyra-chat-window`, `.kyra-chat-datepicker`, `.kyra-chat-header`,
`.kyra-chat-messages`, `.kyra-chat-bubble-bot`, `.kyra-chat-bubble-user`, `.kyra-chat-option`,
`.kyra-chat-input`, `.kyra-chat-launcher`, `.kyra-chat-launcher-label`, `.kyra-chat-branding`.

## Develop

```bash
npm install
npm run dev            # http://localhost:3000
npm run build:widget   # rebuild public/widget/chatbot-script.js after editing widget/
npm run build          # loader + app
npm run typecheck && npm run lint
```

To try it on a real page, load `http://localhost:3000/widget/chatbot-script.js` instead of the live URL.
The product website does this when `.env.local` sets
`NEXT_PUBLIC_CHATBOT_SCRIPT_URL=http://localhost:3000/widget/chatbot-script.js`.

The API defaults to production (`https://api.v1.kyraitsolutions.com`). To use a local backend, set
`NEXT_PUBLIC_API_URL` (and `NEXT_PUBLIC_WS_URL` if it differs) in `.env.local` (see `.env.example`).

## Not used by the widget yet

These dashboard settings are saved but the widget doesn't act on them yet: the fallback message,
the "connecting to your team" message, language, rating at the end, chat transcript by email and
voice notes.
