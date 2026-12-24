/**
 * The text below the hourglass page's play: `HourglassModel`, `HourglassComputed`, `HourglassTrick`.
 *
 * Apart from `hourglass-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hourglass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./hourglass-views";
import type { Glass } from "./simulate/hourglass";

/** The rule, and the start: the grains that press on nothing yet. */
function StartEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hourglass.model.${key}`);
  const s = (key: string) => t(`experiments.hourglass.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N = M\,g - \frac{\mathrm{d}P}{\mathrm{d}t}`}
        reads={m("rule")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "P", meaning: s("P"), unit: "kg·m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("start_intro")}</p>
      <Equation
        tex={String.raw`\Delta N = -F\,(v_0 - w) - F\,g\,t`}
        reads={m("start")}
        symbols={[
          { tex: String.raw`\Delta N`, meaning: s("dN"), unit: "N" },
          { tex: "F", meaning: s("F"), unit: "kg/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("start_numbers")}</p>
    </>
  );
}

/** Full flow: what is missing, what lands, and the hair that is left. */
function FlowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.hourglass.model.${key}`);
  const s = (key: string) => t(`experiments.hourglass.symbols.${key}`);
  return (
    <>
      <p>{m("flow_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta N &= -F\,(u - v_0) - F\,(v_0 - w) \\ &\quad + F\,(u + h') \\[4pt] &= F\,(w + h') \end{aligned}`}
        reads={m("flow")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "h'", meaning: s("h"), unit: "m/s" },
          { tex: "F", meaning: s("F"), unit: "kg/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
        ]}
      />
      <p>{m("flow_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta N}{M\,g} \approx \frac{2\,d}{g\,T^2}`}
        reads={m("share")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <p>{m("end_intro")}</p>
      <Equation
        tex={String.raw`\Delta N = F\,\bigl(v_0 + g\,(t - T) + h'\bigr), \qquad t > T`}
        reads={m("end")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "F", meaning: s("F"), unit: "kg/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "h'", meaning: s("h"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("end_numbers")}</p>
    </>
  );
}

export function HourglassModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hourglass.model.intro")}</p>
      <StartEquations />
      <FlowEquations />
    </>
  );
}

export function HourglassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.hourglass.computed.${key}`);
  const s = (key: string) => t(`experiments.hourglass.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = w + \sqrt{(v_0 - w)^2 + 2\,g\,(H - w\,t)}, \\[4pt] h' = \frac{w\,u}{u - w} \end{gathered}`}
        reads={c("landing")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "h'", meaning: s("h"), unit: "m/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("hole_intro")}</p>
      <Equation
        tex={String.raw`F = C\,\sqrt{g}\;\rho\;a^{5/4}, \qquad v_0 = \frac{F}{\rho\,a}`}
        reads={c("hole")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "kg/s" },
          { tex: "C", meaning: s("C") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "a", meaning: s("a"), unit: "m²" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <p>{c("measured")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HourglassTrick({ glass }: { glass: Glass | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.hourglass.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {glass && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView glass={glass} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("answer")}</p>
      <p>{w("kitchen")}</p>
    </>
  );
}
