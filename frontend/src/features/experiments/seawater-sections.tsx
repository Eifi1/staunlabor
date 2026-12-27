/**
 * The text below the play on drinking water from the sea: `SeawaterModel`, `SeawaterComputed`, `SeawaterTrick`.
 *
 * Apart from `seawater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `seawater-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PriceView } from "./seawater-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.seawater.${part}.${key}`);
}

/** The symbols more than one formula has. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    counter: { tex: String.raw`\pi_0`, meaning: s("pi0"), unit: "Pa" },
    push: { tex: "P", meaning: s("P"), unit: "Pa" },
    share: { tex: "Y", meaning: s("Y") },
  };
}

export function SeawaterModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const { s, counter, push, share } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\pi_0 = i\,c\,R\,T`}
        reads={m("osmotic")}
        symbols={[
          counter,
          { tex: "i", meaning: s("i") },
          { tex: "c", meaning: s("c"), unit: "mol/m³" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P &= \frac{\pi_0}{1 - Y} \\ Y &= 1 - \frac{\pi_0}{P} \end{aligned}`}
        reads={m("share")}
        symbols={[push, counter, share]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`W_\mathrm{min} = \frac{\pi_0}{Y}\,\ln\frac{1}{1 - Y}`}
        reads={m("least")}
        symbols={[{ tex: String.raw`W_\mathrm{min}`, meaning: s("Wmin"), unit: "J/m³" }, counter, share]}
      />
      <p>{m("least_numbers")}</p>
      <Equation
        tex={String.raw`W = \frac{P\,\bigl(1 - \eta_\mathrm{x}\,(1 - Y)\bigr)}{\eta_\mathrm{p}\,Y}`}
        reads={m("plant")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J/m³" },
          push,
          { tex: String.raw`\eta_\mathrm{x}`, meaning: s("exchanger") },
          share,
          { tex: String.raw`\eta_\mathrm{p}`, meaning: s("pump") },
        ]}
      />
      <p>{m("plant_numbers")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("osmosis").path}>{t("experiments.exhibits.osmosis.title")}</TextLink>
      </p>
    </>
  );
}

export function SeawaterComputed() {
  const c = useWords("computed");
  const { s, counter, push, share } = useSymbols();
  return (
    <>
      <p>{c("piston")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}Y}{\mathrm{d}t} = k\,\Bigl(P - \frac{\pi_0}{1 - Y}\Bigr)`}
        reads={c("course")}
        symbols={[
          share,
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "k", meaning: s("k"), unit: "1/(Pa·s)" },
          push,
          counter,
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SeawaterTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PriceView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.seawater.price.caption")}
        </figcaption>
      </figure>
      <p>{w("steps")}</p>
      <p>{w("choice")}</p>
      <p>{w("brine")}</p>
    </>
  );
}
