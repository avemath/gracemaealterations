import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Next.js 16 removed `next lint`; this is the flat config its codemod
// (next-lint-to-eslint-cli) points to, with the same two presets as before.
export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // New in eslint-plugin-react-hooks 7 (via eslint-config-next 16): rules
    // written for the React Compiler, which this site doesn't use. They flag
    // working patterns here (reading localStorage after hydration, timing a
    // click with performance.now()), so they warn rather than fail CI until
    // those components are reworked on their own.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
    },
  },
  globalIgnores([".next/**", "node_modules/**", "archive/**", "public/**", "playwright-report/**", "test-results/**", "next-env.d.ts"]),
]);
