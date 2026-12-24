/**
 * The text below the play of balls that order themselves: `PackingModel`,
 * `PackingComputed`, `PackingTrick`.
 *
 * Apart from `packing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `packing-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { StacksView } from "./packing-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.packing.${part}.${key}`);
}

/** The plane: the hexagon a circle fills, and the rows' direction read off the neighbours. */
function PlaneEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\eta = \frac{\tfrac{\pi}{4}\,d^2}{\tfrac{\sqrt{3}}{2}\,d^2} = \frac{\pi}{2\sqrt{3}} \approx 0.907`}
        reads={m("rows")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("squares")}</p>
      <Equation
        tex={String.raw`\psi = \frac{1}{n}\sum_{j=1}^{n} e^{6 i\,\theta_j}`}
        reads={m("psi")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\theta_j`, meaning: s("theta"), unit: "rad" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("grains")}</p>
    </>
  );
}

/** Space: the cube of four balls, and the metals' density from it. */
function SpaceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\eta_3 = \frac{4\cdot\tfrac{4}{3}\pi r^3}{\left(2\sqrt{2}\,r\right)^3} = \frac{\pi}{3\sqrt{2}} \approx 0.7405`}
        reads={m("space")}
        symbols={[
          { tex: String.raw`\eta_3`, meaning: s("eta3") },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("kepler")}</p>
      <Equation
        tex={String.raw`\rho = \frac{4\,m}{a^3}`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "g/cm³" },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "a", meaning: s("a"), unit: "cm" },
        ]}
      />
      <p>{m("metals")}</p>
      <p>{m("atoms")}</p>
    </>
  );
}

export function PackingModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PlaneEquations />
      <SpaceEquations />
    </>
  );
}

export function PackingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`P = e^{-h/A}`}
        reads={c("chance")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "h", meaning: s("h") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{c("history")}</p>
      <p>{c("steps")}</p>
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
      <p>{c("steel")}</p>
    </>
  );
}

export function PackingTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StacksView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.packing.stacks.caption")}
        </figcaption>
      </figure>
      <p>{w("slow")}</p>
      <p>{w("gap")}</p>
    </>
  );
}
