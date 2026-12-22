/**
 * The text below the Game of Life's field: `ConwayModel`, `ConwayComputed`, `ConwayTrick`.
 *
 * Apart from `conway-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `conway-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { GliderStrip, TrickKey, TrickView } from "./conway-views";
import { trick } from "./simulate/conway";

/** The generation a curve last changed at: where the R-pentomino's count stops, the trick's dashed line. */
function lastChange(counts: readonly number[]): number {
  let last = 0;
  counts.forEach((n, i) => {
    if (i > 0 && n !== counts[i - 1]) last = i;
  });
  return last;
}

/** The rule, and the speed nothing outruns. */
function RuleEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.conway.model.${key}`);
  const s = (key: string) => t(`experiments.conway.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`s_{t+1}(x) = \big[N_t(x) = 3\big] \lor \Big(\big[s_t(x) = 1\big] \land \big[N_t(x) = 2\big]\Big), \qquad N_t(x) = \sum_{y \in U(x)} s_t(y)`}
        reads={m("rule")}
        symbols={[
          { tex: String.raw`s_t(x)`, meaning: s("s") },
          { tex: String.raw`[\,\cdot\,]`, meaning: s("iverson") },
          { tex: String.raw`N_t(x)`, meaning: s("N") },
          { tex: "U(x)", meaning: s("U") },
          { tex: "t", meaning: s("t") },
        ]}
      />
      <p>{m("rule_numbers")}</p>
      <Equation
        tex={String.raw`v = \frac{d}{p}\, c, \qquad v_G = \frac{1}{4}\, c`}
        reads={m("light")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: s("unit_speed") },
          { tex: "d", meaning: s("d"), unit: s("unit_cells") },
          { tex: "p", meaning: s("p"), unit: s("unit_generations") },
          { tex: "c", meaning: s("c"), unit: s("unit_speed") },
          { tex: "v_G", meaning: s("vG"), unit: s("unit_speed") },
        ]}
      />
      <p>{m("light_numbers")}</p>
    </>
  );
}

/** Growth without end on the plane, cycles on the torus, the density soups settle at. */
function FateEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.conway.model.${key}`);
  const s = (key: string) => t(`experiments.conway.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N(t + 30) = N(t) + 5`}
        reads={m("gun")}
        symbols={[{ tex: "N(t)", meaning: s("Nt"), unit: s("unit_cells") }]}
      />
      <p>{m("gun_numbers")}</p>
      <Equation
        tex={String.raw`Z = 2^{W \cdot H} = 2^{112 \cdot 56} = 2^{6272} \approx 10^{1888}`}
        reads={m("torus")}
        symbols={[
          { tex: "Z", meaning: s("Z") },
          { tex: "W, H", meaning: s("WH"), unit: s("unit_cells") },
        ]}
      />
      <p>{m("torus_numbers")}</p>
      <Equation
        tex={String.raw`\rho = \frac{N}{W \cdot H} \ \longrightarrow\ \rho^{*} = 0.02872`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "N", meaning: s("Nt"), unit: s("unit_cells") },
          { tex: String.raw`\rho^{*}`, meaning: s("rhostar") },
        ]}
      />
      <p>{m("density_numbers")}</p>
    </>
  );
}

export function ConwayModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.conway.model.intro")}</p>
      <RuleEquations />
      <FateEquations />
      <p>{t("experiments.conway.model.universal")}</p>
    </>
  );
}

export function ConwayComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.conway.computed.${key}`);
  const s = (key: string) => t(`experiments.conway.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`N_t = \sum_{(i,\,j) \ne (0,\,0)} \sigma_{i,j}\, s_t, \qquad i, j \in \{-1, 0, 1\}`}
        reads={c("sum")}
        symbols={[
          { tex: String.raw`\sigma_{i,j}\, s_t`, meaning: s("sigma") },
          { tex: "i, j", meaning: s("ij"), unit: s("unit_cells") },
        ]}
      />
      <p>{c("verdict")}</p>
      <Equation
        tex={String.raw`N(t + p) = N(t) \quad \forall\, t \in [t_0,\ g - p], \qquad p \le 30, \quad g - t_0 \ge 120`}
        reads={c("settled")}
        symbols={[
          { tex: "t_0", meaning: s("t0"), unit: s("unit_generations") },
          { tex: "g", meaning: s("g"), unit: s("unit_generations") },
          { tex: "p", meaning: s("p"), unit: s("unit_generations") },
        ]}
      />
      <p>{c("verdict_numbers")}</p>
      <p>{c("soup")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ConwayTrick() {
  const { t } = useTranslation();
  const [pentomino, gun] = useMemo(() => trick(), []);
  return (
    <>
      <p>{t("experiments.conway.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <GliderStrip />
        <figcaption className="text-center text-caption text-muted">{t("experiments.conway.trick.glider")}</figcaption>
      </figure>
      <p>{t("experiments.conway.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView pentomino={pentomino} gun={gun} settles={lastChange(pentomino)} />
        <TrickKey />
        <figcaption className="text-center text-caption text-muted">{t("experiments.conway.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
