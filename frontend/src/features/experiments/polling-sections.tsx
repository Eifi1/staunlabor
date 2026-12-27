/**
 * The text below the play of "A thousand for eight million": `PollingModel`, `PollingComputed`, `PollingTrick`.
 *
 * Apart from `polling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `polling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MoreView, SizeView } from "./polling-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.polling.${part}.${key}`);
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

export function PollingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const wide = { tex: "M", meaning: s("M") };
  const result = { tex: "q", meaning: s("q") };
  const truth = { tex: "p", meaning: s("p") };
  const asked = { tex: "n", meaning: s("n") };
  const people = { tex: "N", meaning: s("N") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M = 1.96\,\sqrt{\frac{q\,(1-q)}{n}}`}
        reads={m("margin")}
        symbols={[wide, result, asked]}
      />
      <p>{m("root")}</p>
      <Equation
        tex={String.raw`M_N = M \cdot \sqrt{\frac{N-n}{N-1}}`}
        reads={m("finite")}
        symbols={[{ tex: "M_N", meaning: s("MN") }, wide, people, asked]}
      />
      <p>{m("vanishes")}</p>
      <Equation
        tex={String.raw`\bar q = \frac{p}{p + r\,(1-p)}`}
        reads={m("lean")}
        symbols={[{ tex: String.raw`\bar q`, meaning: s("mean") }, truth, { tex: "r", meaning: s("r") }]}
      />
      <Equation
        tex={String.raw`m = \frac{p\,(1-p)}{(\bar q - p)^2 + s^2}`}
        reads={m("worth")}
        symbols={[
          { tex: "m", meaning: s("m") },
          truth,
          { tex: String.raw`\bar q`, meaning: s("mean") },
          { tex: "s", meaning: s("s") },
        ]}
      />
    </>
  );
}

export function PollingComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("lot")}</p>
      <p>{c("eager")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PollingTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("numbers")}</p>
      <SizeView />
      <p>{w("lopsided")}</p>
      <MoreView />
      <p>{w("digest")}</p>
      <p>{w("why")}</p>
      <p>{w("today")}</p>
      <Onward words={w("villages_link")} to="smallvillages" />
      <Onward words={w("vote_link")} to="vote" />
    </>
  );
}
