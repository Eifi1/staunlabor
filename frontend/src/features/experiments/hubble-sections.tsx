/**
 * The text below the play of the galaxies that fly away from us:
 * `HubbleModel`, `HubbleComputed`, `HubbleTrick`.
 *
 * Apart from `hubble-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hubble-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./hubble-views";

const m = (key: string) => `experiments.hubble.model.${key}`;
const c = (key: string) => `experiments.hubble.computed.${key}`;
const s = (key: string) => `experiments.hubble.symbols.${key}`;

/** The law, and why it is the same law from any other galaxy. */
function LawEquations() {
  const { t } = useTranslation();
  return (
    <>
      <Equation
        tex={String.raw`v = H_0\,d`}
        reads={t(m("law"))}
        symbols={[
          { tex: "v", meaning: t(s("v")), unit: "km/s" },
          { tex: "H_0", meaning: t(s("H0")), unit: "km/s/Mpc" },
          { tex: "d", meaning: t(s("d")), unit: "Mpc" },
        ]}
      />
      <p>{t(m("law_numbers"))}</p>
      <Equation
        tex={String.raw`\vec v_{B \to C} = H_0\,\vec r_C - H_0\,\vec r_B = H_0\,(\vec r_C - \vec r_B)`}
        reads={t(m("other"))}
        symbols={[
          { tex: String.raw`\vec v_{B \to C}`, meaning: t(s("vBC")), unit: "km/s" },
          { tex: String.raw`\vec r_B,\ \vec r_C`, meaning: t(s("rBC")), unit: "Mpc" },
          { tex: "H_0", meaning: t(s("H0")), unit: "km/s/Mpc" },
        ]}
      />
      <p>{t(m("other_words"))}</p>
    </>
  );
}

/** How the speed is read off the light, and what one over the constant says. */
function MeasureEquations() {
  const { t } = useTranslation();
  return (
    <>
      <Equation
        tex={String.raw`z = \frac{\Delta\lambda}{\lambda} \approx \frac{v}{c}`}
        reads={t(m("shift"))}
        symbols={[
          { tex: "z", meaning: t(s("z")) },
          { tex: String.raw`\Delta\lambda`, meaning: t(s("dlambda")), unit: "nm" },
          { tex: String.raw`\lambda`, meaning: t(s("lambda")), unit: "nm" },
          { tex: "v", meaning: t(s("v")), unit: "km/s" },
          { tex: "c", meaning: t(s("c")), unit: "km/s" },
        ]}
      />
      <p>{t(m("shift_numbers"))}</p>
      <Equation
        tex={String.raw`t_H = \frac{1}{H_0}`}
        reads={t(m("time"))}
        symbols={[
          { tex: "t_H", meaning: t(s("tH")), unit: "10⁹ a" },
          { tex: "H_0", meaning: t(s("H0")), unit: "km/s/Mpc" },
        ]}
      />
      <p>{t(m("time_numbers"))}</p>
    </>
  );
}

export function HubbleModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t(m("intro"))}</p>
      <LawEquations />
      <MeasureEquations />
      <p>{t(m("tension"))}</p>
      <p>{t(m("history"))}</p>
      <p>{t(m("bound"))}</p>
    </>
  );
}

export function HubbleComputed() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t(c("field"))}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}a}{\mathrm{d}t} = H_0\,a\,\sqrt{\frac{\Omega_m}{a^3} + 1 - \Omega_m}`}
        reads={t(c("growth"))}
        symbols={[
          { tex: "a", meaning: t(s("a")) },
          { tex: "t", meaning: t(s("t")), unit: "10⁹ a" },
          { tex: "H_0", meaning: t(s("H0")), unit: "km/s/Mpc" },
          { tex: String.raw`\Omega_m`, meaning: t(s("Om")) },
        ]}
      />
      <Equation
        tex={String.raw`a^3 = \frac{\Omega_m}{1 - \Omega_m}\,\sinh^2\!\left(\tfrac{3}{2}\sqrt{1 - \Omega_m}\,H_0\,t\right)`}
        reads={t(c("solution"))}
        symbols={[
          { tex: "a", meaning: t(s("a")) },
          { tex: "t", meaning: t(s("t")), unit: "10⁹ a" },
          { tex: "H_0", meaning: t(s("H0")), unit: "km/s/Mpc" },
          { tex: String.raw`\Omega_m`, meaning: t(s("Om")) },
        ]}
      />
      <Equation
        tex={String.raw`H = \frac{\sum_i v_i\,d_i}{\sum_i d_i^2}`}
        reads={t(c("fit"))}
        symbols={[
          { tex: "H", meaning: t(s("H")), unit: "km/s/Mpc" },
          { tex: "v_i", meaning: t(s("vi")), unit: "km/s" },
          { tex: "d_i", meaning: t(s("di")), unit: "Mpc" },
        ]}
      />
      <p>{t(c("left_out"))}</p>
    </>
  );
}

export function HubbleTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hubble.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.hubble.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.hubble.sweet.middle")}</p>
      <p>{t("experiments.hubble.sweet.edge")}</p>
    </>
  );
}
