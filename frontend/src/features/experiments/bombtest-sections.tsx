/**
 * The text below the play of the test without touching: `BombtestModel`, `BombtestComputed`, `BombtestTrick`.
 *
 * Apart from `bombtest-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `bombtest-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { EfficiencyChart } from "./bombtest-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bombtest.${part}.${key}`);
}

export function BombtestModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const N = { tex: "N", meaning: s("N") };
  const alpha = { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" };
  const T = { tex: "T", meaning: s("T") };
  const dark = { tex: "P_D", meaning: s("PD") };
  const swallowed = { tex: "P_S", meaning: s("PS") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`q = \sin^2\alpha, \quad \alpha = \frac{90^\circ}{N}`}
        reads={m("crossing")}
        symbols={[{ tex: "q", meaning: s("q") }, alpha, N]}
      />
      <Equation
        tex={String.raw`P_H = \sin^2(N\alpha) = 1`}
        reads={m("empty")}
        symbols={[{ tex: "P_H", meaning: s("PH") }, N, alpha]}
      />
      <Equation tex={String.raw`P_D = T^{N-1}\,(\cos^2\alpha)^N`} reads={m("dark")} symbols={[dark, T, N, alpha]} />
      <Equation
        tex={String.raw`P_S = q \sum_{k=1}^{N-1} (T\cos^2\alpha)^{k-1}`}
        reads={m("swallowed")}
        symbols={[swallowed, { tex: "q", meaning: s("q") }, T, alpha, N, { tex: "k", meaning: s("k") }]}
      />
      <Equation
        tex={String.raw`\eta = \frac{P_D}{P_D + P_S}`}
        reads={m("efficiency")}
        symbols={[{ tex: String.raw`\eta`, meaning: s("eta") }, dark, swallowed]}
      />
      <p>{m("touch")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function BombtestComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} o' &= o\cos\alpha - u\sin\alpha \\ u' &= o\sin\alpha + u\cos\alpha \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "o,\\ u", meaning: s("before") },
          { tex: "o',\\ u'", meaning: s("after") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{c("sensor")}</p>
      <p>{c("photons")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BombtestTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("waves")}</p>
      <p>{w("price")}</p>
      <p>{w("chain")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <EfficiencyChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.bombtest.trick_chart.caption")}
        </figcaption>
      </figure>
      <p>{w("real")}</p>
      <p>
        {w("zeno_link")}{" "}
        <TextLink href={exhibitEntry("quantumzeno").path}>{t("experiments.exhibits.quantumzeno.title")}</TextLink>
      </p>
      <p>
        {w("electrons_link")}{" "}
        <TextLink href={exhibitEntry("electrons").path}>{t("experiments.exhibits.electrons.title")}</TextLink>
      </p>
    </>
  );
}
