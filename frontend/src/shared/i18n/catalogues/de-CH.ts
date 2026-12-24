import words from "../locales/de-CH.json";

/** Every exhibit's words in this language, each its own chunk (`../index.ts`). */
const exhibits = import.meta.glob<Record<string, unknown>>("../locales/exhibits/*/de-CH.json", { import: "default" });

export default { words, exhibits };
