/**
 * The text below the play of "The best schools are small, and the worst too": `SmallvillagesModel`, `SmallvillagesComputed`,
 * `SmallvillagesTrick`.
 *
 * Apart from `smallvillages-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `smallvillages-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ChanceView } from "./smallvillages-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.smallvillages.${part}.${key}`);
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

export function SmallvillagesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const pupils = { tex: "n", meaning: s("n") };
  const chance = { tex: "p", meaning: s("p") };
  const spread = { tex: String.raw`\sigma`, meaning: s("sigma") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P(k) = \binom{n}{k}\, p^k\, (1-p)^{n-k}`}
        reads={m("binomial")}
        symbols={[{ tex: "P(k)", meaning: s("P") }, { tex: "k", meaning: s("k") }, pupils, chance]}
      />
      <Equation
        tex={String.raw`\sigma = \sqrt{\frac{p\,(1-p)}{n}}`}
        reads={m("spread")}
        symbols={[spread, chance, pupils]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`p - 3\sigma \;\le\; \frac{k}{n} \;\le\; p + 3\sigma`}
        reads={m("funnel")}
        symbols={[{ tex: "k/n", meaning: s("share") }, chance, spread]}
      />
      <p>{m("real")}</p>
      <Onward words={m("galton_link")} to="galton" />
    </>
  );
}

export function SmallvillagesComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("league")}</p>
      <p>{c("years")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SmallvillagesTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <ChanceView />
      <p>{w("long_run")}</p>
      <p>{w("hospitals")}</p>
      <p>{w("counties")}</p>
      <p>{w("schools")}</p>
      <p>{w("judge")}</p>
      <Onward words={w("regression_link")} to="regression" />
    </>
  );
}
