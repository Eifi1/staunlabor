/**
 * The text below the play of the keys with two tones: `DtmfModel`, `DtmfComputed`, `DtmfTrick`.
 *
 * Apart from `dtmf-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play, `dtmf-views.tsx`
 * the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./dtmf-views";
import { exhibitEntry } from "./exhibits";
import { HIGH_HZ, KEYS, LOW_HZ } from "./simulate/dtmf";

/** How long the first two rows take to come apart, ms: 1/Δ. */
const APART_MS = 1000 / (LOW_HZ[1] - LOW_HZ[0]);

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string, o?: Record<string, string>) => t(`experiments.dtmf.${part}.${key}`, o),
    s: (key: string) => t(`experiments.dtmf.symbols.${key}`),
  };
}

/** What comes down the line, and Goertzel's filter that is fed with it. */
function FilterEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro", { keys: String(KEYS.length), pitches: String(LOW_HZ.length + HIGH_HZ.length) })}</p>
      <Equation
        tex={String.raw`\begin{aligned} x_n = {} & a_1 \sin(2\pi f_1 n/f_s + \varphi_1) \\ & + a_2 \sin(2\pi f_2 n/f_s + \varphi_2) \\ & + \sigma z_n \end{aligned}`}
        reads={m("line")}
        symbols={[
          { tex: "x_n", meaning: s("x") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`a_1,\ a_2`, meaning: s("a") },
          { tex: String.raw`f_1,\ f_2`, meaning: s("f12"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "1/s" },
          { tex: String.raw`\varphi_1,\ \varphi_2`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "z_n", meaning: s("z") },
        ]}
      />
      <p>{m("line_note")}</p>
      <Equation
        tex={String.raw`\begin{gathered} s_n = x_n + 2\cos\omega\; s_{n-1} - s_{n-2} \\[4pt] \omega = 2\pi f/f_s \end{gathered}`}
        reads={m("goertzel")}
        symbols={[
          { tex: "s_n", meaning: s("s") },
          { tex: "x_n", meaning: s("x") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} P = s_{N-1}^2 + s_{N-2}^2 \\ {} - 2\cos\omega\; s_{N-1}\,s_{N-2} \\[4pt] S = \frac{2\sqrt{P}}{N} \end{gathered}`}
        reads={m("strength")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "s_n", meaning: s("s") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad" },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("decision")}</p>
    </>
  );
}

/** How narrow a filter is and how much noise is left in it, both by the listening time. */
function TimeEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`D = \left|\frac{\sin(\pi \Delta N/f_s)}{N \sin(\pi \Delta/f_s)}\right|`}
        reads={m("leak")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
          { tex: "f_s", meaning: s("fs"), unit: "1/s" },
        ]}
      />
      <p>{m("leak_numbers")}</p>
      <Equation
        tex={String.raw`S_\sigma = \frac{2\sigma}{\sqrt{N}}`}
        reads={m("noise")}
        symbols={[
          { tex: String.raw`S_\sigma`, meaning: s("Ssigma") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("noise_numbers")}</p>
    </>
  );
}

export function DtmfModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <FilterEquations />
      <TimeEquations />
      <p>{m("pairs")}</p>
      <p>{m("history")}</p>
      <p>
        {m("to_sampling")}{" "}
        <TextLink href={exhibitEntry("sampling").path}>{t("experiments.exhibits.sampling.title")}</TextLink>
      </p>
      <p>
        {m("to_cochlea")}{" "}
        <TextLink href={exhibitEntry("cochlea").path}>{t("experiments.exhibits.cochlea.title")}</TextLink>
      </p>
    </>
  );
}

export function DtmfComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("steps")}</p>
      <Equation
        tex={String.raw`S = \frac{2}{N}\left|\sum_{n=0}^{N-1} x_n\,e^{-i\omega n}\right|`}
        reads={m("sum")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "N", meaning: s("N") },
          { tex: "x_n", meaning: s("x") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad" },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("hundred")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function DtmfTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.dtmf.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView apartMs={APART_MS} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.dtmf.trick.caption")}</figcaption>
      </figure>
      <p>{w("sum")}</p>
      <p>{w("long")}</p>
    </>
  );
}
