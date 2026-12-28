/**
 * The text below the play on the wedge that holds the lift: `LiftsafetyModel`, `LiftsafetyComputed`, `LiftsafetyTrick`. The page holds the
 * state and the play, `liftsafety-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./liftsafety-views";
import { figures, type Setup } from "./simulate/liftsafety";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.liftsafety.${part}.${key}`);
}

/** When a wedge holds itself, and how hard one that does not still presses. */
function WedgeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tan\alpha \le \mu`}
        reads={m("bind")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <Equation
        tex={String.raw`N = \frac{Z}{\tan\alpha - \mu}`}
        reads={m("steep")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "Z", meaning: s("Z"), unit: "N" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
    </>
  );
}

/** The brake's force and what the car loses in speed. */
function BrakeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`F = 4\,\mu\,N`}
        reads={m("brake")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "N", meaning: s("N"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`a = \frac{F}{m} - g`}
        reads={m("slowing")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

export function LiftsafetyModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`h = \frac{v^2}{2\,g}`}
        reads={m("drop")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("wedge")}</p>
      <WedgeEquations />
      <p>{m("spring")}</p>
      <BrakeEquations />
      <p>{m("numbers")}</p>
      <p>{m("rule")}</p>
      <p>{m("otis")}</p>
    </>
  );
}

export function LiftsafetyComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`m\,\ddot{x} = m\,g - F\,\frac{x}{s}`}
        reads={c("going_in")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "F", meaning: s("F"), unit: "N" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["governor", "liftweight", "climbingrope"];

export function LiftsafetyTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} shown={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.liftsafety.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("limit")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
