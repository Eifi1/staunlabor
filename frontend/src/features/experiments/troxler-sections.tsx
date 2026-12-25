/**
 * The text below the vanishing ring's play: `TroxlerModel`, `TroxlerComputed`, `TroxlerTrick`.
 *
 * Apart from `troxler-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `troxler-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Ring } from "./simulate/troxler";
import { EdgeView, WaitChart } from "./troxler-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.troxler.${part}.${key}`);
}

function LinkLine({ words, exhibit }: { words: string; exhibit: "afterimage" | "blindspot" }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What fades, and what a jump brings back. */
function EdgeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`v = k\,e^{-t/\tau}, \qquad t_0 = \tau \ln k`}
        reads={m("fade")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: "k", meaning: s("k") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`q = \min\left(1, \frac{a}{w}\right)`}
        reads={m("jump")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "w", meaning: s("w"), unit: "°" },
        ]}
      />
    </>
  );
}

/** The pause it takes, and how long one waits for it. */
function PauseEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`g = \tau \ln(k\,q) - s\,(d - 4°)`}
        reads={m("pause")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "k", meaning: s("k") },
          { tex: "q", meaning: s("q") },
          { tex: "s", meaning: s("s"), unit: "s/°" },
          { tex: "d", meaning: s("d"), unit: "°" },
        ]}
      />
      <p>{m("pause_ends")}</p>
      <Equation
        tex={String.raw`T = t_0 + \frac{e^{f g} - 1}{f} - g`}
        reads={m("wait")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "t_0", meaning: s("t0"), unit: "s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "g", meaning: s("g"), unit: "s" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

export function TroxlerModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <EdgeEquations />
      <PauseEquations />
      <p>{m("study")}</p>
      <p>{m("dispute")}</p>
      <LinkLine words={m("afterimage")} exhibit="afterimage" />
      <LinkLine words={m("blindspot")} exhibit="blindspot" />
    </>
  );
}

export function TroxlerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}v}{\mathrm{d}t} = -\frac{v}{\tau}`}
        reads={c("rate")}
        symbols={[
          { tex: "v", meaning: s("v") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TroxlerTrick({ ring }: { ring: Ring | null }) {
  const w = useWords("sweet");
  const edge = useWords("edge");
  const wait = useWords("wait");
  return (
    <>
      <p>{w("change")}</p>
      {ring && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EdgeView edgeDeg={ring.edge_deg} />
          <figcaption className="text-center text-caption text-muted">{edge("caption")}</figcaption>
        </figure>
      )}
      <p>{w("pause")}</p>
      {ring && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaitChart ring={ring} />
          <figcaption className="text-center text-caption text-muted">{wait("caption")}</figcaption>
        </figure>
      )}
      <p>{w("model")}</p>
    </>
  );
}
