/**
 * The text below floating in sound's play: `AcousticModel`, `AcousticComputed`, `AcousticTrick`.
 *
 * Apart from `acoustic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `acoustic-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./acoustic-views";
import { figures, type Levitator } from "./simulate/acoustic";

/** The symbols every part shares. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.acoustic.symbols.${key}`);
}

/** The air, the standing wave and its level. */
function WaveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.acoustic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`p_1 = p_0\cos(kz)\cos(\omega t), \qquad k = \frac{2\pi}{\lambda}, \quad \lambda = \frac{c}{f}, \quad c = \sqrt{\frac{\gamma R T}{M}}`}
        reads={m("wave")}
        symbols={[
          { tex: "p_1", meaning: s("p1"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("wave_numbers")}</p>
      <Equation
        tex={String.raw`L = 20\,\log_{10}\frac{p_0/\sqrt{2}}{20\ \mu\text{Pa}}`}
        reads={m("level")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "dB" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
        ]}
      />
      <p>{m("level_numbers")}</p>
    </>
  );
}

/** Gor'kov's potential and the push it gives in the standing wave. */
function PushEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.acoustic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{m("potential_intro")}</p>
      <Equation
        tex={String.raw`U = \frac{4\pi}{3}a^3\left(f_1\,\frac{\langle p_1^2\rangle}{2\rho_0 c^2} - \frac{3}{4}\,f_2\,\rho_0\langle v_1^2\rangle\right), \qquad f_1 = 1 - \frac{\kappa_p}{\kappa_0}, \quad f_2 = \frac{2(\tilde\rho - 1)}{2\tilde\rho + 1}`}
        reads={m("potential")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "J" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\langle p_1^2\rangle, \langle v_1^2\rangle`, meaning: s("means"), unit: "Pa², m²/s²" },
          { tex: String.raw`\rho_0`, meaning: s("rho0"), unit: "kg/m³" },
          { tex: String.raw`\kappa_p, \kappa_0`, meaning: s("kappa"), unit: "1/Pa" },
          { tex: String.raw`\tilde\rho`, meaning: s("rhotilde") },
          { tex: "f_1, f_2", meaning: s("f12") },
        ]}
      />
      <Equation
        tex={String.raw`F = -\frac{\mathrm{d}U}{\mathrm{d}z} = 4\pi\,\Phi\,k\,a^3 E_\text{ac}\sin(2kz), \qquad \Phi = \frac{f_1}{3} + \frac{f_2}{2}, \quad E_\text{ac} = \frac{p_0^2}{4\rho_0 c^2}`}
        reads={m("force")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
          { tex: String.raw`E_\text{ac}`, meaning: s("Eac"), unit: "J/m³" },
        ]}
      />
      <p>{m("force_numbers")}</p>
    </>
  );
}

/** Where the bead hangs, the least sound that carries it, and its trembling. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.acoustic.model.${key}`);
  const s = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`W = (\rho_p - \rho_0)\,V g, \qquad \delta = \frac{\arcsin(W/F_\text{max})}{2k} \le \frac{\lambda}{8}`}
        reads={m("sag")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: String.raw`\rho_p`, meaning: s("rhop"), unit: "kg/m³" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`F_\text{max}`, meaning: s("Fmax"), unit: "N" },
        ]}
      />
      <p>{m("sag_numbers")}</p>
      <Equation
        tex={String.raw`p_\text{min} = \sqrt{\frac{4(\rho_p - \rho_0)\,g\,\rho_0 c^2}{3\,\Phi\,k}}`}
        reads={m("threshold")}
        symbols={[{ tex: String.raw`p_\text{min}`, meaning: s("pmin"), unit: "Pa" }]}
      />
      <p>{m("threshold_numbers")}</p>
      <Equation
        tex={String.raw`\Omega = \sqrt{\frac{K}{m}}, \qquad K = 2k\,F_\text{max}\cos(2k\delta)`}
        reads={m("tremble")}
        symbols={[
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "1/s" },
          { tex: "K", meaning: s("K"), unit: "N/m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("tremble_numbers")}</p>
    </>
  );
}

export function AcousticModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.acoustic.model.intro")}</p>
      <WaveEquations />
      <PushEquations />
      <BalanceEquations />
    </>
  );
}

export function AcousticComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.acoustic.computed.${key}`);
  const s = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m\,\ddot z = F_\text{max}\sin(2kz) - W \quad\Rightarrow\quad m\,\ddot\varepsilon \approx -K\,\varepsilon, \qquad z = z_n - \delta + \varepsilon`}
        reads={c("motion")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "z_n", meaning: s("zn"), unit: "m" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AcousticTrick({ lev }: { lev: Levitator | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.acoustic.sweet.trick")}</p>
      <p>{t("experiments.acoustic.sweet.numbers")}</p>
      {lev && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView lev={lev} shown={figures(lev)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.acoustic.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
