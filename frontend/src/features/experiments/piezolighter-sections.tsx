/**
 * The text below the play of the spark from a crystal: `PiezolighterModel`, `PiezolighterComputed`,
 * `PiezolighterTrick`.
 *
 * Apart from `piezolighter-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `piezolighter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./piezolighter-views";

/** A paragraph that ends in the name of another exhibit, a link to it. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function PiezolighterModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.piezolighter.model.${key}`);
  const s = (key: string) => t(`experiments.piezolighter.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`Q = d\,F`}
        reads={m("charge")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: "d", meaning: s("d"), unit: "C/N" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`C = \frac{\varepsilon A}{h}`}
        reads={m("capacitor")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "F/m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U = \frac{Q}{C} = \frac{d}{\varepsilon}\,\frac{F\,h}{A}`}
        reads={m("voltage")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "d", meaning: s("d"), unit: "C/N" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "F/m" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Linked text={m("quartz")} exhibit="quartz" />
    </>
  );
}

export function PiezolighterComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.piezolighter.computed.${key}`);
  const s = (key: string) => t(`experiments.piezolighter.symbols.${key}`);
  return (
    <>
      <p>{c("ceramic")}</p>
      <Equation
        tex={String.raw`U_d = E_d\,a`}
        reads={c("gap")}
        symbols={[
          { tex: "U_d", meaning: s("Ud"), unit: "V" },
          { tex: "E_d", meaning: s("Ed"), unit: "V/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} W = \tfrac12\,C\,(1 - k^2)\,U_d^2 \\[4pt] k^2 = \frac{d^2}{s\,\varepsilon} \end{gathered}`}
        reads={c("energy")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "k", meaning: s("k") },
          { tex: "U_d", meaning: s("Ud"), unit: "V" },
          { tex: "d", meaning: s("d"), unit: "C/N" },
          { tex: "s", meaning: s("s"), unit: "1/Pa" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "F/m" },
        ]}
      />
      <Equation
        tex={String.raw`y = s\,(1 - k^2)\,\frac{F\,h}{A}`}
        reads={c("squeeze")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "1/Pa" },
          { tex: "k", meaning: s("k") },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("real")}</p>
      <Linked text={c("air")} exhibit="spark" />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PiezolighterTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.piezolighter.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.piezolighter.trick.caption")}
        </figcaption>
      </figure>
      <p>{s("slow")}</p>
      <p>{s("gap")}</p>
    </>
  );
}
