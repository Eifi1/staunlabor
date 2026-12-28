/**
 * The text below the play on the hoop that comes back: `BackspinhoopModel`, `BackspinhoopComputed`, `BackspinhoopTrick`. The page
 * holds the state and the play, `backspinhoop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WaysChart } from "./backspinhoop-views";
import { exhibitEntry } from "./exhibits";
import type { Throw } from "./simulate/backspinhoop";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.backspinhoop.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    start: { tex: "v_0", meaning: s("v0"), unit: "m/s" },
    rim: { tex: "w_0", meaning: s("w0"), unit: "m/s" },
    share: { tex: "k", meaning: s("k") },
    friction: { tex: String.raw`\mu`, meaning: s("mu") },
    gravity: { tex: "g", meaning: s("g"), unit: "m/s²" },
  };
}

/** What the floor takes, second by second, and how far out the mass sits. */
function FloorEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} v &= v_0 - \mu\,g\,t \\[4pt] w &= w_0 - \frac{\mu\,g\,t}{k} \end{aligned}`}
        reads={m("floor")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          by.start,
          by.rim,
          by.friction,
          by.gravity,
          { tex: "t", meaning: s("t"), unit: "s" },
          by.share,
        ]}
      />
      <Equation
        tex={String.raw`k = \frac{I}{m\,R^2}`}
        reads={m("share")}
        symbols={[
          by.share,
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The speed it rolls at in the end, from which spin on that is homewards, and how far it gets. */
function ReturnEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`v_r = \frac{v_0 - k\,w_0}{1 + k}`}
        reads={m("roll")}
        symbols={[{ tex: "v_r", meaning: s("vr"), unit: "m/s" }, by.start, by.rim, by.share]}
      />
      <Equation tex={String.raw`w_0 > \frac{v_0}{k}`} reads={m("needed")} symbols={[by.rim, by.start, by.share]} />
      <p>{m("bodies")}</p>
      <Equation
        tex={String.raw`s = \frac{v_0^2}{2\,\mu\,g}`}
        reads={m("out")}
        symbols={[{ tex: "s", meaning: s("s"), unit: "m" }, by.start, by.friction, by.gravity]}
      />
    </>
  );
}

export function BackspinhoopModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <FloorEquations />
      <p>{m("rolls")}</p>
      <ReturnEquations />
      <p>{m("smooth")}</p>
      <p>
        {m("cueball")}{" "}
        <TextLink href={exhibitEntry("cueball").path}>{t("experiments.exhibits.cueball.title")}</TextLink>
      </p>
    </>
  );
}

export function BackspinhoopComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`t_r = \frac{v_0 + w_0}{\mu\,g\,(1 + 1/k)}`}
        reads={c("grips")}
        symbols={[{ tex: "t_r", meaning: s("tr"), unit: "s" }, by.start, by.rim, by.friction, by.gravity, by.share]}
      />
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BackspinhoopTrick({ thrown }: { thrown: Throw | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("same")}</p>
      {thrown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaysChart thrown={thrown} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("mass")}</p>
    </>
  );
}
