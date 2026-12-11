import { defineConfig } from "cf/config";

export default defineConfig({
  accountId: "094c6ae542a5107f6b6b4e7e9cb3a4b9",
  worker: {
    name: "cabway",
    compatibilityDate: "2026-12-10",
    observability: {
      enabled: true,
      traces: {
        enabled: true
      }
    }
  }
});
