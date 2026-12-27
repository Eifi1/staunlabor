/**
 * The text below the leap year's play: `LeapyearModel`, `LeapyearComputed`, `LeapyearTrick`.
 *
 * Apart from `leapyear-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `leapyear-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.leapyear.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LeapyearModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`d = n\,T - (365\,n + L)`}
        reads={m("drift")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "d" },
          { tex: "n", meaning: s("n") },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "L", meaning: s("L"), unit: "d" },
        ]}
      />
      <p>{m("none")}</p>
      <p>{m("julian")}</p>
      <p>{m("reform")}</p>
      <Equation
        tex={String.raw`\bar{Y} = 365 + \tfrac{1}{4} - \tfrac{1}{100} + \tfrac{1}{400} = 365.2425`}
        reads={m("gregorian")}
        symbols={[{ tex: String.raw`\bar{Y}`, meaning: s("Y"), unit: "d" }]}
      />
      <Equation
        tex={String.raw`N = \frac{1}{\lvert T - \bar{Y} \rvert}`}
        reads={m("apart")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: String.raw`\bar{Y}`, meaning: s("Y"), unit: "d" },
        ]}
      />
      <p>{m("wavers")}</p>
      <p>{m("real")}</p>
      <Linked text={m("seasons")} exhibit="seasons" />
      <Linked text={m("analemma")} exhibit="analemma" />
      <Linked text={m("precession")} exhibit="precession" />
    </>
  );
}

export function LeapyearComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`L = \left\lfloor \frac{n\,k}{m} \right\rfloor`}
        reads={c("own")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "d" },
          { tex: "n", meaning: s("n") },
          { tex: "k", meaning: s("k") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function LeapyearTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("fraction")}</p>
      <p>{w("closer")}</p>
    </>
  );
}
