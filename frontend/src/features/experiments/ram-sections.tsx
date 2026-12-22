/**
 * The text below the ram's play: `RamModel`, `RamComputed`, `RamTrick`.
 *
 * Apart from `ram-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `ram-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Ram } from "./simulate/ram";
import { TrickView } from "./ram-views";

/** The rise with the waste valve open, and the speed it would level off at. */
function RiseEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ram.model.${key}`);
  const s = (key: string) => t(`experiments.ram.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`L\,\frac{\mathrm{d}V}{\mathrm{d}t} = g\,H_s - \frac{f\,L}{2\,D}\,V\,|V|`}
        reads={m("rise")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H_s", meaning: s("Hs"), unit: "m" },
          { tex: "f", meaning: s("f") },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`V_\infty = \sqrt{\frac{2\,g\,H_s\,D}{f\,L}}`}
        reads={m("top")}
        symbols={[{ tex: String.raw`V_\infty`, meaning: s("Vinf"), unit: "m/s" }]}
      />
      <p>{m("rise_numbers")}</p>
    </>
  );
}

/** The wave's speed, Joukowsky's rise and the steps the waves take off while the water is lifted. */
function WaveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ram.model.${key}`);
  const s = (key: string) => t(`experiments.ram.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`c = \frac{1}{\sqrt{\rho/K + D\,\rho/(e\,E)}}`}
        reads={m("wave")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "K", meaning: s("K"), unit: "Pa" },
          { tex: "e", meaning: s("e"), unit: "m" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
        ]}
      />
      <p>{m("wave_numbers")}</p>
      <Equation
        tex={String.raw`\Delta h = \frac{c\,V_c}{g}, \qquad H_{\max} = H_s + \frac{c\,V_c}{g}`}
        reads={m("hammer")}
        symbols={[
          { tex: String.raw`\Delta h`, meaning: s("dh"), unit: "m" },
          { tex: "V_c", meaning: s("Vc"), unit: "m/s" },
          { tex: String.raw`H_{\max}`, meaning: s("Hmax"), unit: "m" },
        ]}
      />
      <p>{m("hammer_numbers")}</p>
      <Equation
        tex={String.raw`\Delta V = \frac{g\,(H_d - H_s)}{c}, \qquad V_j = V_c - (2j + 1)\,\Delta V`}
        reads={m("steps")}
        symbols={[
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "m/s" },
          { tex: "H_d", meaning: s("Hd"), unit: "m" },
          { tex: "V_j", meaning: s("Vj"), unit: "m/s" },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("steps_numbers")}</p>
    </>
  );
}

/** What a beat lifts, and how well. */
function LiftEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ram.model.${key}`);
  const s = (key: string) => t(`experiments.ram.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`q = A\,\frac{2L}{c}\,\left(k\,V_c - k^2\,\Delta V\right) \;\approx\; \frac{A\,L\,V_c^2}{2\,g\,(H_d - H_s)}`}
        reads={m("lifted")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("lifted_numbers")}</p>
      <Equation
        tex={String.raw`\eta = \frac{q\,(H_d - H_s)}{Q\,H_s}, \qquad \eta = 1:\ \frac{q}{q + Q} = \frac{H_s}{H_d}`}
        reads={m("efficiency")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "Q", meaning: s("Q"), unit: "m³" },
        ]}
      />
      <p>{m("efficiency_numbers")}</p>
    </>
  );
}

export function RamModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ram.model.intro")}</p>
      <RiseEquations />
      <WaveEquations />
      <LiftEquations />
    </>
  );
}

export function RamComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ram.computed.${key}`);
  const s = (key: string) => t(`experiments.ram.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`V(t) = V_\infty \tanh\frac{g\,H_s\,t}{L\,V_\infty}, \qquad T_a = \frac{L\,V_\infty}{g\,H_s}\left(\operatorname{artanh}\frac{V_c}{V_\infty} + \arctan\frac{|u|}{V_\infty}\right)`}
        reads={c("motion")}
        symbols={[
          { tex: "T_a", meaning: s("Ta"), unit: "s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RamTrick({ ram }: { ram: Ram | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ram.sweet.trick")}</p>
      <p>{t("experiments.ram.sweet.numbers")}</p>
      {ram && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView ram={ram} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.ram.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
