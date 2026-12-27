// Add the nonce to script tags.
export function scriptNonce(tags: string[], nonce: string): string[] {
  return tags.map((tag) =>
    tag.replace(
      /<script\b([^>]*)>/gi,
      (_match, attributes: string) =>
        `<script${attributes.replace(/\snonce=(?:"[^"]*"|'[^']*')/gi, "")} nonce="${nonce}">`,
    ),
  );
}

// Content-Security-Policy header.
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://www.youtube.com https://s.ytimg.com`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob: https:",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}
