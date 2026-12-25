/**
 * The text below the play of six numbers and a lucky one: `LotteryModel`, `LotteryComputed`, `LotteryTrick`.
 *
 * Apart from `lottery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `lottery-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WaitChart } from "./lottery-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.lottery.${part}.${key}`);
}

export function LotteryModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} N = \binom{42}{6} \cdot 6 \\ \binom{42}{6} = \frac{42 \cdot 41 \cdot 40 \cdot 39 \cdot 38 \cdot 37}{6 \cdot 5 \cdot 4 \cdot 3 \cdot 2 \cdot 1} \end{gathered}`}
        reads={m("count")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\tbinom{42}{6}`, meaning: s("choose") },
        ]}
      />
      <Equation
        tex={String.raw`P(k) = \frac{\binom{6}{k}\,\binom{36}{6 - k}}{\binom{42}{6}}`}
        reads={m("matches")}
        symbols={[
          { tex: "P(k)", meaning: s("Pk") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\tbinom{6}{k}`, meaning: s("mine") },
          { tex: String.raw`\tbinom{36}{6 - k}`, meaning: s("others") },
        ]}
      />
      <p>{m("row")}</p>
      <Equation
        tex={String.raw`\bar{g} = \sum_{i = 3}^{8} \frac{g_i}{N_i} \approx 0.60`}
        reads={m("money")}
        symbols={[
          { tex: String.raw`\bar{g}`, meaning: s("g_mean"), unit: "CHF" },
          { tex: "i", meaning: s("i") },
          { tex: "g_i", meaning: s("g_i"), unit: "CHF" },
          { tex: "N_i", meaning: s("N_i") },
        ]}
      />
      <p>{m("rules")}</p>
      <p>{m("shared")}</p>
      <p>
        {m("album_link")} <TextLink href={exhibitEntry("album").path}>{t("experiments.exhibits.album.title")}</TextLink>
      </p>
    </>
  );
}

export function LotteryComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("draws")}</p>
      <Equation
        tex={String.raw`P_n = 1 - (1 - p)^n`}
        reads={c("by_then")}
        symbols={[
          { tex: "P_n", meaning: s("Pn") },
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("prizes")}</p>
      <p>{c("left_out")}</p>
      <p>{c("source")}</p>
    </>
  );
}

export function LotteryTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaitChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.lottery.wait.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`T = \frac{N}{104}`}
        reads={w("wait")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "a" },
          { tex: "N", meaning: s("N") },
          { tex: "104", meaning: s("year") },
        ]}
      />
      <p>{w("memory")}</p>
      <p>{w("life")}</p>
    </>
  );
}
