/**
 * The text below the phases of the moon's play: `PhasesModel`, `PhasesComputed`, `PhasesTrick`.
 *
 * Apart from `phases-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `phases-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, synodicMonthD, type Orbit } from "./simulate/phases";
import { TrickView } from "./phases-views";

/** The lit share, the months and the day's delay. */
function PhaseEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.phases.model.${key}`);
  const s = (key: string) => t(`experiments.phases.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`k = \frac{1 - \cos\theta}{2}, \qquad \cos\theta = \cos\beta\,\cos D`}
        reads={m("lit")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "°" },
        ]}
      />
      <p>{m("lit_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{S} = \frac{1}{P} - \frac{1}{Y}, \qquad T_L = 24\ \text{h}\cdot\frac{S}{S - 1\ \text{d}}`}
        reads={m("months")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "P", meaning: s("P"), unit: "d" },
          { tex: "Y", meaning: s("Y"), unit: "d" },
          { tex: "T_L", meaning: s("TL"), unit: "h" },
        ]}
      />
      <p>{m("months_numbers")}</p>
    </>
  );
}

/** The tilted path, the eclipse year, the shadows and the limits. */
function EclipseEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.phases.model.${key}`);
  const s = (key: string) => t(`experiments.phases.symbols.${key}`);
  return (
    <>
      <p>{m("tilt_intro")}</p>
      <Equation
        tex={String.raw`\tan\beta = \tan i\,\sin(F + D), \qquad E_Y = \frac{S\cdot D_M}{S - D_M}`}
        reads={m("tilt")}
        symbols={[
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "F", meaning: s("F"), unit: "°" },
          { tex: "E_Y", meaning: s("EY"), unit: "d" },
          { tex: "D_M", meaning: s("DM"), unit: "d" },
        ]}
      />
      <Equation
        tex={String.raw`f_2 = \pi_s + \pi_m - r_s, \qquad f_1 = \pi_s + \pi_m + r_s`}
        reads={m("shadows")}
        symbols={[
          { tex: "f_2, f_1", meaning: s("f"), unit: "°" },
          { tex: String.raw`\pi_s, \pi_m`, meaning: s("pi"), unit: "°" },
          { tex: "r_s", meaning: s("rs"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`|\beta| < f_2 + r_m, \quad |\beta| < f_2 - r_m, \quad |\beta| < f_1 + r_m; \qquad |\beta| < \pi_m - \pi_s + r_s + r_m`}
        reads={m("limits")}
        symbols={[{ tex: "r_m", meaning: s("rm"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`\sin\Delta\lambda = \frac{\tan\beta_{\lim}}{\tan i}`}
        reads={m("node")}
        symbols={[
          { tex: String.raw`\Delta\lambda`, meaning: s("dl"), unit: "°" },
          { tex: String.raw`\beta_{\lim}`, meaning: s("blim"), unit: "°" },
        ]}
      />
      <p>{m("limits_numbers")}</p>
    </>
  );
}

export function PhasesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.phases.model.intro")}</p>
      <PhaseEquations />
      <EclipseEquations />
      <p>{t("experiments.phases.model.real")}</p>
    </>
  );
}

export function PhasesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.phases.computed.${key}`);
  const s = (key: string) => t(`experiments.phases.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`D(t) = 360^\circ\cdot\frac{a_0 + t}{S}, \qquad F(t) = F_0 + 360^\circ\cdot\frac{t}{E_Y}, \qquad t_n = n\,\frac{S}{2} - a_0`}
        reads={c("clock")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "a_0", meaning: s("a0"), unit: "d" },
          { tex: "F_0", meaning: s("F0"), unit: "°" },
          { tex: "t_n", meaning: s("tn"), unit: "d" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The moon at the eight phases, on a path in the earth's plane. */
function eightFaces(orbit: Orbit) {
  const flat = { ...orbit, tilt_deg: 0, age_d: 0 };
  return Array.from({ length: 8 }, (_, k) => figures(flat, (k * synodicMonthD()) / 8));
}

export function PhasesTrick({ orbit }: { orbit: Orbit | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.phases.sweet.trick")}</p>
      <p>{t("experiments.phases.sweet.numbers")}</p>
      {orbit && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView faces={eightFaces(orbit)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.phases.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
