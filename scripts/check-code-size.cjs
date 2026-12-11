#!/usr/bin/env node
/**
 * Size check for the frontend: files, functions and complexity, against a baseline.
 *
 * Run by `npm run check:size:frontend` (so by `npm run check`, the pre-push gate, and by
 * CI's "Code size" step): `node scripts/check-code-size.cjs [--update]`.
 *
 * The limits (Marcel, 2026-12-11; taken from keksdose's script, the same in keksdose and
 * kurvenschmiede):
 *   - a FILE has at most 600 code lines (target 400);
 *   - a FUNCTION at most 100 code lines (target 50), its nested functions included; a
 *     COMPONENT (a PascalCase function in a .tsx file) at most 250;
 *   - a function's cyclomatic complexity is at most 20 (ESLint's `complexity`).
 *
 * A code line is a line that holds code: blank lines and comments do not count, so the
 * comments this codebase writes on purpose cost nothing. Tests, mocks and declaration
 * files are not measured; neither are the files in EXEMPT, which are long by being lists.
 *
 * Everything over a limit when the check came in is listed in frontend/.code-size-baseline
 * as `kind<TAB>value<TAB>path<TAB>name` (no line numbers, so an edit above a function does
 * not count as a change), and that list is a ratchet. The check fails when:
 *   - something NEW goes over a limit: split it;
 *   - a listed file or function GREW past its listed value: split it before adding to it;
 *   - a listed entry is no longer over its limit, or no longer exists (it was split, moved
 *     or renamed): run `--update`, so the list only ever shrinks.
 * `--update` rewrites the baseline from what is measured now. Run it after a split, and
 * read its diff: a split moves entries (the same value under a new path) or drops them; it
 * never adds one. Never run it to make a new finding go away.
 *
 * Complexity is ESLint's own rule, run here on its own (the parser and that one rule), so
 * `npm run lint` stays clean while the baseline holds the functions already over it.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const FRONTEND = path.join(ROOT, "frontend");
const SOURCE = path.join(FRONTEND, "src");
const BASELINE = path.join(FRONTEND, ".code-size-baseline");

const FILE_LIMIT = 600;
const FUNCTION_LIMIT = 100;
const COMPONENT_LIMIT = 250;
const COMPLEXITY_LIMIT = 20;

// Long by being lists, not logic. Each with its reason; a file joins only with one.
const EXEMPT = new Set([
  // The formula and legend of every check case: rows of TeX and symbols.
  "src/features/experiments/check-formulas.ts",
  // The catalogue: one entry per exhibit, its path, topics, lessons and start day.
  "src/features/experiments/exhibits.ts",
  // The wire types of every exhibit's route: no code runs.
  "src/shared/types/experiments.ts",
]);

const ts = require(require.resolve("typescript", { paths: [FRONTEND] }));

function isMeasured(rel) {
  if (!/\.(ts|tsx)$/.test(rel) || rel.endsWith(".d.ts")) return false;
  if (
    /(^|\/)(__tests__|__mocks__)\//.test(rel) ||
    /\.test\.(ts|tsx)$/.test(rel)
  )
    return false;
  return !rel.startsWith("src/test/") && !EXEMPT.has(rel);
}

function sources(dir = SOURCE, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sources(full, out);
    else {
      const rel = path.relative(FRONTEND, full).split(path.sep).join("/");
      if (isMeasured(rel)) out.push(rel);
    }
  }
  return out.sort();
}

/** The 0-based lines that hold code: every token but whitespace-only JSX text. Comments
 *  are trivia in the TypeScript AST, so a token's start already skips them; a JSDoc block
 *  is not: `getChildren()` hands it over as a node of its own, so it is skipped here. */
function codeLines(sf) {
  const lines = new Set();
  const visit = (node) => {
    if (
      node.kind >= ts.SyntaxKind.FirstJSDocNode &&
      node.kind <= ts.SyntaxKind.LastJSDocNode
    )
      return;
    const kids = node.getChildren(sf);
    if (kids.length === 0) {
      if (node.kind === ts.SyntaxKind.EndOfFileToken) return;
      if (
        node.kind === ts.SyntaxKind.JsxText &&
        node.containsOnlyTriviaWhiteSpaces
      )
        return;
      const start = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
      const end = sf.getLineAndCharacterOfPosition(node.getEnd()).line;
      for (let l = start; l <= end; l++) lines.add(l);
      return;
    }
    kids.forEach(visit);
  };
  visit(sf);
  return lines;
}

const FUNCTION_KINDS = new Set([
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.FunctionExpression,
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.MethodDeclaration,
  ts.SyntaxKind.GetAccessor,
  ts.SyntaxKind.SetAccessor,
  ts.SyntaxKind.Constructor,
]);

