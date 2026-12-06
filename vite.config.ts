import { defineConfig, lazyPlugins } from "vite-plus";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";
import { injectItemListJsonLd } from "./vite-plugins/inject-jsonld";

// 极简配置，确保 Vue 正常运行
export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        files: ["tests/**"],
        rules: { "typescript/no-floating-promises": "off" },
      },
    ],
  },
  plugins: lazyPlugins(() => [
    vue(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "EatWhat - 像素风随机食物抽取器",
        short_name: "EatWhat",
        description: "解决「今天吃点什么」的终极难题",
        lang: "zh-CN",
        theme_color: "#E14D4D",
        background_color: "#F7F5F0",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
    injectItemListJsonLd(),
  ]),
  server: {
    port: 5174,
    host: true,
  },
});
