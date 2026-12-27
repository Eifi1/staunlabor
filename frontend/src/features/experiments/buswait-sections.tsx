/**
 * The text below the play of the bus stop: `BuswaitModel`, `BuswaitComputed`, `BuswaitTrick`. The page holds the state and
 * the play, `buswait-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpreadChart } from "./buswait-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["queue", "to_queue"],
    ["geiger", "to_geiger"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.buswait.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** The mean over given gaps, then by their mean and spread alone. */
export function BuswaitModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.buswait.model.${key}`);
  const s = (key: string) => t(`experiments.buswait.symbols.${key}`);
  const W = { tex: "W", meaning: s("W"), unit: "min" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`W = \frac{X_1^2 + X_2^2 + \dots + X_n^2}{2\,(X_1 + X_2 + \dots + X_n)}`}
        reads={m("gaps")}
        symbols={[W, { tex: "X_i", meaning: s("X"), unit: "min" }, { tex: "n", meaning: s("n") }]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`W = \frac{m}{2}\,(1 + s^2), \qquad s = \frac{\sigma}{m}`}
        reads={m("spread")}
        symbols={[
          W,
          { tex: "m", meaning: s("m"), unit: "min" },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "min" },
        ]}
      />
      <p>{m("chance")}</p>
      <p>{m("tokyo")}</p>
      <p>{m("seattle")}</p>
      <p>{m("elsewhere")}</p>
      <Neighbours />
    </>
  );
}

export function BuswaitComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.buswait.computed.${key}`);
  const s = (key: string) => t(`experiments.buswait.symbols.${key}`);
  return (
    <>
      <p>{c("gaps")}</p>
      <Equation
        tex={String.raw`\begin{gathered} X = m\,(1 - s - s \ln U), \quad s \le 1 \\[6pt] X = -\frac{m}{q} \ln U, \quad s > 1 \\[4pt] q = \frac{2}{1 + s^2} \end{gathered}`}
        reads={c("draw")}
        symbols={[
          { tex: "X", meaning: s("X"), unit: "min" },
          { tex: "m", meaning: s("m"), unit: "min" },
          { tex: "s", meaning: s("s") },
          { tex: "U", meaning: s("U") },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{c("people")}</p>
      <p>{c("long_run")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BuswaitTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.buswait.sweet.${key}`);
  return (
    <>
      <p>{w("long")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpreadChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("answer")}</p>
    </>
  );
}
