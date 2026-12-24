/**
 * The text below the noise wall's play: `NoisewallModel`, `NoisewallComputed`, `NoisewallTrick`.
 *
 * Apart from `noisewall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `noisewall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DetourChart } from "./noisewall-views";
import type { NoisewallFigures } from "./simulate/noisewall";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.noisewall.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.noisewall.${key}`), symbol };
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

const LOSS = String.raw`\Delta L`;

export function NoisewallModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \delta ={}& \sqrt{a^2 + (H - s)^2} \\ &+ \sqrt{b^2 + (H - h)^2} \\ &- \sqrt{(a + b)^2 + (h - s)^2} \end{aligned}`}
        reads={p("model.detour")}
        symbols={[
          symbol(String.raw`\delta`, "delta", "m"),
          symbol("a", "a", "m"),
          symbol("b", "b", "m"),
          symbol("H", "H", "m"),
          symbol("h", "h", "m"),
          symbol("s", "s", "m"),
        ]}
      />
      <p>{p("model.fresnel")}</p>
      <Equation
        tex={String.raw`${LOSS} = 10\,\lg\!\left(3 + \frac{40\,\delta}{\lambda}\right)`}
        reads={p("model.loss")}
        symbols={[
          symbol(LOSS, "loss", "dB"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.decibel")} exhibit="decibel" />
    </>
  );
}

export function NoisewallComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} L_\text{R} &= A_\text{R} + B_\text{R}\,\lg\frac{v}{v_0} \\ L_\text{M} &= A_\text{M} + B_\text{M}\,\frac{v - v_0}{v_0} \end{aligned}`}
        reads={p("computed.source")}
        symbols={[
          symbol(String.raw`L_\text{R}`, "LR", "dB"),
          symbol(String.raw`L_\text{M}`, "LM", "dB"),
          symbol(String.raw`A_\text{R},\ B_\text{R}`, "tyres", "dB"),
          symbol(String.raw`A_\text{M},\ B_\text{M}`, "engine", "dB"),
          symbol("v", "v", "km/h"),
          symbol("v_0", "v0", "km/h"),
        ]}
      />
      <p>{p("computed.weighting")}</p>
      <Equation
        tex={String.raw`${LOSS}_\text{S} = -10\,\lg\!\left(\frac{1}{n}\sum_{k=1}^{n} 10^{-${LOSS}_k/10}\right)`}
        reads={p("computed.road")}
        symbols={[
          symbol(String.raw`${LOSS}_\text{S}`, "loss_road", "dB"),
          symbol(String.raw`${LOSS}_k`, "loss_k", "dB"),
          symbol("n", "n"),
        ]}
      />
      <p>{p("computed.closed")}</p>
    </>
  );
}

export function NoisewallTrick({ shown }: { shown: NoisewallFigures | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DetourChart shown={shown} />
        <figcaption className="text-center text-caption text-muted">{p("chart.detour_caption")}</figcaption>
      </figure>
      <p>{p("sweet.light")}</p>
      <p>{p("sweet.weighted")}</p>
      <Linked text={p("sweet.slits")} exhibit="slits" />
      <Linked text={p("sweet.whisper")} exhibit="whisper" />
    </>
  );
}
