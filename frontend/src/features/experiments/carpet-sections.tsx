/**
 * The text below the play on the unrolling carpet: `CarpetModel`, `CarpetComputed`, `CarpetTrick`. The page holds the state and the play,
 * `carpet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SharesChart } from "./carpet-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/carpet";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.carpet.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    length: { tex: "L", meaning: s("L"), unit: "m" },
    first: { tex: "R", meaning: s("R"), unit: "m" },
    share: { tex: "s", meaning: s("s") },
    speed: { tex: "v", meaning: s("v"), unit: "m/s" },
    nudge: { tex: "v_0", meaning: s("v0"), unit: "m/s" },
    gravity: { tex: "g", meaning: s("g"), unit: "m/s²" },
    rolling: { tex: "m", meaning: s("m"), unit: "kg" },
    resist: { tex: "C", meaning: s("C") },
  };
}

/** The roll, its energy of motion and the balance. */
function EnergyEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`R = \sqrt{\frac{L\,d}{\pi}}`}
        reads={m("radius")}
        symbols={[by.first, by.length, { tex: "d", meaning: s("d"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`E = \tfrac{1}{2}\,m v^2 + \tfrac{1}{4}\,m v^2 = \tfrac{3}{4}\,m v^2`}
        reads={m("rolling")}
        symbols={[{ tex: "E", meaning: s("E"), unit: "J" }, by.rolling, by.speed]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tfrac{3}{4}\,s^2 v^2 = {} & \tfrac{3}{4}\,v_0^2 \\ & {} + g R\,(1 - s^3) \end{aligned}`}
        reads={m("balance")}
        symbols={[by.share, by.speed, by.nudge, by.gravity, by.first]}
      />
      <Equation
        tex={String.raw`v = \frac{1}{s}\,\sqrt{v_0^2 + \tfrac{4}{3}\,g R\,(1 - s^3)}`}
        reads={m("speed")}
        symbols={[by.speed, by.share, by.nudge, by.gravity, by.first]}
      />
    </>
  );
}

/** The resistance, and the size from which the roll gains against it. */
function ResistanceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex="F = C\,m\,g"
        reads={m("force")}
        symbols={[{ tex: "F", meaning: s("F"), unit: "N" }, by.resist, by.rolling, by.gravity]}
      />
      <Equation
        tex={String.raw`s < \frac{3\,R}{2\,C\,L}`}
        reads={m("gains")}
        symbols={[by.share, by.first, by.resist, by.length]}
      />
    </>
  );
}

export function CarpetModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <EnergyEquations />
      <p>{m("numbers")}</p>
      <p>{m("end")}</p>
      <p>{m("resistance")}</p>
      <ResistanceEquations />
      <p>{m("braked")}</p>
      <p>{m("momentum")}</p>
    </>
  );
}

export function CarpetComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\frac{dx}{dt} = v,\quad x = L\,(1 - s^2)`}
        reads={c("way")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          by.speed,
          by.length,
          by.share,
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{L}{g R}\,(s\,v - v_0)`}
        reads={c("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          by.length,
          by.gravity,
          by.first,
          by.share,
          by.speed,
          by.nudge,
        ]}
      />
      <p>{c("left_out")}</p>
      <p>{c("unmeasured")}</p>
    </>
  );
}

export function CarpetTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SharesChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("half")}</p>
      <p>
        {w("whip")}{" "}
        <TextLink href={exhibitEntry("whipcrack").path}>{t("experiments.exhibits.whipcrack.title")}</TextLink>
      </p>
      <p>
        {w("chain")} <TextLink href={exhibitEntry("chain").path}>{t("experiments.exhibits.chain.title")}</TextLink>
      </p>
    </>
  );
}