/** A function's own name, or the name of what holds it: `const X = memo(() => …)` is X,
 *  `useMemo(() => …)` is `useMemo()`, `onClick={() => …}` is `onClick=`. */
function ownName(node, sf) {
  if (node.kind === ts.SyntaxKind.Constructor) return "constructor";
  if (node.name) return node.name.getText(sf);
  let holder = node.parent;
  let call = null;
  while (
    holder &&
    (ts.isCallExpression(holder) ||
      ts.isParenthesizedExpression(holder) ||
      ts.isAsExpression(holder))
  ) {
    if (ts.isCallExpression(holder) && !call) call = holder;
    holder = holder.parent;
  }
  if (
    holder &&
    (ts.isVariableDeclaration(holder) ||
      ts.isPropertyAssignment(holder) ||
      ts.isPropertyDeclaration(holder))
  )
    return holder.name.getText(sf);
  if (call) {
    const callee = call.expression;
    return `${ts.isPropertyAccessExpression(callee) ? callee.name.getText(sf) : callee.getText(sf)}()`;
  }
  if (
    holder &&
    ts.isJsxExpression(holder) &&
    holder.parent &&
    ts.isJsxAttribute(holder.parent)
  )
    return `${holder.parent.name.getText(sf)}=`;
  if (holder && ts.isExportAssignment(holder)) return "default";
  return "anonymous";
}

/** Where ESLint's `complexity` reports a function (`getFunctionHeadLoc`), as "line:col",
 *  both 1-based: an object property's or class member's key, an arrow's `=>`, else the
 *  `async` or `function` keyword. */
function headLoc(node, sf) {
  let pos;
  const p = node.parent;
  if (
    ts.isMethodDeclaration(node) ||
    ts.isGetAccessor(node) ||
    ts.isSetAccessor(node) ||
    ts.isConstructorDeclaration(node)
  )
    pos = node.getStart(sf);
  else if (p && (ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p)))
    pos = p.getStart(sf);
  else if (ts.isArrowFunction(node))
    pos = node.equalsGreaterThanToken.getStart(sf);
  else {
    const head = node
      .getChildren(sf)
      .flatMap((c) =>
        c.kind === ts.SyntaxKind.SyntaxList ? c.getChildren(sf) : [c],
      )
      .find(
        (c) =>
          c.kind === ts.SyntaxKind.AsyncKeyword ||
          c.kind === ts.SyntaxKind.FunctionKeyword,
      );
    pos = (head ?? node).getStart(sf);
  }
  const { line, character } = sf.getLineAndCharacterOfPosition(pos);
  return `${line + 1}:${character + 1}`;
}

function functionsOf(sf) {
  const found = [];
  const seen = new Map();
  const visit = (node, prefix) => {
    if (FUNCTION_KINDS.has(node.kind) && node.body) {
      const base = `${prefix}${ownName(node, sf)}`;
      seen.set(base, (seen.get(base) ?? 0) + 1);
      const name = seen.get(base) === 1 ? base : `${base}#${seen.get(base)}`;
      found.push({ name, node });
      node.getChildren(sf).forEach((c) => visit(c, `${base}.`));
      return;
    }
    node.getChildren(sf).forEach((c) => visit(c, prefix));
  };
  visit(sf, "");
  return found;
}

async function complexities(files) {
  const { ESLint } = require(require.resolve("eslint", { paths: [FRONTEND] }));
  const { default: tseslint } = await import(
    require.resolve("typescript-eslint", { paths: [FRONTEND] })
  );
  const eslint = new ESLint({
    cwd: FRONTEND,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        // Inline directives name rules this run does not load (react-hooks, the kit's), and an
        // `eslint-disable complexity` must not hide a function from the baseline either.
        linterOptions: {
          noInlineConfig: true,
          reportUnusedDisableDirectives: "off",
        },
        rules: { complexity: ["error", { max: COMPLEXITY_LIMIT }] },
      },
    ],
  });
  const out = new Map();
  for (const result of await eslint.lintFiles(files)) {
    const rel = path
      .relative(FRONTEND, result.filePath)
      .split(path.sep)
      .join("/");
    for (const m of result.messages) {
      // The one notice `noInlineConfig` adds per directive (it says the directive is ignored).
      if (!m.fatal && m.ruleId !== "complexity") continue;
      const value = /complexity of (\d+)/.exec(m.message);
      if (m.ruleId !== "complexity" || !value)
        throw new Error(
          `ESLint answered something this check cannot read: ${rel} ${m.message}`,
        );
      out.set(`${rel}@${m.line}:${m.column}`, Number(value[1]));
    }
  }
  return out;
}

