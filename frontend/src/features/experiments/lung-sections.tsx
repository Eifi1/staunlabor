/**
 * The text below the play of half a tennis court in the chest: `LungModel`,
 * `LungComputed`, `LungTrick`.
 *
 * Apart from `lung-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lung-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./lung-views";
import type { Lung } from "./simulate/lung";

/** The ends' walls, and what tubes and air grow by from one generation to the next. */
function SurfaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lung.model.${key}`);
  const s = (key: string) => t(`experiments.lung.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S = N\,\pi d^2 = \sqrt[3]{36\pi}\;V^{2/3}\,N^{1/3}`}
        reads={m("balls")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "N", meaning: s("N") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <p>{m("balls_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("tubes_intro")}</p>
      <Equation
        tex={String.raw`n_z = 2^z, \qquad d_z = d_0\,h^z, \qquad l_z = 3\,d_z`}
        reads={m("tubes")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "n_z", meaning: s("nz") },
          { tex: "d_z", meaning: s("dz"), unit: "cm" },
          { tex: "h", meaning: s("h") },
          { tex: "l_z", meaning: s("lz"), unit: "cm" },
        ]}
      />
    </>
  );
}

/** The cheapest shrink factor, by what a tube costs. */
function CostEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lung.model.${key}`);
  const s = (key: string) => t(`experiments.lung.symbols.${key}`);
  return (
    <>
      <p>{m("cost_intro")}</p>
      <Equation
        tex={String.raw`P = a\,\frac{Q^2}{r^4} + b\,r^2 \ \Rightarrow\ Q \propto r^3`}
        reads={m("cost")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W/m" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "Pa·s" },
          { tex: "b", meaning: s("b"), unit: "W/m³" },
        ]}
      />
      <Equation
        tex={String.raw`r^3 = 2\,(h r)^3 \ \Rightarrow\ h = \sqrt[3]{\tfrac12} = 0.794`}
        reads={m("half")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "h", meaning: s("h") },
        ]}
      />
      <p>{m("cost_numbers")}</p>
    </>
  );
}

/** How the air slows, and where oxygen is faster by itself. */
function SpeedEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lung.model.${key}`);
  const s = (key: string) => t(`experiments.lung.symbols.${key}`);
  return (
    <>
      <p>{m("speed_intro")}</p>
      <Equation
        tex={String.raw`u_z = \frac{Q}{n_z\,\pi d_z^2/4}, \qquad \mathrm{Pe}_z = \frac{l_z\,u_z}{D}`}
        reads={m("speed")}
        symbols={[
          { tex: "u_z", meaning: s("uz"), unit: "cm/s" },
          { tex: "Q", meaning: s("Q"), unit: "cm³/s" },
          { tex: String.raw`\mathrm{Pe}_z`, meaning: s("Pe") },
          { tex: "l_z", meaning: s("lz"), unit: "cm" },
          { tex: "D", meaning: s("D"), unit: "cm²/s" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
    </>
  );
}

export function LungModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lung.model.intro")}</p>
      <SurfaceEquations />
      <CostEquations />
      <SpeedEquations />
    </>
  );
}

export function LungComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lung.computed.${key}`);
  const s = (key: string) => t(`experiments.lung.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{S_{z+1}}{S_z} = 2h^2, \qquad \frac{V_{z+1}}{V_z} = 2h^3`}
        reads={c("ratio")}
        symbols={[
          { tex: "S_z", meaning: s("Sz"), unit: "cm²" },
          { tex: "V_z", meaning: s("Vz"), unit: "cm³" },
          { tex: "h", meaning: s("h") },
        ]}
      />
      <p>{c("table")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LungTrick({ lung }: { lung: Lung | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.lung.sweet.trick")}</p>
      <p>{t("experiments.lung.sweet.numbers")}</p>
      {lung && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView lung={lung} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.lung.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
