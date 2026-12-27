import { randomBytes } from "node:crypto";
import { contentSecurityPolicy, scriptNonce } from "../utils/csp";

// A new nonce for each page; off while developing.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook("render:html", (html, { event }) => {
    if (import.meta.dev) return;
    const nonce = randomBytes(24).toString("base64");
    event.context.cspNonce = nonce;
    html.head = scriptNonce(html.head, nonce);
    html.bodyAppend = scriptNonce(html.bodyAppend, nonce);
    setResponseHeader(event, "Content-Security-Policy", contentSecurityPolicy(nonce));
  });
});
