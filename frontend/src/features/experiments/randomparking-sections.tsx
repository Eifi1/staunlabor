/**
 * The text below the play of random parking: `RandomparkingModel`, `RandomparkingComputed`, `RandomparkingTrick`.
 *
 * Apart from `randomparking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `randomparking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { FillingChart } from "./randomparking-views";
import { DISCS_COVERED, LONDON_GAPS, LONDON_MEAN_CM } from "./simulate/randomparking";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.randomparking.${part}.${key}`, o);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["packing", "parking", "poissonrain"] as const;

export function RandomparkingModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`M(L) = m\,(L + 1) - 1`}
        reads={m("average")}
        symbols={[
          { tex: "M(L)", meaning: s("M") },
          { tex: "L", meaning: s("L") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <Equation
        tex={String.raw`m - \theta(a) \approx \frac{0.315}{a}`}
        reads={m("late")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\theta(a)`, meaning: s("theta") },
          { tex: "a", meaning: s("a") },
        ]}
      />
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

export function RandomparkingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("draws")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \theta(a) = \int_0^a e^{-2 f(u)}\,du \\ f(u) = \int_0^u \frac{1 - e^{-v}}{v}\,dv \end{gathered}`}
        reads={c("filling")}
        symbols={[
          { tex: String.raw`\theta(a)`, meaning: s("theta") },
          { tex: "a", meaning: s("a") },
          { tex: "f(u)", meaning: s("f") },
          { tex: "u", meaning: s("u") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{c("others")}</p>
      <p>{c("sources")}</p>
    </>
  );
}

export function RandomparkingTrick() {
  const locale = useLocale();
  const w = useWords("sweet");
  const f = useWords("filling");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("slow")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FillingChart />
        <figcaption className="text-center text-caption text-muted">{f("caption")}</figcaption>
      </figure>
      <p>{w("bays")}</p>
      <p>
        {w("london", {
          gaps: formatNumber(LONDON_GAPS, 0, locale),
          width: formatNumber(LONDON_MEAN_CM, 0, locale),
        })}
      </p>
      <p>{w("molecules", { discs: formatNumber(100 * DISCS_COVERED, 1, locale) })}</p>
    </>
  );
}
