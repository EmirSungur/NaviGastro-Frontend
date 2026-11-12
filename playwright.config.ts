import { defineConfig } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

// E2E "test" ortamında çalışır (.env.test); ortamdaki değişkenler dosyadakini ezer.
(process.env as Record<string, string>).NODE_ENV = "test";
loadEnvConfig(process.cwd());

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  },
});
