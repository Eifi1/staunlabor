/**
 * The text below the play of "Counting fish without catching them all": `CapturefishModel`, `CapturefishComputed`, `CapturefishTrick`.
 *
 * Apart from `capturefish-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `capturefish-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { CapturefishRequest } from "@/shared/types/experiments";
import { EffortView } from "./capturefish-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.capturefish.${part}.${key}`);
}

/** A sentence that leads to another exhibit. */
function Onward({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function CapturefishModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const fish = { tex: "N", meaning: s("N") };
  const marked = { tex: "M", meaning: s("M") };
  const caught = { tex: "C", meaning: s("C") };
  const found = { tex: "R", meaning: s("R") };
  const guess = { tex: String.raw`\hat N`, meaning: s("guess") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\frac{R}{C} \approx \frac{M}{N} \;\Rightarrow\; \hat N = \frac{M\,C}{R}`}
        reads={m("share")}
        symbols={[found, caught, marked, fish, guess]}
      />
      <p>{m("lean")}</p>
      <Equation
        tex={String.raw`\hat N_\text{C} = \frac{(M+1)\,(C+1)}{R+1} - 1`}
        reads={m("corrected")}
        symbols={[{ tex: String.raw`\hat N_\text{C}`, meaning: s("NC") }, marked, caught, found]}
      />
      <Equation
        tex={String.raw`\frac{s}{\bar R} \approx \sqrt{\frac{1}{\bar R}\Bigl(1-\frac{M}{N}\Bigr)\Bigl(1-\frac{C}{N}\Bigr)}`}
        reads={m("swing")}
        symbols={[{ tex: "s", meaning: s("s") }, { tex: String.raw`\bar R`, meaning: s("mean") }, marked, caught, fish]}
      />
      <p>{m("swing_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N_\pm &= S + \frac{a\,b}{c}\,e^{\pm 1.96\,\sigma} \\ \sigma &= \sqrt{\tfrac1a + \tfrac1b + \tfrac1c + \tfrac{c}{a\,b}} \end{aligned}`}
        reads={m("range")}
        symbols={[
          { tex: String.raw`N_\pm`, meaning: s("ends") },
          { tex: "S", meaning: s("S") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
        ]}
      />
      <Equation
        tex={String.raw`\hat N \approx \frac{1}{1-v}\left(M + \frac{N-M}{w}\right)`}
        reads={m("stray")}
        symbols={[guess, { tex: "v", meaning: s("v") }, { tex: "w", meaning: s("w") }, marked, fish]}
      />
    </>
  );
}

export function CapturefishComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("draw")}</p>
      <p>{c("chances")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CapturefishTrick({ start }: { start: CapturefishRequest | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("scatter")}</p>
      {start && <EffortView start={start} />}
      <p>{w("lean")}</p>
      <p>{w("never")}</p>
      <p>{w("history")}</p>
      <Onward words={w("poll_link")} to="polling" />
      <Onward words={w("guess_link")} to="guess" />
    </>
  );
}
