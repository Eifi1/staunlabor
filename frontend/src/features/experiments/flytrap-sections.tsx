/**
 * The text below the play on the trap that counts to two: `FlytrapModel`, `FlytrapComputed`, `FlytrapTrick`. The page holds the state
 * and the play, `flytrap-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShapeView } from "./flytrap-views";
import { hopelessGapS, longestGapS } from "./simulate/flytrap";

const NBSP = "\u00a0";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.flytrap.${part}.${key}`);
}

/** The charge the touches leave, and how far apart they may lie. */
function CountingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const signal = { tex: "Q_s", meaning: s("Qs"), unit: "µC" };
  const fades = { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" };
  return (
    <>
      <Equation
        tex={String.raw`Q(t) = \sum_i Q_s\,e^{-(t - t_i)/\tau}`}
        reads={m("charge")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "µC" },
          signal,
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t_i", meaning: s("ti"), unit: "s" },
          fades,
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T_2 &= \tau\,\ln\frac{Q_s}{Q_c - Q_s} \\[4pt] T_\infty &= \tau\,\ln\frac{Q_c}{Q_c - Q_s} \end{aligned}`}
        reads={m("window")}
        symbols={[
          { tex: "T_2", meaning: s("T2"), unit: "s" },
          { tex: String.raw`T_\infty`, meaning: s("Tinf"), unit: "s" },
          fades,
          signal,
          { tex: "Q_c", meaning: s("Qc"), unit: "µC" },
        ]}
      />
    </>
  );
}

/** What each shape of the leaf costs, and how dear stretching is. */
function LeafEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const alpha = { tex: String.raw`\alpha`, meaning: s("alpha") };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} U ={} & (K_x - K_n)^2 + (K_y - 1)^2 \\ & + \alpha\,(K_x K_y - 1)^2 \end{aligned}`}
        reads={m("energy")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "K_x", meaning: s("Kx") },
          { tex: "K_y", meaning: s("Ky") },
          { tex: "K_n", meaning: s("Kn") },
          alpha,
        ]}
      />
      <Equation
        tex={String.raw`\alpha = \frac{L^4\,\kappa^2}{h^2}`}
        reads={m("alpha")}
        symbols={[
          alpha,
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["nerve", "to_nerve"],
    ["dose", "to_dose"],
    ["buckling", "to_buckling"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function FlytrapModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("signal")}</p>
      <CountingEquations />
      <p>{m("reports")}</p>
      <p>{m("leaf")}</p>
      <LeafEquations />
      <p>{m("two_shapes")}</p>
      <p>{m("real_count")}</p>
      <p>{m("real_leaf")}</p>
      <Neighbours />
    </>
  );
}

export function FlytrapComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot K_x &= -\frac{2}{A\,t_P}\,\frac{\partial U}{\partial K_x} \\[4pt] \dot K_y &= -\frac{2}{A\,t_P}\,\frac{\partial U}{\partial K_y} \\[4pt] K_n &= 1 - 3\,\bigl(1 - e^{-0.05\,t/t_P}\bigr) \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\dot K_x,\ \dot K_y`, meaning: s("Kdot"), unit: "1/s" },
          { tex: "U", meaning: s("U") },
          { tex: "K_n", meaning: s("Kn") },
          { tex: "A", meaning: s("A") },
          { tex: "t_P", meaning: s("tP"), unit: "s" },
          { tex: "t", meaning: s("t_shut"), unit: "s" },
        ]}
      />
      <p>{c("fit")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** How far apart touches may lie, for two of them, three, more and any number. */
function SpacingTable() {
  const w = useWords("sweet");
  const locale = useLocale();
  const rows = useMemo(
    () => [
      ...[2, 3, 4, 5].map((count): [string, number] => [String(count), longestGapS(count)]),
      ["any", hopelessGapS()] as [string, number],
    ],
    [],
  );
  return (
    <table className="mx-auto text-sm">
      <thead>
        <tr>
          <th scope="col" className="px-3 py-1 text-left font-medium">
            {w("touches")}
          </th>
          <th scope="col" className="px-3 py-1 text-right font-medium">
            {w("apart")}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([count, gap]) => (
          <tr key={count} className="border-t border-subtle">
            <td className="px-3 py-1">{count === "any" ? w("any") : count}</td>
            <td className="px-3 py-1 text-right tabular-nums">{`${formatNumber(gap, 1, locale)}${NBSP}s`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FlytrapTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <SpacingTable />
      <p>{w("why")}</p>
      <p>{w("flip")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <ShapeView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("on")}</p>
    </>
  );
}
