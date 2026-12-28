/**
 * The text below the play on the lasso spun flat: `TrickropingModel`, `TrickropingComputed`, `TrickropingTrick`. The page holds the state
 * and the play, `trickroping-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Lasso } from "./simulate/trickroping";
import { PullChart } from "./trickroping-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.trickroping.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    pull: { tex: "T", meaning: s("T"), unit: "N" },
    density: { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
    turning: { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
    radius: { tex: "r", meaning: s("r"), unit: "m" },
    tilt: { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
    gravity: { tex: "g", meaning: s("g"), unit: "m/s²" },
    rope: { tex: "S", meaning: s("S"), unit: "m" },
  };
}

/** A sentence that leads on to another exhibit. */
function Leads({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The pull in the spinning loop, and what it has to carry. */
function PullEquations() {
  const m = useWords("model");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`T = \mu\,\omega^2 r^2`}
        reads={m("spin")}
        symbols={[by.pull, by.density, by.turning, by.radius]}
      />
      <Equation
        tex={String.raw`T\cos\theta = (2\pi + \sin\theta)\,\mu\,r\,g`}
        reads={m("carry")}
        symbols={[by.pull, by.tilt, by.density, by.radius, by.gravity]}
      />
      <Equation
        tex={String.raw`r = \frac{(2\pi + \sin\theta)\,g}{\omega^2 \cos\theta}`}
        reads={m("size")}
        symbols={[by.radius, by.tilt, by.gravity, by.turning]}
      />
    </>
  );
}

export function TrickropingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <PullEquations />
      <p>{m("mass")}</p>
      <Equation
        tex={String.raw`S = 2\pi\,r + \frac{r}{\sin\theta}`}
        reads={m("rope")}
        symbols={[by.rope, by.radius, by.tilt]}
      />
      <Equation
        tex={String.raw`n_0 = \frac{8.0}{2\pi}\,\sqrt{\frac{g}{S}}`}
        reads={m("least")}
        symbols={[{ tex: "n_0", meaning: s("n0"), unit: "1/s" }, by.gravity, by.rope]}
      />
      <p>{m("numbers")}</p>
      <p>{m("tilt")}</p>
      <p>{m("hand")}</p>
      <Leads text={m("dent")} to="lasso" />
    </>
  );
}

export function TrickropingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("balance")}</p>
      <Equation
        tex={String.raw`\frac{dq}{dt} = \frac{q}{\tau}\;\frac{T_1 - T_2}{T_1 + T_2}`}
        reads={c("way")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "T_1", meaning: s("T1"), unit: "N" },
          { tex: "T_2", meaning: s("T2"), unit: "N" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TrickropingTrick({ lasso }: { lasso: Lasso | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("twice")}</p>
      {lasso && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart lasso={lasso} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("large")}</p>
      <p>{w("ropers")}</p>
      <Leads text={w("whirl")} to="whirl" />
    </>
  );
}
