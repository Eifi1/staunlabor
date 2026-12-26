/**
 * The text below the play of "Protected without a jab": `HerdimmunityModel`, `HerdimmunityComputed`, `HerdimmunityTrick`.
 *
 * Apart from `herdimmunity-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `herdimmunity-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { HerdimmunityRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ThresholdView } from "./herdimmunity-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.herdimmunity.${part}.${key}`);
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

export function HerdimmunityModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const r0 = { tex: "R_0", meaning: s("r0") };
  const enough = { tex: "p_c", meaning: s("pc") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} R_0\,(1 - p) < 1 \\ p > p_c = 1 - \frac{1}{R_0} \end{gathered}`}
        reads={m("threshold")}
        symbols={[r0, { tex: "p", meaning: s("p") }, enough]}
      />
      <p>{m("threshold_numbers")}</p>
      <Equation
        tex={String.raw`V_c = \frac{p_c}{E}`}
        reads={m("effect")}
        symbols={[{ tex: "V_c", meaning: s("vc") }, enough, { tex: "E", meaning: s("e") }]}
      />
      <p>{m("effect_numbers")}</p>
      <Equation
        tex={String.raw`R = R_0\,q`}
        reads={m("met")}
        symbols={[{ tex: "R", meaning: s("r") }, r0, { tex: "q", meaning: s("q") }]}
      />
      <p>{m("met_numbers")}</p>
      <Onward words={m("epidemic_link")} to="epidemic" />
    </>
  );
}

export function HerdimmunityComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("town")}</p>
      <Equation
        tex={String.raw`P(k) = \frac{R_0^{\,k}}{k!}\,e^{-R_0}`}
        reads={c("lot")}
        symbols={[
          { tex: "P(k)", meaning: s("pk") },
          { tex: "k", meaning: s("k") },
          { tex: "R_0", meaning: s("r0") },
          { tex: "e", meaning: s("euler") },
        ]}
      />
      <p>{c("hundred")}</p>
      <p>{c("mean")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HerdimmunityTrick({ setup }: { setup?: HerdimmunityRequest }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("town")}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <ThresholdView setup={setup} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("clusters")}</p>
      <p>{w("truelove")}</p>
      <p>{w("who")}</p>
      <Onward words={w("friends_link")} to="friendsfriends" />
    </>
  );
}
