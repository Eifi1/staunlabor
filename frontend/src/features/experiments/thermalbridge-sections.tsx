/**
 * The text below the play of the wall with a gap: `ThermalbridgeModel`, `ThermalbridgeComputed`, `ThermalbridgeTrick`.
 *
 * Apart from `thermalbridge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `thermalbridge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Wall } from "./simulate/thermalbridge";
import { LossView } from "./thermalbridge-views";

/** The page's words, and a symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.thermalbridge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.thermalbridge.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function ThermalbridgeModel() {
  const { p, symbol } = useWords();
  const airs = [symbol("T_i", "Ti", "°C"), symbol("T_e", "Te", "°C")];
  return (
    <>
      <p>{p("model.layers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = U A\,(T_i - T_e) \\ U = \frac{1}{R_i + \sum_k d_k/\lambda_k + R_e} \end{gathered}`}
        reads={p("model.sum")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("U", "U", "W/(m²·K)"),
          symbol("A", "A", "m²"),
          ...airs,
          symbol("R_i, R_e", "R", "m²·K/W"),
          symbol("d_k", "d", "m"),
          symbol(String.raw`\lambda_k`, "lambda", "W/(m·K)"),
        ]}
      />
      <p>{p("model.first")}</p>
      <p>{p("model.gap")}</p>
      <Equation
        tex={String.raw`\psi = \frac{P - U A\,(T_i - T_e)}{T_i - T_e}`}
        reads={p("model.psi")}
        symbols={[
          symbol(String.raw`\psi`, "psi", "W/(m·K)"),
          symbol("P", "Pgap", "W"),
          symbol("U", "U", "W/(m²·K)"),
          symbol("A", "A", "m²"),
          ...airs,
        ]}
      />
      <p>{p("model.sideways")}</p>
      <p>{p("model.steel")}</p>
      <p>{p("model.cold")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \varphi_s = \varphi\,\frac{e_s(T_i)}{e_s(T_s)} \\ e_s(T) \propto \exp\frac{17.625\,T}{T + 243.04} \end{gathered}`}
        reads={p("model.damp")}
        symbols={[
          symbol(String.raw`\varphi_s`, "phis", "%"),
          symbol(String.raw`\varphi`, "phi", "%"),
          symbol("e_s", "es", "Pa"),
          symbol("T_i", "Ti", "°C"),
          symbol("T_s", "Ts", "°C"),
        ]}
      />
      <p>{p("model.mould")}</p>
      <Linked text={p("model.thermal")} exhibit="thermal" />
      <Linked text={p("model.thermos")} exhibit="thermos" />
      <Linked text={p("model.igloo")} exhibit="igloo" />
    </>
  );
}

export function ThermalbridgeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.grid")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sum_n G_n\,(T_n - T) = 0 \\ G_n = \frac{b}{\dfrac{h}{2\lambda} + \dfrac{h_n}{2\lambda_n}} \end{gathered}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("T, T_n", "Tn", "°C"),
          symbol("G_n", "G", "W/(m·K)"),
          symbol("b", "b", "m"),
          symbol("h, h_n", "h", "m"),
          symbol(String.raw`\lambda, \lambda_n`, "lambdan", "W/(m·K)"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.held")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ThermalbridgeTrick({ wall }: { wall: Wall | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.slab")}</p>
      <p>{p("sweet.same")}</p>
      {wall && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LossView wall={wall} />
          <figcaption className="text-center text-caption text-muted">{p("loss.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.thin")}</p>
    </>
  );
}
