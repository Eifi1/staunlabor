/**
 * The text below the play of the page of the many tests: `TwentytestsModel`, `TwentytestsComputed`, `TwentytestsTrick`.
 *
 * Apart from `twentytests-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `twentytests-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RiskChart } from "./twentytests-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.twentytests.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["bayestest", "planeholes"] as const;

export function TwentytestsModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const alpha = { tex: String.raw`\alpha`, meaning: s("alpha") };
  const many = { tex: "m", meaning: s("m") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = \sigma\,\sqrt{\frac{2}{n}}`}
        reads={m("error")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "ms" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "ms" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`P = 1 - (1 - \alpha)^m`}
        reads={m("any")}
        symbols={[{ tex: "P", meaning: s("P") }, alpha, many]}
      />
      <Equation
        tex={String.raw`\bar{k} = m\,\alpha`}
        reads={m("average")}
        symbols={[{ tex: String.raw`\bar{k}`, meaning: s("k") }, many, alpha]}
      />
      <Equation
        tex={String.raw`\alpha' = \frac{\alpha}{m}`}
        reads={m("strict")}
        symbols={[{ tex: String.raw`\alpha'`, meaning: s("strict") }, alpha, many]}
      />
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function TwentytestsComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("invented")}</p>
      <p>{c("draw")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TwentytestsTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <RiskChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.twentytests.chart.caption")}
        </figcaption>
      </figure>
      <p>{w("again")}</p>
      <p>{w("strict")}</p>
      <p>{w("salmon")}</p>
      <p>{w("comic")}</p>
    </>
  );
}
