/**
 * The text below the play of the rainbow on the disc: `CdrainbowModel`, `CdrainbowComputed`, `CdrainbowTrick`.
 *
 * Apart from `cdrainbow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cdrainbow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { FansChart } from "./cdrainbow-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cdrainbow.symbols.${key}`),
    unit,
  });
  const symbols = {
    path: symbol(String.raw`\Delta`, "path", "nm"),
    d: symbol("d", "d", "nm"),
    alpha: symbol(String.raw`\alpha`, "alpha", "°"),
    beta: symbol(String.raw`\beta`, "beta", "°"),
    m: symbol("m", "m"),
    lambda: symbol(String.raw`\lambda`, "lambda", "nm"),
  };
  return { p: (key: string) => t(`experiments.cdrainbow.${key}`), symbol, symbols };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CdrainbowModel() {
  const { p, symbol, symbols: q } = useWords();
  return (
    <>
      <p>{p("model.track")}</p>
      <Equation
        tex={String.raw`\Delta = d\,\lvert\sin\alpha + \sin\beta\rvert`}
        reads={p("model.way")}
        symbols={[q.path, q.d, q.alpha, q.beta]}
      />
      <Equation tex={String.raw`\Delta = m\,\lambda`} reads={p("model.waves")} symbols={[q.path, q.m, q.lambda]} />
      <p>{p("model.orders")}</p>
      <Linked text={p("model.to_slits")} exhibit="slits" />
      <Equation
        tex={String.raw`\begin{gathered} \sin\alpha = n\,\sin\alpha' \\ \lambda' = \lambda/n \end{gathered}`}
        reads={p("model.plastic")}
        symbols={[
          q.alpha,
          symbol("n", "n"),
          symbol(String.raw`\alpha'`, "alpha_in", "°"),
          q.lambda,
          symbol(String.raw`\lambda'`, "lambda_in", "nm"),
        ]}
      />
      <Equation
        tex={String.raw`d = \frac{m\,\lambda}{\lvert\sin\alpha + \sin\beta\rvert}`}
        reads={p("model.ruler")}
        symbols={[q.d, q.m, q.lambda, q.alpha, q.beta]}
      />
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`L = \frac{\pi\,(R^2 - r^2)}{d}`}
        reads={p("model.length")}
        symbols={[symbol("L", "L", "m"), symbol("R", "R", "m"), symbol("r", "r", "m"), { ...q.d, unit: "m" }]}
      />
      <p>{p("model.data")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function CdrainbowComputed() {
  const { p, symbol, symbols: q } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \vec u\cdot\vec t = 0 \\ \lvert\vec u\cdot\vec r\rvert = \frac{m\,\lambda}{d} \end{gathered}`}
        reads={p("computed.both")}
        symbols={[
          symbol(String.raw`\vec u`, "u"),
          symbol(String.raw`\vec t`, "t"),
          symbol(String.raw`\vec r`, "radial"),
          q.m,
          q.lambda,
          q.d,
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CdrainbowTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.ruler")}</p>
      <p>{p("sweet.fan")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FansChart />
        <figcaption className="text-center text-caption text-muted">{p("fans.caption")}</figcaption>
      </figure>
      <p>{p("sweet.finer")}</p>
      <Linked text={p("sweet.to_vinyl")} exhibit="vinyl" />
    </>
  );
}
