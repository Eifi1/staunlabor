/**
 * The text below the play of "The hundred-year flood": `HundredfloodModel`, `HundredfloodComputed`, `HundredfloodTrick`.
 *
 * Apart from `hundredflood-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hundredflood-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CenturyView } from "./hundredflood-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hundredflood.${part}.${key}`);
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

export function HundredfloodModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const period = { tex: "T", meaning: s("T") };
  const years = { tex: "n", meaning: s("n") };
  const flow = { tex: "q_T", meaning: s("q") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P = 1 - \left(1 - \frac{1}{T}\right)^{n}`}
        reads={m("chance")}
        symbols={[{ tex: "P", meaning: s("P") }, period, years]}
      />
      <p>{m("example")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= -\ln\!\left(1 - \tfrac{1}{T}\right) \\ q_T &= \mu + \frac{\sigma}{\xi} \left( L^{-\xi} - 1 \right) \end{aligned}`}
        reads={m("river")}
        symbols={[
          flow,
          period,
          { tex: "L", meaning: s("L") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: String.raw`\xi`, meaning: s("xi") },
        ]}
      />
      <Equation
        tex={String.raw`P = 1 - (1 - p_1)(1 - p_2) \cdots (1 - p_n)`}
        reads={m("drift")}
        symbols={[{ tex: "P", meaning: s("P") }, { tex: String.raw`p_1, p_2, \ldots, p_n`, meaning: s("p") }, years]}
      />
      <Equation
        tex={String.raw`\hat q_T = m - \frac{\sqrt 6}{\pi}\, s\, \left( \gamma + \ln L \right)`}
        reads={m("reading")}
        symbols={[
          { tex: String.raw`\hat q_T`, meaning: s("estimate") },
          { tex: "m", meaning: s("m") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "L", meaning: s("L") },
        ]}
      />
      <Onward words={m("bus_link")} to="buswait" />
    </>
  );
}

export function HundredfloodComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("houses")}</p>
      <p>{c("record")}</p>
      <p>{c("bias")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HundredfloodTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <CenturyView />
      <p>{w("century")}</p>
      <p>{w("passau")}</p>
      <p>{w("few_years")}</p>
      <p>{w("drift")}</p>
      <Onward words={w("poll_link")} to="polling" />
    </>
  );
}
