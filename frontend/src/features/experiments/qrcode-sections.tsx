/**
 * The text below the play of the code with a hole in it: `QrcodeModel`, `QrcodeComputed`, `QrcodeTrick`.
 *
 * Apart from `qrcode-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `qrcode-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LevelsView } from "./qrcode-views";
import { DATA_MODULES } from "./simulate/qrcode";

/** The page's words, and an equation's symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string) => ({ tex, meaning: t(`experiments.qrcode.symbols.${key}`) });
  return { p: (key: string, o?: Record<string, string>) => t(`experiments.qrcode.${key}`, o), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function QrcodeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro", { modules: String(DATA_MODULES) })}</p>
      <Equation
        tex={String.raw`y = a + b\,x, \qquad x = 1, 2, \dots, 6`}
        reads={p("model.line")}
        symbols={[symbol("a, b", "ab"), symbol("x", "x"), symbol("y", "y")]}
      />
      <Equation
        tex={String.raw`e + 2\,t \le d - p`}
        reads={p("model.rule")}
        symbols={[symbol("e", "e"), symbol("t", "t"), symbol("d", "d"), symbol("p", "p")]}
      />
      <p>{p("model.rule_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u + v = u \oplus v \\ \alpha^8 = \alpha^4 + \alpha^3 + \alpha^2 + 1 \end{gathered}`}
        reads={p("model.field")}
        symbols={[symbol("u, v", "uv"), symbol(String.raw`\oplus`, "xor"), symbol(String.raw`\alpha`, "alpha")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} g(z) &= (z - 1)(z - \alpha) \cdots (z - \alpha^{d-1}) \\ c(z) &= m(z)\,z^d - \big(m(z)\,z^d \bmod g(z)\big) \end{aligned}`}
        reads={p("model.word")}
        symbols={[
          symbol("g", "g"),
          symbol("c", "c"),
          symbol("m", "m"),
          symbol("z", "z"),
          symbol("d", "d"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol(String.raw`\bmod`, "mod"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} S_i = r(\alpha^i) = \sum_j e_j\,\alpha^{i j} \\ i = 0, \dots, d - 1 \end{gathered}`}
        reads={p("model.values")}
        symbols={[
          symbol("S_i", "S"),
          symbol("r", "r"),
          symbol("e_j", "ej"),
          symbol("j", "j"),
          symbol(String.raw`\alpha`, "alpha"),
        ]}
      />
      <p>{p("model.elsewhere")}</p>
    </>
  );
}

export function QrcodeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.reader")}</p>
      <Equation
        tex={String.raw`\Lambda(z) = \prod_j \big(1 - \alpha^j z\big)`}
        reads={p("computed.locator")}
        symbols={[symbol(String.raw`\Lambda`, "Lambda"), symbol("j", "j"), symbol(String.raw`\alpha`, "alpha")]}
      />
      <p>{p("computed.corners")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function QrcodeTrick({ level }: { level: string | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.twice")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelsView level={level} />
        <figcaption className="text-center text-caption text-muted">{p("levels.caption")}</figcaption>
      </figure>
      <p>{p("sweet.third")}</p>
      <Linked text={p("sweet.hamming")} exhibit="hamming" />
      <Linked text={p("sweet.barcode")} exhibit="barcode" />
    </>
  );
}
