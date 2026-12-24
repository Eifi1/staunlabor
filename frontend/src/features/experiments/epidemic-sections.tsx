/**
 * The text below the flu's play: `EpidemicModel`, `EpidemicComputed`, `EpidemicTrick`.
 *
 * Apart from `epidemic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `epidemic-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./epidemic-views";
import { figures, type Outbreak } from "./simulate/epidemic";

/** The model, its reproduction number and when the ill grow. */
function WaveEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.epidemic.model.${key}`);
  const s = (key: string) => t(`experiments.epidemic.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}S}{\mathrm{d}t} = -\beta\,\frac{S\,I}{N}, \qquad \frac{\mathrm{d}I}{\mathrm{d}t} = \beta\,\frac{S\,I}{N} - \gamma\,I, \qquad \frac{\mathrm{d}R}{\mathrm{d}t} = \gamma\,I`}
        reads={m("sir")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "I", meaning: s("I") },
          { tex: "R", meaning: s("R") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/d" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/d" },
          { tex: "t", meaning: s("t"), unit: "d" },
        ]}
      />
      <p>{m("sir_numbers")}</p>
      <Equation
        tex={String.raw`R_0 = \frac{\beta}{\gamma} = \beta\,D`}
        reads={m("r0")}
        symbols={[
          { tex: "R_0", meaning: s("R0") },
          { tex: "D", meaning: s("D"), unit: "d" },
        ]}
      />
      <p>{m("r0_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}I}{\mathrm{d}t} = \Bigl(R_0\,\frac{S}{N} - 1\Bigr)\,\gamma\,I, \qquad t_d = \frac{\ln 2}{\gamma\,(R_0\,S_0/N - 1)}`}
        reads={m("grow")}
        symbols={[
          { tex: "S_0", meaning: s("S0") },
          { tex: "t_d", meaning: s("td"), unit: "d" },
        ]}
      />
      <p>{m("grow_numbers")}</p>
    </>
  );
}

/** Where the wave turns, how high it gets and how many it leaves. */
function EndEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.epidemic.model.${key}`);
  const s = (key: string) => t(`experiments.epidemic.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`S = \rho = \frac{N}{R_0} \quad\Leftrightarrow\quad p_c = 1 - \frac{1}{R_0}`}
        reads={m("herd")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: "p_c", meaning: s("pc") },
        ]}
      />
      <p>{m("herd_numbers")}</p>
      <Equation
        tex={String.raw`I + S - \rho\,\ln S = \mathrm{const} \ \Rightarrow\ I_{\max} = I_0 + S_0 - \rho + \rho\,\ln\frac{\rho}{S_0}`}
        reads={m("peak")}
        symbols={[
          { tex: String.raw`I_{\max}`, meaning: s("Imax") },
          { tex: "I_0", meaning: s("I0") },
        ]}
      />
      <p>{m("peak_numbers")}</p>
      <Equation
        tex={String.raw`s_\infty = s_0\,e^{-R_0\,(r_\infty - r_0)}, \qquad r_\infty = 1 - s_\infty`}
        reads={m("final")}
        symbols={[
          { tex: String.raw`s_\infty, r_\infty`, meaning: s("sr_inf") },
          { tex: "s_0, r_0", meaning: s("sr_0") },
        ]}
      />
      <p>{m("final_numbers")}</p>
    </>
  );
}

export function EpidemicModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.epidemic.model.intro")}</p>
      <WaveEquations />
      <EndEquations />
      <p>{t("experiments.epidemic.model.school")}</p>
    </>
  );
}

export function EpidemicComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.epidemic.computed.${key}`);
  const s = (key: string) => t(`experiments.epidemic.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`y = (S, I), \quad y_{n+1} = y_n + \frac{h}{6}\,(k_1 + 2k_2 + 2k_3 + k_4), \quad h = 0.01\ \mathrm{d}`}
        reads={c("step")}
        symbols={[
          { tex: "y_n", meaning: s("y") },
          { tex: "k_1 \\ldots k_4", meaning: s("k") },
          { tex: "h", meaning: s("h"), unit: "d" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\min_{R_0,\,D}\ \sum_{k=1}^{14} \bigl(I(k) - B_k\bigr)^2`}
        reads={c("fit")}
        symbols={[
          { tex: "B_k", meaning: s("B") },
          { tex: "k", meaning: s("day"), unit: "d" },
        ]}
      />
      <p>{c("fit_numbers")}</p>
      <p>{c("left_out")}</p>
      <p>{c("living")}</p>
    </>
  );
}

export function EpidemicTrick({ outbreak }: { outbreak: Outbreak | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.epidemic.sweet.trick")}</p>
      <p>{t("experiments.epidemic.sweet.numbers")}</p>
      {outbreak && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView outbreak={outbreak} shown={figures(outbreak)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.epidemic.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
