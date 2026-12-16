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

## Look and behaviour

Everything comes from the chatbot's settings in the dashboard, which matches the dashboard's live
preview: main colour, text colours, font and size, corners, picture, position, open animation (slide,
fade, scale or none), launcher size and label, timestamps, typing indicator, reply speed, welcome
message, auto-open, "start after the visitor writes first", branding line, and custom CSS. These
stable class names work in custom CSS: `.kyra-chat-window`, `.kyra-chat-header`,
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
