/**
 * The text below the play of the finger in the field: `TouchModel`, `TouchComputed`, `TouchTrick`.
 *
 * Apart from `touch-page.tsx` from the first line (the size limits): the page holds the state
 * and the play, `touch-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CROSSING_PF, figures, type Place, type Setup } from "./simulate/touch";
import { SideView } from "./touch-views";

/** What a finger or a drop leaves of a crossing. */
function CrossingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.touch.model.${key}`);
  const s = (key: string) => t(`experiments.touch.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C'_{xy} = \frac{4\,C_{xy}^2}{4\,C_{xy} + C_f} + C_{xyt}`}
        reads={m("left")}
        symbols={[
          { tex: "C'_{xy}", meaning: s("left"), unit: "pF" },
          { tex: "C_{xy}", meaning: s("Cxy"), unit: "pF" },
          { tex: "C_f", meaning: s("Cf"), unit: "pF" },
          { tex: "C_{xyt}", meaning: s("Cxyt"), unit: "pF" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{1}{C_f} = \frac{1}{C_t} + \frac{1}{C_h} + \frac{1}{C_g} \\[4pt] C_{xyt} = \frac{c_x\,c_y}{C + C_b} \\[4pt] \frac{1}{C_b} = \frac{1}{C_h} + \frac{1}{C_g} \end{gathered}`}
        reads={m("ways")}
        symbols={[
          { tex: "C_t", meaning: s("Ct"), unit: "pF" },
          { tex: "C_h", meaning: s("Ch"), unit: "pF" },
          { tex: "C_g", meaning: s("Cg"), unit: "pF" },
          { tex: "c_x,\\ c_y", meaning: s("cxy"), unit: "pF" },
          { tex: "C", meaning: s("C"), unit: "pF" },
          { tex: "C_b", meaning: s("Cb"), unit: "pF" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The fingertip through glass and glove, and its spread over the wires. */
function ContactEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.touch.model.${key}`);
  const s = (key: string) => t(`experiments.touch.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`C = \frac{\varepsilon_0\,A}{d/\varepsilon + d_g/\varepsilon_g}`}
        reads={m("contact")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "pF" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "pF/mm" },
          { tex: "A", meaning: s("A"), unit: "mm²" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "d_g", meaning: s("dg"), unit: "mm" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\varepsilon_g`, meaning: s("epsg") },
        ]}
      />
      <p>{m("contact_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w(u) = \frac{p}{s\sqrt{2\pi}}\,e^{-u^2/(2s^2)} \\[4pt] C_t = C\,w(u_x)\,w(u_y) \end{gathered}`}
        reads={m("spread")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "u", meaning: s("u"), unit: "mm" },
          { tex: "p", meaning: s("p"), unit: "mm" },
          { tex: "s", meaning: s("s"), unit: "mm" },
        ]}
      />
    </>
  );
}

export function TouchModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.touch.model.${key}`);
  const s = (key: string) => t(`experiments.touch.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <CrossingEquations />
      <ContactEquations />
      <Equation
        tex={String.raw`x = \frac{\sum_i S_i\,x_i}{\sum_i S_i}`}
        reads={m("place")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "S_i", meaning: s("Si"), unit: "fF" },
          { tex: "x_i", meaning: s("xi"), unit: "mm" },
        ]}
      />
      <p>{m("place_numbers")}</p>
      <p>{m("lines")}</p>
    </>
  );
}

export function TouchComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.touch.computed.${key}`);
  const s = (key: string) => t(`experiments.touch.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\sigma_x = \sigma\,\frac{\sqrt{\sum_i (x_i - x)^2}}{\sum_i S_i}`}
        reads={c("noise")}
        symbols={[
          { tex: String.raw`\sigma_x`, meaning: s("sigmax"), unit: "mm" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "fF" },
          { tex: "x_i", meaning: s("xi"), unit: "mm" },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "S_i", meaning: s("Si"), unit: "fF" },
        ]}
      />
      <p>{c("noise_numbers")}</p>
      <p>{c("scan")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** A finger right on a crossing of the page's grid. */
const ON: readonly Place[] = [[22.5, 22.5]];

export function TouchTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.touch.sweet.${key}`);
  const taken = (at: Setup, glove_mm: number) =>
    Math.max(...figures({ ...at, glove_mm, noise_ff: 0 }, ON, null).crossings_ff.flat()) / (1000 * CROSSING_PF);
  return (
    <>
      <p>{p("trick")}</p>
      <p>{p("numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-2xl space-y-1">
          <SideView bare={taken(start, 0)} gloved={taken(start, 1)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.touch.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{p("place")}</p>
    </>
  );
}
