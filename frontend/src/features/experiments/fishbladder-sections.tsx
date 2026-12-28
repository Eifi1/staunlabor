/**
 * The text below the play on the fish and its bubble of gas: `FishbladderModel`, `FishbladderComputed`, `FishbladderTrick`. The page holds
 * the state and the play, `fishbladder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SizeChart } from "./fishbladder-views";

/** The trick's two fishes: in balance near the surface, and deep. */
const TWO_FISHES = [10, 60];

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fishbladder.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    right: { tex: "V_n", meaning: s("Vn"), unit: "ml" },
    volume: { tex: "V", meaning: s("V"), unit: "ml" },
    water: { tex: String.raw`\varrho_w`, meaning: s("rw"), unit: "kg/m³" },
    pressure: { tex: "P", meaning: s("P"), unit: "atm" },
    balance: { tex: "P_0", meaning: s("P0"), unit: "atm" },
    blood: { tex: "Q", meaning: s("Q"), unit: "ml/min" },
    oxygen: { tex: "c", meaning: s("c") },
    share: { tex: String.raw`\delta`, meaning: s("delta") },
    leak: { tex: "G", meaning: s("G"), unit: "ml/(min·atm)" },
    taken: { tex: String.raw`\dot V_-`, meaning: s("taken"), unit: "ml/min" },
    brought: { tex: String.raw`\dot V_+`, meaning: s("brought"), unit: "ml/min" },
  };
}

/** The size that balances, the pressure, the size the gas has, and the push. */
function BladderEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`V_n = M\left(\frac{1}{\varrho_w} - \frac{1}{\varrho_f}\right)`}
        reads={m("right")}
        symbols={[
          by.right,
          { tex: "M", meaning: s("M"), unit: "kg" },
          by.water,
          { tex: String.raw`\varrho_f`, meaning: s("rf"), unit: "kg/m³" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`P = 1 + \frac{z}{10}`}
        reads={m("pressure")}
        symbols={[by.pressure, { tex: "z", meaning: s("z"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`V = V_n\,\frac{P_0}{P}`}
        reads={m("boyle")}
        symbols={[by.volume, by.right, by.balance, by.pressure]}
      />
      <Equation
        tex={String.raw`B = (V - V_n)\,\varrho_w\,g`}
        reads={m("push")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "N" },
          by.volume,
          by.right,
          by.water,
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

/** What the blood takes away and what the gland brings. */
function GasEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \dot V_- &= Q\,k\left(\frac{s\,(P - 1)}{\delta} + c\,h\right) \\ &\quad + G\,(P - 1) \end{aligned}`}
        reads={m("taken")}
        symbols={[
          by.taken,
          by.blood,
          { tex: "k", meaning: s("k") },
          { tex: "s", meaning: s("s"), unit: "1/atm" },
          by.pressure,
          by.share,
          by.oxygen,
          { tex: "h", meaning: s("h") },
          by.leak,
        ]}
      />
      <Equation
        tex={String.raw`\dot V_+ = \frac{Q\,r\,c\,e}{\delta} - G\,(P - 1)`}
        reads={m("brought")}
        symbols={[
          by.brought,
          by.blood,
          { tex: "r", meaning: s("r") },
          by.oxygen,
          { tex: "e", meaning: s("e") },
          by.share,
          by.leak,
          by.pressure,
        ]}
      />
    </>
  );
}

export function FishbladderModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <BladderEquations />
      <p>{m("gas")}</p>
      <GasEquations />
      <p>{m("rates")}</p>
      <p>{m("fins")}</p>
      <p>{m("nature")}</p>
    </>
  );
}

export function FishbladderComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  const either = { tex: String.raw`\dot V`, meaning: c("either"), unit: "ml/min" };
  return (
    <>
      <p>{c("one_depth")}</p>
      <Equation
        tex={String.raw`t = \frac{V_n\,|P_0 - P|}{\dot V}`}
        reads={c("time")}
        symbols={[{ tex: "t", meaning: s("t"), unit: "min" }, by.right, by.balance, by.pressure, either]}
      />
      <Equation
        tex={String.raw`V_n\,\frac{dP}{dt} = -\dot V_-(P)`}
        reads={c("slow")}
        symbols={[by.right, by.pressure, { tex: "t", meaning: s("t"), unit: "min" }, by.taken]}
      />
      <p>{c("blood")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FishbladderTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("away")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SizeChart balances={TWO_FISHES} label={t("experiments.fishbladder.view_two")} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("shallow")}</p>
      <p>{w("asymmetry")}</p>
      <p>{w("rockfish")}</p>
      <p>
        {w("diver")} <TextLink href={exhibitEntry("diver").path}>{t("experiments.exhibits.diver.title")}</TextLink>
      </p>
    </>
  );
}
