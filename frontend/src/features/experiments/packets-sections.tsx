/**
 * The text below the picture in pieces: `PacketsModel`, `PacketsComputed`, `PacketsTrick`. The page holds the state and the
 * play, `packets-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./packets-views";
import type { Setup } from "./simulate/packets";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.packets.${part}.${key}`);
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

export function PacketsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("ways")}</p>
      <p>{m("answers")}</p>
      <p>{m("window")}</p>
      <Equation
        tex={String.raw`\begin{gathered} W \to W + 1 \quad (W < S) \\ W \to W + \frac{1}{W} \quad (W \ge S) \end{gathered}`}
        reads={m("grow")}
        symbols={[
          { tex: "W", meaning: s("W") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <Equation
        tex={String.raw`S = \max\left(\frac{F}{2},\, 2\right), \quad W \to S`}
        reads={m("halve")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "F", meaning: s("F") },
          { tex: "W", meaning: s("W") },
        ]}
      />
      <p>{m("silence")}</p>
      <Equation
        tex={String.raw`R \approx \frac{W}{T}`}
        reads={m("rate")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "1/s" },
          { tex: "W", meaning: s("W") },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("real")}</p>
      <Linked text={m("queue")} exhibit="queue" />
      <Linked text={m("hamming")} exhibit="hamming" />
    </>
  );
}

export function PacketsComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("clock")}</p>
      <p>{c("choice")}</p>
      <p>{c("chance")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: only the missing pieces go again, not the whole picture. */
export function PacketsTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`A = \frac{N}{1 - p}, \quad B = \frac{N}{(1 - p)^N}`}
        reads={w("sums")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "B", meaning: s("B") },
          { tex: "N", meaning: s("N") },
          { tex: "p", meaning: s("p") },
        ]}
      />
    </>
  );
}
