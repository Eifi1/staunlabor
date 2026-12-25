/**
 * The text below the hundred drawers' play: `HundredprisonersModel`, `HundredprisonersComputed`, `HundredprisonersTrick`.
 *
 * Apart from `hundredprisoners-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `hundredprisoners-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hundredprisoners.${part}.${key}`);
}

export function HundredprisonersModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const players = { tex: "n", meaning: s("n") };
  const tries = { tex: "m", meaning: s("m") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`p_{\text{b}} = \left(\frac{m}{n}\right)^{n}`}
        reads={m("blind")}
        symbols={[{ tex: String.raw`p_{\text{b}}`, meaning: s("pb") }, tries, players]}
      />
      <p>{m("loops")}</p>
      <Equation
        tex={String.raw`p_k = \frac{1}{k}, \quad k > \frac{n}{2}`}
        reads={m("long")}
        symbols={[{ tex: "p_k", meaning: s("pk") }, { tex: "k", meaning: s("k") }, players]}
      />
      <Equation
        tex={String.raw`p = 1 - \sum_{k=m+1}^{n} \frac{1}{k}`}
        reads={m("sum")}
        symbols={[{ tex: "p", meaning: s("p") }, { tex: "k", meaning: s("k") }, tries, players]}
      />
      <Equation
        tex={String.raw`p > 1 - \ln 2 \approx 0.307`}
        reads={m("limit")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\ln`, meaning: s("ln") },
        ]}
      />
      <p>{m("fewer")}</p>
      <p>{m("swap")}</p>
      <p>{m("mean")}</p>
      <p>{m("history")}</p>
      <p>
        {m("more")} <TextLink href={exhibitEntry("birthday").path}>{t("experiments.exhibits.birthday.title")}</TextLink>
      </p>
    </>
  );
}

export function HundredprisonersComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("order")}</p>
      <p>{c("chart")}</p>
      <Equation
        tex={String.raw`q_s = \frac{1}{s} \sum_{k=1}^{\min(m,\,s)} q_{s-k}`}
        reads={c("share")}
        symbols={[
          { tex: "q_s", meaning: s("qs") },
          { tex: "s", meaning: s("s") },
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function HundredprisonersTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("same")}</p>
      <Equation
        tex={String.raw`F = n \cdot \frac{m}{n} = m`}
        reads={w("average")}
        symbols={[
          { tex: "F", meaning: s("F") },
          { tex: "n", meaning: s("n") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{w("lumped")}</p>
      <p>{w("answer")}</p>
    </>
  );
}
