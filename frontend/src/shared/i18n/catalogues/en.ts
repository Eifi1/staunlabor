import words from "../locales/en.json";

/** Every exhibit's words in this language, each its own chunk (`../index.ts`). */
const exhibits = import.meta.glob<Record<string, unknown>>("../locales/exhibits/*/en.json", { import: "default" });

export default { words, exhibits };
