/**
 * The text below the play of the eight rules: `EightrulesModel`, `EightrulesComputed`, `EightrulesTrick`.
 *
 * Apart from `eightrules-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `eightrules-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { BLACK_IN_A_BILLION, PRIZE_DOLLARS } from "./simulate/eightrules";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.eightrules.${part}.${key}`, o);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["conway", "jam", "runs"] as const;

export function EightrulesModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} N = \sum_{k=0}^{7} 2^k\,s_k \\ k = 4l + 2m + r \end{gathered}`}
        reads={m("number")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "k", meaning: s("k") },
          { tex: "s_k", meaning: s("s") },
          { tex: "l, m, r", meaning: s("lmr") },
        ]}
      />
      <Equation
        tex={String.raw`m' = l \oplus (m \lor r)`}
        reads={m("thirty")}
        symbols={[
          { tex: "m'", meaning: s("below") },
          { tex: "l, m, r", meaning: s("lmr") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
          { tex: String.raw`\lor`, meaning: s("or") },
        ]}
      />
      <Equation
        tex={String.raw`B_{90}(n) = 2^{e(n)}`}
        reads={m("ninety")}
        symbols={[
          { tex: "B_{90}(n)", meaning: s("B") },
          { tex: "n", meaning: s("n") },
          { tex: "e(n)", meaning: s("e") },
        ]}
      />
      <p>{m("others")}</p>
      <p>{m("left_out")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function EightrulesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("starts")}</p>
      <Equation
        tex={String.raw`|U(n)| \le 2\sqrt{n}`}
        reads={c("coin")}
        symbols={[
          { tex: "U(n)", meaning: s("U") },
          { tex: "n", meaning: s("tosses") },
        ]}
      />
      <p>{c("repeats")}</p>
      <p>{c("sources")}</p>
    </>
  );
}

export function EightrulesTrick() {
  const locale = useLocale();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("tests", { black: formatNumber(BLACK_IN_A_BILLION, 0, locale) })}</p>
      <p>{w("open", { prize: formatNumber(PRIZE_DOLLARS, 0, locale) })}</p>
      <p>{w("few")}</p>
      <p>{w("shell")}</p>
    </>
  );
}
