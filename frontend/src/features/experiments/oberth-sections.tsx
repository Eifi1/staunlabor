/**
 * The text below the play of the push deep down: `OberthModel`, `OberthComputed`, `OberthTrick`.
 *
 * Apart from `oberth-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `oberth-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { EnergyChart } from "./oberth-views";
import type { Setup } from "./simulate/oberth";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.oberth.${part}.${key}`);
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

export function OberthModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{2\,GM}{r}}`}
        reads={m("fall")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta E &= \tfrac12\,(v + \Delta v)^2 - \tfrac12\,v^2 \\ &= v\,\Delta v + \tfrac12\,\Delta v^2 \end{aligned}`}
        reads={m("gain")}
        symbols={[
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J/kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
        ]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`v_\infty = \sqrt{\Delta v^2 + 2\,v\,\Delta v}`}
        reads={m("far")}
        symbols={[
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("jupiter")}</p>
      <Neighbour says={m("slingshot_link")} to="slingshot" />
      <Neighbour says={m("staging_link")} to="staging" />
    </>
  );
}

export function OberthComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} t = \sqrt{\frac{2\,q^3}{GM}}\left(D + \tfrac13 D^3\right) \\ r = q\,(1 + D^2) \end{gathered}`}
        reads={c("barker")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "q", meaning: s("q"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "D", meaning: s("D") },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} e \sinh H - H = \sqrt{\frac{GM}{a^3}}\;\tau \\ r = a\,(e \cosh H - 1), \quad a = \frac{GM}{v_\infty^2} \end{gathered}`}
        reads={c("hyperbola")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: "e", meaning: s("e") },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`v_\infty`, meaning: s("vinf"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m = e^{\Delta v/u} - 1 \\ \tfrac12\,m\,u^2 = \Delta E + E_\text{gas} \end{gathered}`}
        reads={c("fuel")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J/kg" },
          { tex: String.raw`E_\text{gas}`, meaning: s("Egas"), unit: "J/kg" },
        ]}
      />
      <p>{c("constants")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OberthTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("question")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EnergyChart setup={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("gas")}</p>
      <p>{w("limits")}</p>
    </>
  );
}
