/**
 * The text below the play of two states of one ocean: `OceancurrentModel`, `OceancurrentComputed`, `OceancurrentTrick`.
 *
 * Apart from `oceancurrent-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `oceancurrent-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { BalanceChart } from "./oceancurrent-views";
import type { Sea } from "./simulate/oceancurrent";

/** The fresh water of the trick's drawing, Sv: a spot between the two ends, where both states are possible. */
const BETWEEN_SV = 0.6;

export function OceancurrentModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.oceancurrent.model.${key}`);
  const s = (key: string) => t(`experiments.oceancurrent.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`q = k\,(\alpha\,\Delta T - \beta\,\Delta S)`}
        reads={m("flow")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m³/s" },
          { tex: "k", meaning: s("k"), unit: "m³/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/°C" },
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "°C" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "1/(g/kg)" },
          { tex: String.raw`\Delta S`, meaning: s("dS"), unit: "g/kg" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} V\,\frac{d\Delta S}{dt} = {}& 2\,S_0 F \\ & - 2\,(|q| + d)\,\Delta S \end{aligned}`}
        reads={m("salt")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "S_0", meaning: s("S0"), unit: "g/kg" },
          { tex: "F", meaning: s("F"), unit: "m³/s" },
          { tex: "d", meaning: s("d"), unit: "m³/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} F_{\text{max}} &= \frac{(q_0 + d)^2}{4\,k\beta S_0} \\[6pt] F_{\text{min}} &= \frac{q_0\,d}{k\beta S_0} \end{aligned}`}
        reads={m("ends")}
        symbols={[
          { tex: String.raw`F_{\text{max}}`, meaning: s("Fmax"), unit: "m³/s" },
          { tex: String.raw`F_{\text{min}}`, meaning: s("Fmin"), unit: "m³/s" },
          { tex: "q_0", meaning: s("q0"), unit: "m³/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("without")}</p>
    </>
  );
}

export function OceancurrentComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.oceancurrent.computed.${key}`);
  const s = (key: string) => t(`experiments.oceancurrent.symbols.${key}`);
  return (
    <>
      <p>{c("values")}</p>
      <Equation
        tex={String.raw`\begin{aligned} q = {}& \frac{q_0 - d}{2} \\[6pt] & + \sqrt{\frac{(q_0 + d)^2}{4} - k\beta S_0 F} \end{aligned}`}
        reads={c("rest")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "m³/s" },
          { tex: "q_0", meaning: s("q0"), unit: "m³/s" },
          { tex: "d", meaning: s("d"), unit: "m³/s" },
          { tex: "F", meaning: s("F"), unit: "m³/s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
      <p>{c("real")}</p>
    </>
  );
}

export function OceancurrentTrick({ sea }: { sea: Sea | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.oceancurrent.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("feeds")}</p>
      {sea && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BalanceChart sea={{ ...sea, fresh_sv: BETWEEN_SV }} />
          <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
        </figure>
      )}
      <p>{s("two")}</p>
      <p>{s("back")}</p>
    </>
  );
}
