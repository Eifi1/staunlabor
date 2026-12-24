import words from "../locales/hu.json";

/** Every exhibit's words in this language, each its own chunk (`../index.ts`). */
const exhibits = import.meta.glob<Record<string, unknown>>("../locales/exhibits/*/hu.json", { import: "default" });

export default { words, exhibits };
