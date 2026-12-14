// ESLint 10 flat config preset for shared React/DOM library packages.
import { baseConfig } from "./base.mjs";

export const reactLibraryConfig = [
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        window: "readonly",
        document: "readonly",
        fetch: "readonly",
        EventSource: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        Headers: "readonly",
        AbortController: "readonly",
        AbortSignal: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
      },
    },
  },
];

export default reactLibraryConfig;
