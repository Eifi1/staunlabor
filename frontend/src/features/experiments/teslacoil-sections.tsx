/**
 * The text below the play of the coil that throws sparks: `TeslacoilModel`, `TeslacoilComputed`, `TeslacoilTrick`.
 *
 * Apart from `teslacoil-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `teslacoil-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Build } from "./simulate/teslacoil";
import { TuningView } from "./teslacoil-views";

export function TeslacoilModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.teslacoil.model.${key}`);
  const s = (key: string) => t(`experiments.teslacoil.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} f_1 = \frac{1}{2\pi\sqrt{L_1 C_1}} \\[4pt] f_2 = \frac{1}{2\pi\sqrt{L_2 C_2}} \end{gathered}`}
        reads={m("frequency")}
        symbols={[
          { tex: "f_1, f_2", meaning: s("f"), unit: "Hz" },
          { tex: "L_1, L_2", meaning: s("L"), unit: "H" },
          { tex: "C_1, C_2", meaning: s("C"), unit: "F" },
        ]}
      />
      <p>{m("handover")}</p>
      <Equation
        tex={String.raw`\tfrac{1}{2} C_1 V_1^2 = \tfrac{1}{2} C_2 V_2^2`}
        reads={m("energy")}
        symbols={[
          { tex: "C_1, C_2", meaning: s("C"), unit: "F" },
          { tex: "V_1", meaning: s("V1"), unit: "V" },
          { tex: "V_2", meaning: s("V2"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`V_2 = V_1 \sqrt{\frac{C_1}{C_2}}`}
        reads={m("volts")}
        symbols={[
          { tex: "V_2", meaning: s("V2"), unit: "V" },
          { tex: "V_1", meaning: s("V1"), unit: "V" },
          { tex: "C_1, C_2", meaning: s("C"), unit: "F" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("air")}</p>
    </>
  );
}

export function TeslacoilComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.teslacoil.computed.${key}`);
  const s = (key: string) => t(`experiments.teslacoil.symbols.${key}`);
  return (
    <>
      <p>{c("circuits")}</p>
      <Equation
        tex={String.raw`\begin{gathered} L_1 q_1'' + M q_2'' + R_1 q_1' + \frac{q_1}{C_1} = 0 \\[10pt] L_2 q_2'' + M q_1'' + R_2 q_2' + \frac{q_2}{C_2} = 0 \\[4pt] M = k\sqrt{L_1 L_2} \end{gathered}`}
        reads={c("equations")}
        symbols={[
          { tex: "q_1, q_2", meaning: s("q"), unit: "C" },
          { tex: "L_1, L_2", meaning: s("L"), unit: "H" },
          { tex: "C_1, C_2", meaning: s("C"), unit: "F" },
          { tex: "R_1, R_2", meaning: s("R"), unit: "Ω" },
          { tex: "M", meaning: s("M"), unit: "H" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} f_\pm = \frac{f}{\sqrt{1 \mp k}} \\[10pt] T = \frac{1}{2\,(f_+ - f_-)} \end{gathered}`}
        reads={c("split")}
        symbols={[
          { tex: String.raw`f_\pm`, meaning: s("fpm"), unit: "Hz" },
          { tex: "f", meaning: s("falone"), unit: "Hz" },
          { tex: "k", meaning: s("k") },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{V}{V_2} \le \frac{1}{\sqrt{1 + (\delta/2k)^2}} \\[10pt] \delta = \frac{f_1}{f_2} - \frac{f_2}{f_1} \end{gathered}`}
        reads={c("detuned")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "V_2", meaning: s("V2"), unit: "V" },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "k", meaning: s("k") },
          { tex: "f_1, f_2", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TeslacoilTrick({ build }: { build: Build | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.teslacoil.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      {build && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TuningView build={build} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.teslacoil.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{s("coupling")}</p>
      <p>{s("quench")}</p>
    </>
  );
}
