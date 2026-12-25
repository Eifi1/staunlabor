/**
 * The text below the banana's play: `BananaModel`, `BananaComputed`, `BananaTrick`.
 *
 * Apart from `banana-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `banana-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SurplusChart } from "./banana-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Meal } from "./simulate/banana";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.banana.${part}.${key}`);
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

export function BananaModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`A = \frac{\ln 2}{T}\,\frac{a\,m}{M}\,N_A`}
        reads={m("activity")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "Bq" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "a", meaning: s("a") },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "N_A", meaning: s("NA"), unit: "1/mol" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("surplus_intro")}</p>
      <Equation
        tex={String.raw`E(t) = E_0\,2^{-t/\tau}`}
        reads={m("surplus")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "Bq" },
          { tex: "E_0", meaning: s("E0"), unit: "Bq" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "h" },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{h}{K}\,E_0\,\frac{\tau}{\ln 2}`}
        reads={m("dose")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "µSv" },
          { tex: "h", meaning: s("h"), unit: "µSv·kg/(a·Bq)" },
          { tex: "K", meaning: s("K"), unit: "kg" },
          { tex: "E_0", meaning: s("E0"), unit: "Bq" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "a" },
        ]}
      />
      <p>{m("official")}</p>
      <p>{m("real")}</p>
      <Linked text={m("geiger")} exhibit="geiger" />
      <Linked text={m("radon")} exhibit="radon" />
    </>
  );
}

export function BananaComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\Delta t = -\frac{\ln(1 - u)}{A}`}
        reads={c("wait")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("wait"), unit: "s" },
          { tex: "u", meaning: s("u") },
          { tex: "A", meaning: s("A"), unit: "Bq" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function BananaTrick({ meal }: { meal: Meal | null }) {
  const w = useWords("sweet");
  const s = useWords("symbols");
  const chart = useWords("chart");
  return (
    <>
      <p>{w("level")}</p>
      <Equation
        tex={String.raw`t^* = \frac{E_0}{A_K}\,\frac{\tau}{\ln 2}`}
        reads={w("like")}
        symbols={[
          { tex: "t^*", meaning: s("tstar"), unit: "s" },
          { tex: "E_0", meaning: s("E0"), unit: "Bq" },
          { tex: "A_K", meaning: s("AK"), unit: "Bq" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      {meal && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SurplusChart meal={meal} />
          <figcaption className="text-center text-caption text-muted">{chart("caption")}</figcaption>
        </figure>
      )}
      <p>{w("why")}</p>
    </>
  );
}
