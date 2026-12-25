/**
 * An exhibit's words come with its page, and only its own: a page that shows
 * another exhibit's as well would print the raw keys to everyone who comes to it
 * first. The page tests cannot see that, since they hold every word at once.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BORROWED } from "./exhibit-module";
import { EXHIBITS } from "./exhibits";

describe("an exhibit's own files", () => {
  it("name another exhibit's words only where the page fetches those too", () => {
    const names = new Set<string>(EXHIBITS.map(({ exhibit }) => exhibit));
    const borrowed = new Set<string>();
    for (const file of readdirSync(__dirname)) {
      const own = file.split("-")[0];
      if (!names.has(own) || !/\.tsx?$/.test(file) || file.includes(".test.")) continue;
      const source = readFileSync(path.join(__dirname, file), "utf8");
      for (const [, named] of source.matchAll(/["`]experiments\.(\w+)\./g))
        if (names.has(named) && named !== own) borrowed.add(`${own} ${named}`);
    }
    expect([...borrowed].sort()).toEqual(
      Object.entries(BORROWED)
        .map(([exhibit, lender]) => `${exhibit} ${lender}`)
        .sort(),
    );
  });
});
