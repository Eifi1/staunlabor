/**
 * The text below the play of the fridge left open: `FridgeopenModel`, `FridgeopenComputed`, `FridgeopenTrick`.
 *
 * Apart from `fridgeopen-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `fridgeopen-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GainChart } from "./fridgeopen-views";

/** A symbol of the page's equations: how it is set, its words' key and its unit. */
const SYMBOLS = {
  out: { tex: String.raw`\dot Q_2`, key: "out", unit: "W" },
  in: { tex: String.raw`\dot Q_1`, key: "in", unit: "W" },
  power: { tex: "P", key: "P", unit: "W" },
  cop: { tex: String.raw`\varepsilon`, key: "eps", unit: undefined },
  gain: { tex: "q", key: "q", unit: "W" },
  capacity: { tex: "C", key: "C", unit: "J/K" },
  temperature: { tex: "T", key: "T", unit: "°C" },
  surroundings: { tex: "T_0", key: "T0", unit: "°C" },
  loss: { tex: "K", key: "K", unit: "W/K" },
  time: { tex: "t", key: "t", unit: "s" },
  lag: { tex: String.raw`\tau`, key: "tau", unit: "s" },
  floor: { tex: "A", key: "A", unit: "m²" },
  perArea: { tex: "c_A", key: "cA", unit: "J/(K·m²)" },
};

/** The page's words, and an equation's legend from its symbols' names. */
function useWords() {
  const { t } = useTranslation();
  const legend = (...names: (keyof typeof SYMBOLS)[]) =>
    names.map((name) => {
      const { tex, key, unit } = SYMBOLS[name];
      return { tex, meaning: t(`experiments.fridgeopen.symbols.${key}`), unit };
    });
  return { w: (key: string) => t(`experiments.fridgeopen.${key}`), t, legend };
}

export function FridgeopenModel() {
  const { w, legend } = useWords();
  return (
    <>
      <p>{w("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot Q_1 &= \varepsilon\,P \\ \dot Q_2 &= \dot Q_1 + P \end{aligned}`}
        reads={w("model.moved")}
        symbols={legend("in", "out", "power", "cop")}
      />
      <Equation
        tex={String.raw`\begin{aligned} \text{(a)}\quad q &= \dot Q_2 - \dot Q_1 = P \\ \text{(b)}\quad q &= -\dot Q_1 = -\varepsilon\,P \end{aligned}`}
        reads={w("model.kept")}
        symbols={legend("gain", "out", "in", "power", "cop")}
      />
      <p>{w("model.answer")}</p>
      <p>{w("model.closed")}</p>
    </>
  );
}

export function FridgeopenComputed() {
  const { w, legend } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`C\,\frac{dT}{dt} = q - K\,(T - T_0)`}
        reads={w("computed.balance")}
        symbols={legend("capacity", "temperature", "time", "gain", "loss", "surroundings")}
      />
      <Equation
        tex={String.raw`\begin{gathered} T(t) = T_0 + \frac{q}{K}\left(1 - e^{-t/\tau}\right) \\[4pt] \tau = \frac{C}{K} \end{gathered}`}
        reads={w("computed.course")}
        symbols={legend("temperature", "time", "surroundings", "gain", "loss", "lag", "capacity")}
      />
      <Equation
        tex={String.raw`C = c_A\,A`}
        reads={w("computed.capacity")}
        symbols={legend("capacity", "perArea", "floor")}
      />
      <p>{w("computed.values")}</p>
      <p>{w("computed.stored")}</p>
      <p>{w("computed.left_out")}</p>
    </>
  );
}

export function FridgeopenTrick() {
  const { w, t } = useWords();
  return (
    <>
      <p>{w("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GainChart />
        <figcaption className="text-center text-caption text-muted">{w("trick.caption")}</figcaption>
      </figure>
      <p>{w("sweet.outdoors")}</p>
      <p>
        {w("sweet.links")}{" "}
        <TextLink href={exhibitEntry("heatpump").path}>{t("experiments.exhibits.heatpump.title")}</TextLink>
      </p>
    </>
  );
}
