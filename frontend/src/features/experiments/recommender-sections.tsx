/**
 * The text below the play of "Who likes what you like": `RecommenderModel`, `RecommenderComputed`, `RecommenderTrick`.
 *
 * Apart from `recommender-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `recommender-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PushView } from "./recommender-views";
import type { Guess, Table } from "./simulate/recommender";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.recommender.${part}.${key}`);
}

export function RecommenderModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const likeness = { tex: "w", meaning: s("w") };
  const mine = { tex: String.raw`\bar a`, meaning: s("abar") };
  const theirs = { tex: String.raw`\bar b`, meaning: s("bbar") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`w = \frac{\sum (a-\bar a)(b-\bar b)}{\sqrt{\sum (a-\bar a)^2\,\sum (b-\bar b)^2}}`}
        reads={m("likeness")}
        symbols={[likeness, { tex: "a", meaning: s("a") }, mine, { tex: "b", meaning: s("b") }, theirs]}
      />
      <Equation
        tex={String.raw`\hat a = \bar a + \frac{\sum w\,(b_6-\bar b)}{\sum |w|}`}
        reads={m("guess")}
        symbols={[
          { tex: String.raw`\hat a`, meaning: s("guess") },
          mine,
          likeness,
          { tex: "b_6", meaning: s("b6") },
          theirs,
        ]}
      />
      <p>{m("history")}</p>
      <p>{m("factors")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r = {} & \mu + f + s \\ & + p_1 q_1 + p_2 q_2 \end{aligned}`}
        reads={m("hidden")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "f", meaning: s("f") },
          { tex: "s", meaning: s("s") },
          { tex: "p_1, p_2", meaning: s("p") },
          { tex: "q_1, q_2", meaning: s("q") },
        ]}
      />
      <p>{m("prize")}</p>
      <p>{m("real")}</p>
      <p>{m("bubble")}</p>
      <p>
        {m("guess_link")} <TextLink href={exhibitEntry("guess").path}>{t("experiments.exhibits.guess.title")}</TextLink>
      </p>
      <p>
        {m("pagerank_link")}{" "}
        <TextLink href={exhibitEntry("pagerank").path}>{t("experiments.exhibits.pagerank.title")}</TextLink>
      </p>
    </>
  );
}

export function RecommenderComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("town")}</p>
      <Equation
        tex={String.raw`F = \sqrt{\frac{1}{n}\sum (\hat a - a)^2}`}
        reads={c("miss")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\hat a`, meaning: s("guess") },
          { tex: "a", meaning: s("given") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function RecommenderTrick({ table, said }: { table: Table; said: Guess | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("opposite")}</p>
      {said?.value == null ? (
        <p className="text-sm text-secondary">{w("none")}</p>
      ) : (
        <figure className="mx-auto w-full max-w-md space-y-1">
          <PushView table={table} said={said} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("own_mean")}</p>
      <p>{w("few")}</p>
      <p>{w("same")}</p>
    </>
  );
}
