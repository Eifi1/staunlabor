/**
 * The text below the grease spot's play: `PhotometerModel`, `PhotometerComputed`, `PhotometerTrick`.
 *
 * Apart from `photometer-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `photometer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./photometer-views";
import { spot } from "./simulate/photometer";

/** The lamps' light on the paper, and the paper and the spot as sheets. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.photometer.model.${key}`);
  const s = (key: string) => t(`experiments.photometer.symbols.${key}`);
  return (
    <>
      <p>{m("light_intro")}</p>
      <Equation
        tex={String.raw`E_L = s\,\frac{I_L}{x^2}, \qquad E_R = \frac{I_R}{(L - x)^2}, \qquad s = \frac{t}{t + t'}`}
        reads={m("light")}
        symbols={[
          { tex: "E_L, E_R", meaning: s("E"), unit: "lx" },
          { tex: "I_L, I_R", meaning: s("I"), unit: "cd" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "s", meaning: s("s") },
          { tex: "t, t'", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("light_numbers")}</p>
      <p>{m("sheet_intro")}</p>
      <Equation
        tex={String.raw`R = \frac{\sinh(bSW)}{a\sinh(bSW) + b\cosh(bSW)}, \quad T = \frac{b}{a\sinh(bSW) + b\cosh(bSW)}, \quad a = 1 + \frac{K}{S},\ b = \sqrt{a^2 - 1}`}
        reads={m("sheet")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "T", meaning: s("T") },
          { tex: "S", meaning: s("S"), unit: "m²/kg" },
          { tex: "K", meaning: s("K"), unit: "m²/kg" },
          { tex: "W", meaning: s("W"), unit: "kg/m²" },
        ]}
      />
      <p>{m("sheet_numbers")}</p>
    </>
  );
}

/** What each side sees, where the spot vanishes, and where the eye loses it. */
function SpotEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.photometer.model.${key}`);
  const s = (key: string) => t(`experiments.photometer.symbols.${key}`);
  return (
    <>
      <p>{m("seen_intro")}</p>
      <Equation
        tex={String.raw`C_L = \frac{R_s E_L + T_s E_R}{R_p E_L + T_p E_R} - 1 = \frac{R_s\,\rho + T_s}{R_p\,\rho + T_p} - 1, \qquad \rho = \frac{E_L}{E_R}`}
        reads={m("seen")}
        symbols={[
          { tex: "C_L", meaning: s("C") },
          { tex: "R_p, T_p", meaning: s("RTp") },
          { tex: "R_s, T_s", meaning: s("RTs") },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <Equation
        tex={String.raw`C_L = 0 \ \Leftrightarrow\ \rho_0 = \frac{T_s - T_p}{R_p - R_s} \approx 1`}
        reads={m("null")}
        symbols={[{ tex: String.raw`\rho_0`, meaning: s("rho0") }]}
      />
      <p>{m("null_numbers")}</p>
      <p>{m("eye_intro")}</p>
      <Equation
        tex={String.raw`|C_L| < c,\ |C_R| < c: \qquad \rho_\pm = \frac{T_s - (1 \pm c)\,T_p}{(1 \pm c)\,R_p - R_s}`}
        reads={m("eye")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\rho_\pm`, meaning: s("rhopm") },
        ]}
      />
      <p>{m("eye_numbers")}</p>
      <Equation
        tex={String.raw`\frac{I_R}{I_L} = s\left(\frac{L - x}{x}\right)^{2} \ \text{(read)}, \qquad \frac{\text{read}}{\text{true}} = \rho`}
        reads={m("read")}
        symbols={[
          { tex: "I_R/I_L", meaning: s("ratio") },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
    </>
  );
}

export function PhotometerModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.photometer.model.intro")}</p>
      <LightEquations />
      <SpotEquations />
    </>
  );
}

export function PhotometerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.photometer.computed.${key}`);
  const s = (key: string) => t(`experiments.photometer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x(\rho) = \frac{L}{1 + \sqrt{\rho\,I_R/(s\,I_L)}}`}
        reads={c("place")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "I_L, I_R", meaning: s("I"), unit: "cd" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PhotometerTrick({ grease }: { grease: number | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.photometer.sweet.trick")}</p>
      <p>{t("experiments.photometer.sweet.numbers")}</p>
      {grease !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView greased={spot(grease)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.photometer.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
