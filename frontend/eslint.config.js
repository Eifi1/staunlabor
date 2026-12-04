import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import uiKit from "@eifi1/ui-kit/eslint";

// No eslint-config-prettier: none of these rules is about layout, so none
// fights Prettier, which owns the formatting (.prettierrc.json). Its checker
// found only `no-unexpected-multiline` (2026-10-29), which it lists as safe to
// keep beside Prettier. Add it, last, if a config extended here ever brings
// layout rules.
export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Off for the same reason the design system's own repo has it off: barrels
      // deliberately export helpers beside components, and the rule only affects
      // Fast Refresh, not correctness.
      "react-refresh/only-export-components": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  // The design system's `role-utilities` rule (ui-kit 0.35, which this app
  // asked for as Q6): a colour written `[var(--role)]` where the role has a
  // utility (`text-[var(--text-muted)]` for `text-muted`) is an error, and
  // `--fix` writes the utility. The 0.33 adoption rewrote 242 such classes by
  // a sed table, and until this rule only review kept new ones out. Last, as
  // the kit asks; tests are excluded by the config itself, because a test may
  // assert a kit class in its old form. Since 0.67 it also holds the text-size
  // rule this file once copied (no px font size, no arbitrary px media
  // variant: neither follows the reader's text size).
  uiKit.configs.recommended,
);
