/**
 * The text below the jump in the sink's play: `JumpModel`, `JumpComputed`, `JumpTrick`.
 *
 * Apart from `jump-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `jump-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./jump-views";
import { figures, type Sink } from "./simulate/jump";

/** The jet thinned by its fall, and Watson's film near the jet and beyond. */
function FilmEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.jump.model.${key}`);
  const s = (key: string) => t(`experiments.jump.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{U}{U_0} = B^{1/2},\quad \frac{a}{R_N} = B^{-1/4},\quad B = 1 + \frac{2gZ}{U_0^2} + \frac{2\sigma}{\rho U_0^2}\left(\frac{1}{R_N} - \frac{1}{a}\right),\quad U_0 = \frac{Q}{\pi R_N^2}`}
        reads={m("jet")}
        symbols={[
          { tex: "U, U_0", meaning: s("U"), unit: "m/s" },
          { tex: "a, R_N", meaning: s("a"), unit: "m" },
          { tex: "Z", meaning: s("Z"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "B", meaning: s("B") },
        ]}
      />
      <p>{m("jet_numbers")}</p>
      <p>{m("film_intro")}</p>
      <Equation
        tex={String.raw`\delta = \sqrt{\frac{\sqrt{3}\,c^3\,\nu\,r}{(\pi - c\sqrt{3})\,U}},\qquad h = \frac{a^2}{2r} + \left(1 - \frac{2\pi}{3\sqrt{3}\,c^2}\right)\delta \qquad (r \le r_0)`}
        reads={m("layer")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U_s = \frac{27\,c^2 Q^2}{8\pi^4\,\nu\,(r^3 + l^3)},\quad h = \frac{2\pi^2\,\nu\,(r^3 + l^3)}{3\sqrt{3}\,Q\,r},\quad r_0 = 0.3156\,\sqrt[3]{\frac{Q a^2}{\nu}},\quad l = 0.5673\,\sqrt[3]{\frac{Q a^2}{\nu}}`}
        reads={m("similar")}
        symbols={[
          { tex: "U_s", meaning: s("Us"), unit: "m/s" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "r_0", meaning: s("r0"), unit: "m" },
        ]}
      />
      <p>{m("film_numbers")}</p>
    </>
  );
}

/** The ring where the film's momentum meets the deep water's push; Froude and Bélanger. */
function JumpEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.jump.model.${key}`);
  const s = (key: string) => t(`experiments.jump.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\int_0^h u^2\,\mathrm{d}z = \frac{g H^2}{2} + \frac{Q^2}{4\pi^2 R^2 H} + \frac{\sigma H}{\rho R},\qquad \int_0^h u^2\,\mathrm{d}z = \frac{2}{3c}\,U_s^2\,h`}
        reads={m("balance")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("balance_numbers")}</p>
      <Equation
        tex={String.raw`Fr = \frac{\bar u}{\sqrt{g h}},\quad \bar u = \frac{Q}{2\pi r h},\qquad \frac{h_2}{h_1} = \frac{\sqrt{1 + 8\,Fr_1^2} - 1}{2}`}
        reads={m("froude")}
        symbols={[
          { tex: "Fr, Fr_1", meaning: s("Fr") },
          { tex: String.raw`\bar u`, meaning: s("ubar"), unit: "m/s" },
          { tex: "h_1, h_2", meaning: s("h12"), unit: "m" },
        ]}
      />
      <p>{m("froude_numbers")}</p>
    </>
  );
}

/** Which force sets the radius: the dispute, Bhagat et al.'s formula, the soap. */
function Dispute() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.jump.model.${key}`);
  const s = (key: string) => t(`experiments.jump.symbols.${key}`);
  return (
    <>
      <p>{m("dispute")}</p>
      <Equation
        tex={String.raw`R = 0.2705\,R_{ST}\left(\sqrt{Q_*^{-2} + 2Q_*^{-1}} - Q_*^{-1}\right)^{1/4},\quad R_{ST} = \frac{Q^{3/4}\rho^{1/4}}{\nu^{1/4}\sigma^{1/4}},\quad Q_* = \frac{Q\,\nu\,\rho^2 g}{5.78\,\sigma^2},\qquad H = \sqrt{\frac{2\sigma}{\rho g}}`}
        reads={m("bhagat")}
        symbols={[
          { tex: "R_{ST}", meaning: s("RST"), unit: "m" },
          { tex: "Q_*", meaning: s("Qstar") },
        ]}
      />
      <p>{m("bhagat_numbers")}</p>
      <p>{m("soap")}</p>
    </>
  );
}

export function JumpModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.jump.model.intro")}</p>
      <FilmEquations />
      <JumpEquations />
      <Dispute />
    </>
  );
}

export function JumpComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.jump.computed.${key}`);
  const s = (key: string) => t(`experiments.jump.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`u\,\frac{\partial u}{\partial r} + w\,\frac{\partial u}{\partial z} = \nu\,\frac{\partial^2 u}{\partial z^2},\ u = U_s(r)\,f\!\left(\tfrac{z}{h}\right) \Rightarrow f'' = -\lambda f^2,\ f(0) = 0,\ f'(1) = 0 \Rightarrow f' = c\sqrt{1 - f^3},\ c = \int_0^1 \frac{\mathrm{d}f}{\sqrt{1 - f^3}}`}
        reads={c("profile")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{c("profile_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function JumpTrick({ sink }: { sink: Sink | null }) {
  const { t } = useTranslation();
  const shown = useMemo(() => (sink ? figures(sink) : null), [sink]);
  return (
    <>
      <p>{t("experiments.jump.sweet.trick")}</p>
      <p>{t("experiments.jump.sweet.numbers")}</p>
      {sink && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView sink={sink} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{t("experiments.jump.trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
