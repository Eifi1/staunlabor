/**
 * The text below music through the bone's play: `BoneModel`, `BoneComputed`, `BoneTrick`.
 *
 * Apart from `bone-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `bone-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bone-views";

/** The rod's end in the air: the simple source, its level and its power. */
function AirEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bone.model.${key}`);
  const s = (key: string) => t(`experiments.bone.symbols.${key}`);
  return (
    <>
      <p>{m("air_intro")}</p>
      <Equation
        tex={String.raw`p = \frac{\omega\,\rho_0\,U}{4\pi\,r}, \qquad U = \pi a^2\,v, \qquad v = \frac{\omega\,d}{\sqrt{2}}`}
        reads={m("source")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\rho_0`, meaning: s("rho0"), unit: "kg/m³" },
          { tex: "U", meaning: s("U"), unit: "m³/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`L_p = 20\log_{10}\frac{p}{20\ \mu\text{Pa}}, \qquad \Delta L_{\text{air}} = L_p - T_f(f)`}
        reads={m("air_level")}
        symbols={[
          { tex: "L_p", meaning: s("Lp"), unit: "dB" },
          { tex: String.raw`T_f`, meaning: s("Tf"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\Delta L`, meaning: s("dL"), unit: "dB" },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <Equation
        tex={String.raw`W = \frac{\rho_0\,c\,k^2\,U^2}{4\pi}, \qquad k = \frac{\omega}{c}`}
        reads={m("power")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "W" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
    </>
  );
}

/** The bitten rod: its push on the skull, the threshold force, and the plugged ears. */
function BoneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bone.model.${key}`);
  const s = (key: string) => t(`experiments.bone.symbols.${key}`);
  return (
    <>
      <p>{m("teeth_intro")}</p>
      <Equation
        tex={String.raw`F = |Z(f)|\,v, \qquad L_F = 20\log_{10}\frac{F}{1\ \mu\text{N}}, \qquad \Delta L_{\text{teeth}} = L_F - \mathrm{RETFL}(f)`}
        reads={m("teeth")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "|Z|", meaning: s("Z"), unit: "N·s/m" },
          { tex: "L_F", meaning: s("LF"), unit: "dB" },
          { tex: String.raw`\mathrm{RETFL}`, meaning: s("retfl"), unit: "dB" },
        ]}
      />
      <p>{m("teeth_numbers")}</p>
      <p>{m("plug_intro")}</p>
      <Equation
        tex={String.raw`\Delta L_{\text{plugged}} = \Delta L_{\text{teeth}} + O(f), \qquad O(f) = \max\!\left(0,\ 27.1\ \text{dB} - 22.4\ \text{dB}\cdot\frac{\ln(f/250\ \text{Hz})}{\ln 8}\right)`}
        reads={m("plug")}
        symbols={[{ tex: "O", meaning: s("O"), unit: "dB" }]}
      />
      <p>{m("plug_numbers")}</p>
    </>
  );
}

export function BoneModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bone.model.${key}`);
  const s = (key: string) => t(`experiments.bone.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <AirEquations />
      <BoneEquations />
      <p>{m("media_intro")}</p>
      <Equation
        tex={String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}, \qquad Z = \rho\,c`}
        reads={m("media")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "Z_1, Z_2", meaning: s("Z12"), unit: "Pa·s/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("media_numbers")}</p>
    </>
  );
}

export function BoneComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bone.computed.${key}`);
  const s = (key: string) => t(`experiments.bone.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`y(f) = y_k + (y_{k+1} - y_k)\,\frac{\ln(f/f_k)}{\ln(f_{k+1}/f_k)}, \qquad d^{*} = d \cdot 10^{-\Delta L/20}`}
        reads={c("between")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "dB" },
          { tex: "f_k", meaning: s("fk"), unit: "Hz" },
          { tex: "d^{*}", meaning: s("dstar"), unit: "m" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BoneTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.bone.sweet.trick")}</p>
      <p>{t("experiments.bone.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.bone.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
