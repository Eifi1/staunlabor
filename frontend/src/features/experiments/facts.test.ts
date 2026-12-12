/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EQUATION_COUNT } from "./facts";

// Not `new URL("…", import.meta.url)`: Vite rewrites that into a served URL.
const DIR = dirname(fileURLToPath(import.meta.url));

describe("the front page's figures", () => {
  it("says as many equations as the exhibits' pages write out", () => {
    // A page over the size limit stands in three files: the page, its sections
    // and its views (2026-12-11); the equations are counted in all of them.
    const written = readdirSync(DIR)
      .filter((name) => /-(page|sections|views?)\.tsx$/.test(name))
      .reduce((sum, name) => sum + (readFileSync(`${DIR}/${name}`, "utf8").match(/<Equation\b/g)?.length ?? 0), 0);
    expect(written).toBe(EQUATION_COUNT);
  });
});
