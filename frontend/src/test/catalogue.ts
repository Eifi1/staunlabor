/**
 * The words as a test names them: the whole English catalogue, read from disk
 * once per test file (`whole-catalogue.ts`): importing 546 files through the
 * bundler took each page's test longer than the page.
 */

import { catalogue, type Tree } from "../../whole-catalogue";

/** Words nested as in the files. Untyped: the inferred types of 546 files cost
 *  the type check gigabytes, and a key that is not there throws (`strict`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as above
export type Words = any;

/** What a matcher or a promise asks of any object it is given. */
const ASKED_OF_ANYTHING = new Set(["then", "toJSON", "asymmetricMatch", "nodeType", "tagName", "length"]);

/** `words`, throwing at a key that is not there: read as `undefined`, a query
 *  for a button by that name would find any button, and the test would pass. */
function strict(words: Tree, at: string): Words {
  return new Proxy(words, {
    get(tree, key) {
      if (typeof key === "symbol" || (!(key in tree) && ASKED_OF_ANYTHING.has(key))) return Reflect.get(tree, key);
      const value = Object.hasOwn(tree, key) ? tree[key] : undefined;
      if (value === undefined) throw new Error(`no words at ${at}${key}`);
      return typeof value === "string" ? value : strict(value, `${at}${key}.`);
    },
  });
}

/** The English catalogue, which the tests' screens show. */
export const ENGLISH = catalogue("en");

/** Its words as a test names them. */
export const EN = strict(ENGLISH, "");
