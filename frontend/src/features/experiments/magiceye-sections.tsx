/**
 * The text below the pattern's play: `MagiceyeModel`, `MagiceyeComputed`, `MagiceyeTrick`.
 *
 * Apart from `magiceye-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `magiceye-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DepthChart } from "./magiceye-views";
import type { Setup } from "./simulate/magiceye";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.magiceye.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** Where the lines of sight meet, behind the page and before it, and what one dot changes. */
function DepthEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{s}{e} = \frac{d}{D + d} \ \Rightarrow\ d = \frac{D\,s}{e - s}`}
        reads={m("behind")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "mm" },
          { tex: "e", meaning: s("e"), unit: "mm" },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\Delta d \approx \frac{D\,e}{(e - s)^2}\,\Delta s`}
        reads={m("step")}
        symbols={[
          { tex: String.raw`\Delta d`, meaning: s("dd"), unit: "mm" },
          { tex: String.raw`\Delta s`, meaning: s("ds"), unit: "mm" },
        ]}
      />
      <p>{m("step_numbers")}</p>
      <Equation
        tex={String.raw`\frac{s}{e} = \frac{q}{D - q} \ \Rightarrow\ q = \frac{D\,s}{e + s}`}
        reads={m("crossed")}
        symbols={[{ tex: "q", meaning: s("q"), unit: "mm" }]}
      />
      <p>{m("crossed_numbers")}</p>
    </>
  );
}

export function MagiceyeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <DepthEquations />
      <p>{m("farther")}</p>
      <p>{m("focus")}</p>
      <p>{m("people")}</p>
      <Linked text={m("depth_link")} exhibit="depth" />
      <Linked text={m("pulfrich_link")} exhibit="pulfrich" />
    </>
  );
}

export function MagiceyeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`c(x) = c\big(x - 80 + n(x)\big)`}
        reads={c("colour")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "x", meaning: s("x") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("hidden")}</p>
      <p>{c("chance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MagiceyeTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("repeat")}</p>
      <p>{w("gaze")}</p>
      <p>{w("one_eye")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <DepthChart setup={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
