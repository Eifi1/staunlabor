/**
 * The text below the stone's play: `StoneModel`, `StoneComputed`, `StoneTrick`.
 *
 * Apart from `stone-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `stone-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Stone } from "./simulate/stone";
import { TrickView } from "./stone-views";

/** The pressure under the foot, what it carries and what first lifts it. */
function CarryEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stone.model.${key}`);
  const s = (key: string) => t(`experiments.stone.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`p(r) = p_r \ \ (r \le r_i), \qquad p(r) = p_r\,\frac{\ln(R/r)}{\ln(R/r_i)} \ \ (r_i \le r \le R)`}
        reads={m("profile")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_r", meaning: s("pr"), unit: "Pa" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "r_i", meaning: s("ri"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`W = M\,g = \frac{\pi\,p_r\,(R^2 - r_i^2)}{2\,\ln(R/r_i)}`}
        reads={m("load")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("load_numbers")}</p>
      <Equation
        tex={String.raw`p_{\text{lift}}\,\pi\,r_i^2 = W`}
        reads={m("lift")}
        symbols={[{ tex: String.raw`p_{\text{lift}}`, meaning: s("plift"), unit: "Pa" }]}
      />
      <p>{m("lift_numbers")}</p>
    </>
  );
}

/** The film the pump keeps and its power; the film's drag; stone on stone. */
function FilmEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.stone.model.${key}`);
  const s = (key: string) => t(`experiments.stone.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`Q = \frac{\pi\,h^3\,p_r}{6\,\eta\,\ln(R/r_i)} \ \Rightarrow\ h = \left(\frac{6\,\eta\,Q\,\ln(R/r_i)}{\pi\,p_r}\right)^{1/3}`}
        reads={m("film")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
        ]}
      />
      <p>{m("film_numbers")}</p>
      <Equation tex={String.raw`P = p_r\,Q`} reads={m("pump")} symbols={[{ tex: "P", meaning: s("P"), unit: "W" }]} />
      <p>{m("pump_numbers")}</p>
      <Equation
        tex={String.raw`T = \frac{\pi\,\eta\,(R^4 - r_i^4)}{2\,h}\,\omega = c\,\omega`}
        reads={m("drag")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N·m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "c", meaning: s("c"), unit: "N·m·s" },
        ]}
      />
      <p>{m("drag_numbers")}</p>
      <Equation
        tex={String.raw`M_f = \tfrac{2}{3}\,f\,W\,\frac{R^3 - r_i^3}{R^2 - r_i^2}`}
        reads={m("dry")}
        symbols={[
          { tex: "M_f", meaning: s("Mf"), unit: "N·m" },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <p>{m("dry_numbers")}</p>
    </>
  );
}

export function StoneModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.stone.model.intro")}</p>
      <CarryEquations />
      <FilmEquations />
    </>
  );
}

export function StoneComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.stone.computed.${key}`);
  const s = (key: string) => t(`experiments.stone.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = F\,R - c\,\omega, \quad I = \tfrac{1}{2}\,M\,R^2 \ \Rightarrow\ \omega(t) = \omega_\infty + (\omega_0 - \omega_\infty)\,e^{-t/\tau}, \quad \omega_\infty = \frac{F\,R}{c}, \ \ \tau = \frac{I}{c}`}
        reads={c("motion")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\omega_0, \omega_\infty`, meaning: s("omegas"), unit: "rad/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StoneTrick({ stone }: { stone: Stone | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.stone.sweet.trick")}</p>
      <p>{t("experiments.stone.sweet.numbers")}</p>
      {stone && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView stone={stone} shown={figures(stone)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.stone.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
