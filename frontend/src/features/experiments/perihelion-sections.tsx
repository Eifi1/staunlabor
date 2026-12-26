/**
 * The text below the play of Mercury's turning orbit: `PerihelionModel`, `PerihelionComputed`, `PerihelionTrick`.
 *
 * Apart from `perihelion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `perihelion-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PullChart } from "./perihelion-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.perihelion.${part}.${key}`);
}

/** A sentence that leads to a neighbour, and the way there. */
function Neighbour({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function PerihelionModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} r = \frac{p}{1 + e\cos(\varphi - \varpi)} \\ p = a\,(1 - e^2) \end{gathered}`}
        reads={m("ellipse")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("e") },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\varpi`, meaning: s("varpi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta &= \frac1e \oint \Big[{-P}\cos\nu \\ &\quad + Q\left(1 + \frac rp\right)\sin\nu \Big]\, d\nu \end{aligned}`}
        reads={m("turning")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "rad" },
          { tex: "P", meaning: s("P") },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "rad" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("planets")}</p>
      <p>{m("search")}</p>
      <Neighbour says={m("neptune_link")} to="neptune" />
      <Equation
        tex={String.raw`\frac{d^2u}{d\varphi^2} + u = \frac1p + \frac{3\,GM}{c^2}\,u^2`}
        reads={m("relativity")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "1/m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta_\mathrm{E} = \frac{6\pi\,GM}{c^2\,a\,(1 - e^2)}`}
        reads={m("einstein")}
        symbols={[
          { tex: String.raw`\Delta_\mathrm{E}`, meaning: s("deltaE"), unit: "rad" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("small")}</p>
    </>
  );
}

export function PerihelionComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("rings")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \dot\varpi = \frac{\Delta_1 + \Delta_2 + \dots + \Delta_\mathrm{E}}{T} \\ T = 2\pi\sqrt{\frac{a^3}{GM}} \end{gathered}`}
        reads={c("sum")}
        symbols={[
          { tex: String.raw`\dot\varpi`, meaning: s("rate"), unit: "rad/s" },
          { tex: String.raw`\Delta_1, \Delta_2`, meaning: s("deltas"), unit: "rad" },
          { tex: String.raw`\Delta_\mathrm{E}`, meaning: s("deltaE"), unit: "rad" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
        ]}
      />
      <p>{c("vulcan")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
      <p>{c("drawing")}</p>
      <Neighbour says={c("areas_link")} to="areas" />
    </>
  );
}

export function PerihelionTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("change")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PullChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("both")}</p>
    </>
  );
}
