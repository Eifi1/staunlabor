/**
 * The text below the play on the crowd at a door: `ExitcrowdModel`, `ExitcrowdComputed`, `ExitcrowdTrick`. The page holds the state and
 * the play, `exitcrowd-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { PaceChart, PillarChart } from "./exitcrowd-views";
import {
  drillS,
  GAPS,
  PACE_TIMES_S,
  PACES,
  PILLAR_TIMES_S,
  RUSH_M_S,
  survey,
  type Drill,
  type Survey,
} from "./simulate/exitcrowd";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.exitcrowd.${part}.${key}`, values);
}

/** The step's formula, how a person gets along, and what two do to each other. */
function ForceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const radii = { tex: "r", meaning: s("r"), unit: "m" };
  const apart = { tex: "d", meaning: s("d"), unit: "m" };
  return (
    <>
      <Equation
        tex={String.raw`m\,\dot{\vec v} = m\,\frac{v_0\,\vec e - \vec v}{\tau} + \sum \vec f`}
        reads={m("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\dot{\vec v}`, meaning: s("dv"), unit: "m/s²" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\vec e`, meaning: s("e") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\vec f`, meaning: s("f"), unit: "N" },
        ]}
      />
      <p>{m("two")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f_n &= A\,e^{(r-d)/B} + k\,(r-d) \\ f_t &= \kappa\,(r-d)\,\Delta v \end{aligned}`}
        reads={m("pair")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "N" },
          { tex: "f_t", meaning: s("ft"), unit: "N" },
          radii,
          apart,
          { tex: "A", meaning: s("A"), unit: "N" },
          { tex: "B", meaning: s("B"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "kg/(m·s)" },
          { tex: String.raw`\Delta v`, meaning: s("slip"), unit: "m/s" },
        ]}
      />
    </>
  );
}

export function ExitcrowdModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const link = (key: "silo" | "queue" | "jam") => (
    <p>
      {m(`${key}_link`)} <TextLink href={exhibitEntry(key).path}>{t(`experiments.exhibits.${key}.title`)}</TextLink>
    </p>
  );
  return (
    <>
      <p>{m("intro")}</p>
      <ForceEquations />
      <p>{m("touch")}</p>
      <Equation
        tex={String.raw`n = \frac{A\,\tau}{m\,v_0}`}
        reads={m("row")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "A", meaning: s("A"), unit: "N" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{m("wedge")}</p>
      {link("silo")}
      {link("queue")}
      {link("jam")}
    </>
  );
}

export function ExitcrowdComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \vec v &\leftarrow \vec v + \dot{\vec v}\,\Delta t \\ \vec x &\leftarrow \vec x + \vec v\,\Delta t \end{aligned}`}
        reads={c("euler")}
        symbols={[
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\dot{\vec v}`, meaning: s("dv"), unit: "m/s²" },
          { tex: String.raw`\vec x`, meaning: s("x"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
        ]}
      />
      <p>{c("own")}</p>
      <p>{c("chaos")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ExitcrowdTrick() {
  const w = useWords("sweet");
  const locale = useLocale();
  const s = (v: number | null | undefined) => formatNumber(v ?? 0, 0, locale);
  const mean = (found: Survey) => s(found.mean_s);
  const paces = (pace: (typeof PACES)[number]) => mean(survey(PACE_TIMES_S[PACES.indexOf(pace)]));
  const middle = (gap: (typeof GAPS)[number]) => survey(PILLAR_TIMES_S.middle[GAPS.indexOf(gap)]);
  const drill = (way: Drill) => {
    const [seconds, half] = drillS(way);
    return { [way]: s(seconds), [`${way}_half`]: s(half) };
  };
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("paces", { slow: paces(1), best: paces(2), fast: paces(5) })}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <PaceChart />
        <figcaption className="text-center text-caption text-muted">{w("paces_caption")}</figcaption>
      </figure>
      <p>{w("drill", { ...drill("calm"), ...drill("pushing") })}</p>
      <p>
        {w("pillar", {
          free: paces(RUSH_M_S),
          near: mean(middle(0.8)),
          far: mean(middle(1)),
          through: s(middle(1).out),
        })}
      </p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <PillarChart />
        <figcaption className="text-center text-caption text-muted">{w("pillars_caption")}</figcaption>
      </figure>
      <p>{w("soldiers")}</p>
    </>
  );
}
