import tailwindcss from "@tailwindcss/vite";

const backendUrl = process.env.NUXT_BACKEND_URL ?? "http://127.0.0.1:3344";
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL ?? "http://localhost:3100";

// The server does not know the setting of the device, so this runs before the page is painted.
const themeScript = `(function(){var m=/(?:^|; )judi_theme=(light|dark)/.exec(document.cookie);if(m?m[1]==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")})()`;

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  future: { compatibilityVersion: 4 },
  devtools: { enabled: false },
  devServer: { port: 3000 },

  modules: ["@nuxt/icon", "@nuxtjs/i18n", "@pinia/nuxt", "@vueuse/nuxt"],

  // Icons are served from this server, never from the Iconify CDN.
  icon: {
    localApiEndpoint: "/_nuxt_icon",
    serverBundle: { collections: ["lucide"] },
    clientBundle: { scan: true, sizeLimitKb: 256 },
  },

  css: ["@fontsource/amiri-quran/index.css", "~/assets/css/fonts.css", "~/assets/css/main.css"],

  // Folder prefix + file name: components/ui/Input.vue → <UiInput>.
  components: ["~/components"],

  vite: {
    // Nuxt asks for this package by name and by full path; Vite 8.4 stops when only one of them is external.
    $server: { build: { rollupOptions: { external: [/[\\/]unctx[\\/]dist[\\/]/] } } },
    plugins: [tailwindcss()],
    optimizeDeps: { include: ["vue", "vue-router", "pinia", "@vueuse/core"] },
  },

  app: {
    head: {
      htmlAttrs: { lang: "ckb", dir: "rtl" },
      title: "زانستگەی جودی",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        {
          name: "description",
          content:
            "زانستگەی جودی پڕۆگرامێکی خوێندنی شەرعییە. فێرخواز لە بنەماکانەوە دەست پێ دەکات و قۆناغ بە قۆناغ بەرەو پسپۆڕی دەڕوات.",
        },
      ],
      script: [{ innerHTML: themeScript, tagPriority: "critical" }],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/art/judi-logo.svg" },
        { rel: "apple-touch-icon", href: "/notification.png" },
        // An iPhone shows notifications only for a site on its home screen.
        { rel: "manifest", href: "/manifest.webmanifest" },
      ],
    },
  },

  i18n: {
    defaultLocale: "ckb",
    strategy: "prefix_except_default",
    baseUrl: siteUrl,
    locales: [{ code: "ckb", language: "ckb", name: "کوردی", dir: "rtl", file: "ckb.json" }],
    detectBrowserLanguage: false,
  },

  typescript: { strict: true, typeCheck: false },

  runtimeConfig: {
    // Private address of NestJS. Env: NUXT_BACKEND_URL.
    backendUrl,
    public: {
      siteUrl,
    },
  },

  // `/api/**` reaches NestJS through server/middleware/api.ts, so cookies stay on one origin.
  routeRules: {
    "/**": {
      headers: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      },
    },
    "/admin/**": { ssr: false },
    "/programs/**": { ssr: false },
    "/attempts/**": { ssr: false },
    "/attendance": { ssr: false },
    "/attendance/**": { ssr: false },
    "/account": { ssr: false },
    "/notifications": { ssr: false },
    "/certificates": { ssr: false },
  },
});
