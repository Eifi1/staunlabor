/**
 * The text below the play of the voice on a thread: `CupphoneModel`, `CupphoneComputed`, `CupphoneTrick`.
 *
 * Apart from `cupphone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `cupphone-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { PullChart } from "./cupphone-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cupphone.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.cupphone.${key}`), symbol };
}

export function CupphoneModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.along_intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{\frac{E}{\rho}}`}
        reads={p("model.along")}
        symbols={[symbol("c", "c", "m/s"), symbol("E", "E", "Pa"), symbol(String.raw`\rho`, "rho", "kg/m³")]}
      />
      <p>{p("model.along_numbers")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{T}{\mu}}`}
        reads={p("model.across")}
        symbols={[symbol("v", "v", "m/s"), symbol("T", "T", "N"), symbol(String.raw`\mu`, "mu", "kg/m")]}
      />
      <p>{p("model.across_numbers")}</p>
      <p>{p("model.air_intro")}</p>
      <Equation
        tex={String.raw`S_\mathrm{A} = S - 20\,\log_{10}\frac{L}{1\ \text{m}}`}
        reads={p("model.air")}
        symbols={[symbol(String.raw`S_\mathrm{A}`, "SA", "dB"), symbol("S", "S", "dB"), symbol("L", "L", "m")]}
      />
      <p>{p("model.thread_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} S_\mathrm{F} &= S + 26\ \text{dB} + e(T) \\ &\quad - 0.1\,\tfrac{\text{dB}}{\text{m}}\,(L - 7.5\ \text{m}) \end{aligned}`}
        reads={p("model.thread")}
        symbols={[
          symbol(String.raw`S_\mathrm{F}`, "SF", "dB"),
          symbol("S", "S", "dB"),
          symbol("e(T)", "e", "dB"),
          symbol("T", "T", "N"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.thread_numbers")}</p>
      <p>{p("model.sag_intro")}</p>
      <Equation
        tex={String.raw`d = \frac{\mu\,g\,L^2}{8\,T}`}
        reads={p("model.sag")}
        symbols={[
          symbol("d", "d", "m"),
          symbol(String.raw`\mu`, "mu", "kg/m"),
          symbol("g", "g", "m/s²"),
          symbol("L", "L", "m"),
          symbol("T", "T", "N"),
        ]}
      />
      <p>{p("model.sag_numbers")}</p>
    </>
  );
}

export function CupphoneComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.pitch")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CupphoneTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.account")}</p>
      <p>{p("sweet.along")}</p>
      <p>{p("sweet.pull")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PullChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.pull_caption")}</figcaption>
      </figure>
      <p>{p("sweet.far")}</p>
      <p>
        {p("sweet.whisper")}{" "}
        <TextLink href={exhibitEntry("whisper").path}>{t("experiments.exhibits.whisper.title")}</TextLink>
      </p>
      <p>
        {p("sweet.string")}{" "}
        <TextLink href={exhibitEntry("string").path}>{t("experiments.exhibits.string.title")}</TextLink>
      </p>
    </>
  );
}
