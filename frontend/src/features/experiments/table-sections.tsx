/**
 * The text below the wobbling table's play: `TableModel`, `TableComputed`, `TableTrick`.
 *
 * Apart from `table-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `table-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { partnerDeg, type Ground, type Table } from "./simulate/table";
import { TrickChart } from "./table-views";

const useText = () => {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.table.model.${key}`),
    c: (key: string) => t(`experiments.table.computed.${key}`),
    s: (key: string) => t(`experiments.table.symbols.${key}`),
  };
};

/** The construction: the diagonal on the ground, the tilt to equal hovering. */
function ConstructionEquations() {
  const { m, s } = useText();
  return (
    <>
      <Equation
        tex={String.raw`4t^2 + \bigl(g(t\,\mathbf{u}) - g(-t\,\mathbf{u})\bigr)^2 = 4R^2, \qquad \mathbf{u} = (\cos\gamma,\ \sin\gamma)`}
        reads={m("diagonal")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: String.raw`\mathbf{u}`, meaning: s("u") },
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
        ]}
      />
      <p>{m("tilt_intro")}</p>
      <Equation
        tex={String.raw`\mathbf{B} = \mathbf{O} + R\,\bigl(\cos\beta\,\mathbf{e}_1 + \sin\beta\,(\cos\theta\,\mathbf{e}_2 - \sin\theta\,\mathbf{e}_3)\bigr), \quad \mathbf{D} = 2\mathbf{O} - \mathbf{B}, \quad z_B - g(\mathbf{B}) = z_D - g(\mathbf{D}) = h`}
        reads={m("tilt")}
        symbols={[
          { tex: String.raw`\mathbf{B}, \mathbf{D}`, meaning: s("BD"), unit: "m" },
          { tex: String.raw`\mathbf{O}`, meaning: s("O"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\mathbf{e}_1, \mathbf{e}_2, \mathbf{e}_3`, meaning: s("e") },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** Why it stands somewhere: the quarter turn and the intermediate value theorem; resting on three. */
function TurnEquations() {
  const { m, s } = useText();
  return (
    <>
      <p>{m("quarter_intro")}</p>
      <Equation
        tex={String.raw`h(\gamma') = -h(\gamma) \quad\Rightarrow\quad \exists\,\gamma^* \in [\gamma, \gamma']:\ h(\gamma^*) = 0`}
        reads={m("quarter")}
        symbols={[
          { tex: String.raw`\gamma'`, meaning: s("gamma_q"), unit: "°" },
          { tex: String.raw`\gamma^*`, meaning: s("gamma_s"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("three_intro")}</p>
      <Equation
        tex={String.raw`s \approx 2\,|h|`}
        reads={m("three")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }]}
      />
      <p>{m("three_numbers")}</p>
    </>
  );
}

/** Where the theorem holds: the ground's steepness and the legs; the grounds the page offers. */
function GroundEquations() {
  const { m, s } = useText();
  return (
    <>
      <p>{m("limit_intro")}</p>
      <Equation
        tex={String.raw`|g(P) - g(Q)| \le \tfrac{1}{\sqrt{2}}\,|PQ| \ \ (35.26^\circ), \qquad \ell \ge \tfrac{a}{2}`}
        reads={m("limit")}
        symbols={[
          { tex: "P, Q", meaning: s("PQ") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("grounds_intro")}</p>
      <Equation
        tex={String.raw`g(\mathbf{x}) = \sum_{j=1}^{6} a_j \cos(\mathbf{k}_j\cdot\mathbf{x} + \varphi_j), \qquad \sum_{j=1}^{6} a_j\,|\mathbf{k}_j| = \tan S`}
        reads={m("terrace")}
        symbols={[
          { tex: "a_j", meaning: s("aj"), unit: "m" },
          { tex: String.raw`\mathbf{k}_j`, meaning: s("kj"), unit: "1/m" },
          { tex: String.raw`\varphi_j`, meaning: s("phi") },
          { tex: "S", meaning: s("S"), unit: "°" },
        ]}
      />
      <p>{m("grounds_numbers")}</p>
      <p>{m("long")}</p>
    </>
  );
}

export function TableModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.table.model.intro")}</p>
      <ConstructionEquations />
      <TurnEquations />
      <GroundEquations />
    </>
  );
}

export function TableComputed() {
  const { c, s } = useText();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m = \tfrac{1}{2}(l + r): \quad [l, r] \to \begin{cases} [m, r], & \operatorname{sign} f(m) = \operatorname{sign} f(l) \\ [l, m], & \operatorname{sign} f(m) \ne \operatorname{sign} f(l) \end{cases}`}
        reads={c("halving")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "l, r", meaning: s("lr") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TableTrick({ ground, table, tiles }: { ground: Ground | null; table: Table | null; tiles: Ground }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.table.sweet.trick")}</p>
      <p>{t("experiments.table.sweet.numbers")}</p>
      {ground && table && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart ground={ground} table={table} tiles={tiles} quarterDeg={partnerDeg(ground, table, 0)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.table.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
