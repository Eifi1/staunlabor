/**
 * The text below the play on the thrown baton: `BatonModel`, `BatonComputed`, `BatonTrick`. The page holds the state and the play,
 * `baton-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./baton-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Throw } from "./simulate/baton";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.baton.${part}.${key}`);
}

/** Where the balance point is. */
function BalanceEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`a = L\,\frac{\tfrac{1}{2}\,m_0 + m_2}{m_0 + m_1 + m_2}`}
      reads={m("balance")}
      symbols={[
        { tex: "a", meaning: s("a"), unit: "m" },
        { tex: "L", meaning: s("L"), unit: "m" },
        { tex: "m_0", meaning: s("m0"), unit: "kg" },
        { tex: "m_1", meaning: s("m1"), unit: "kg" },
        { tex: "m_2", meaning: s("m2"), unit: "kg" },
      ]}
    />
  );
}

/** The arc of the balance point, and where another point is. */
function FlightEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} X &= u\,t \\ Y &= w\,t - \tfrac{1}{2}\,g\,t^2 \end{aligned}`}
        reads={m("arc")}
        symbols={[
          { tex: "X, Y", meaning: s("XY"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} x &= X + (s - a)\cos\omega t \\ y &= Y + (s - a)\sin\omega t \end{aligned}`}
        reads={m("point")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "X, Y", meaning: s("XY"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
    </>
  );
}

export function BatonModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquation />
      <p>{m("forces")}</p>
      <FlightEquations />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`z = \omega^2\,\lvert s - a \rvert`}
        reads={m("extra")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m/s²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("bat")}</p>
    </>
  );
}

export function BatonComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`h = \frac{w^2}{2\,g} \qquad T = \frac{2\,w}{g}`}
        reads={c("flight")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} D = I\,\omega \\[4pt] \begin{aligned} I &= m_0\Bigl(\tfrac{L^2}{12} + \bigl(\tfrac{L}{2} - a\bigr)^2\Bigr) \\ &\quad + m_1 a^2 + m_2 (L - a)^2 \end{aligned} \end{gathered}`}
        reads={c("spin")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "kg·m²/s" },
          { tex: "I", meaning: s("I"), unit: "kg·m²" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "m_0", meaning: s("m0"), unit: "kg" },
          { tex: "m_1", meaning: s("m1"), unit: "kg" },
          { tex: "m_2", meaning: s("m2"), unit: "kg" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["racket", "highjump", "sweetspot"];

export function BatonTrick({ baton }: { baton: Throw | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {baton && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView baton={baton} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.baton.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("middle")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
