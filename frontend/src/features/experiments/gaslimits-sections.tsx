/**
 * The text below the play on a gas's limits: `GaslimitsModel`, `GaslimitsComputed`, `GaslimitsTrick`. The page holds the state
 * and the play, `gaslimits-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BurnableChart } from "./gaslimits-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.gaslimits.${part}.${key}`);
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

export function GaslimitsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("not_even")}</p>
      <p>{m("smell")}</p>
      <p>{m("advice")}</p>
      <Equation
        tex={String.raw`G = \frac{c}{100\,\%}\,V`}
        reads={m("litres")}
        symbols={[
          { tex: "G", meaning: s("G"), unit: "L" },
          { tex: "c", meaning: s("c"), unit: "%" },
          { tex: "V", meaning: s("V"), unit: "L" },
        ]}
      />
      <Equation
        tex={String.raw`C = \frac{100\,\%}{1 + 4.773\,\nu}`}
        reads={m("exact")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "%" },
          { tex: String.raw`\nu`, meaning: s("nu") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Linked text={m("net")} exhibit="fireflame" />
      <Linked text={m("nose")} exhibit="faintsmell" />
    </>
  );
}

export function GaslimitsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`c(n) = c_0\,e^{-n}`}
        reads={c("airing")}
        symbols={[
          { tex: "c(n)", meaning: s("cn"), unit: "%" },
          { tex: "c_0", meaning: s("c0"), unit: "%" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L &\approx 0.55\,C \\ U &\approx 4.8\,\sqrt{C} \end{aligned}`}
        reads={c("rule")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "%" },
          { tex: "U", meaning: s("U"), unit: "%" },
          { tex: "C", meaning: s("C"), unit: "%" },
        ]}
      />
      <p>{c("hydrogen")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GaslimitsTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BurnableChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("crossing")}</p>
    </>
  );
}