async function measure() {
  const files = sources();
  const complexity = await complexities(files);
  const findings = [];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(FRONTEND, rel), "utf8");
    const sf = ts.createSourceFile(
      rel,
      text,
      ts.ScriptTarget.Latest,
      true,
      rel.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const code = codeLines(sf);
    if (code.size > FILE_LIMIT)
      findings.push({ kind: "file", value: code.size, path: rel, name: "" });
    for (const { name, node } of functionsOf(sf)) {
      const start = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line;
      const end = sf.getLineAndCharacterOfPosition(node.getEnd()).line;
      let size = 0;
      for (const l of code) if (l >= start && l <= end) size++;
      const own = name.split(".").pop();
      const component = rel.endsWith(".tsx") && /^[A-Z]/.test(own);
      if (size > (component ? COMPONENT_LIMIT : FUNCTION_LIMIT))
        findings.push({
          kind: component ? "component" : "function",
          value: size,
          path: rel,
          name,
        });
      const key = `${rel}@${headLoc(node, sf)}`;
      if (complexity.has(key)) {
        findings.push({
          kind: "complexity",
          value: complexity.get(key),
          path: rel,
          name,
        });
        complexity.delete(key);
      }
    }
  }
  if (complexity.size > 0) {
    const [[key, value]] = complexity;
    throw new Error(
      `ESLint found complexity ${value} at ${key}, where this check sees no function.`,
    );
  }
  const keyOf = (f) => `${f.kind}\t${f.path}\t${f.name}`;
  return findings.sort((a, b) =>
    keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : 0,
  );
}

const LIMITS = {
  file: FILE_LIMIT,
  function: FUNCTION_LIMIT,
  component: COMPONENT_LIMIT,
  complexity: COMPLEXITY_LIMIT,
};
const UNIT = (kind) => (kind === "complexity" ? "complexity" : "code lines");
const line = (f) =>
  [f.kind, f.value, f.path, f.name].join("\t").replace(/\t$/, "");
const key = (kind, p, name) => `${kind}\t${p}\t${name}`;
const HEADER = `# Over a size limit when scripts/check-code-size.cjs came in (2026-12-11), as
# kind<TAB>value<TAB>path<TAB>name. A ratchet: an entry may shrink or go, never grow, and
# nothing joins it. Rewritten only by \`--update\`, after a split; see the script's comment.
`;

function readBaseline() {
  const entries = new Map();
  if (!fs.existsSync(BASELINE)) return entries;
  for (const raw of fs.readFileSync(BASELINE, "utf8").split("\n")) {
    if (!raw.trim() || raw.startsWith("#")) continue;
    const [kind, value, p, name = ""] = raw.split("\t");
    entries.set(key(kind, p, name), Number(value));
  }
  return entries;
}

async function main() {
  const findings = await measure();
  if (process.argv.includes("--update")) {
    fs.writeFileSync(
      BASELINE,
      HEADER + findings.map((f) => line(f) + "\n").join(""),
    );
    console.log(
      `✔ frontend/.code-size-baseline rewritten: ${findings.length} entries.`,
    );
    return 0;
  }
  const baseline = readBaseline();
  const measured = new Set(findings.map((f) => key(f.kind, f.path, f.name)));
  const problems = [];
  let lowered = 0;
  for (const f of findings) {
    const what = `${f.path}${f.name ? " " + f.name : ""}`;
    const listed = baseline.get(key(f.kind, f.path, f.name));
    if (listed === undefined)
      problems.push(
        `new: ${what} has ${f.value} ${UNIT(f.kind)} (limit ${LIMITS[f.kind]}) — split it`,
      );
    else if (f.value > listed)
      problems.push(
        `grew: ${what} has ${f.value} ${UNIT(f.kind)}, listed at ${listed} — split it first`,
      );
    else if (f.value < listed) lowered++;
  }
  for (const [k, listed] of baseline) {
    if (measured.has(k)) continue;
    const [kind, p, name] = k.split("\t");
    problems.push(
      `gone: ${p}${name ? " " + name : ""} (${kind}, listed at ${listed}) is no longer over its limit, or was moved — run --update`,
    );
  }
  if (problems.length > 0) {
    console.error(
      "✖ Code size (scripts/check-code-size.cjs; limits: file 600 code lines, function 100, component 250, complexity 20):",
    );
    for (const p of problems) console.error(`  ${p}`);
    return 1;
  }
  const note = lowered
    ? `; ${lowered} listed entries shrank (--update records it)`
    : "";
  console.log(
    `✔ Code size: nothing new over a limit, nothing grew (${findings.length} listed entries${note}).`,
  );
  return 0;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(`✖ ${err.message}`);
    process.exit(1);
  },
);
