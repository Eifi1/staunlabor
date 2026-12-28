/**
 * The text below the play of the flower drawn by a cogwheel: `SpirographModel`, `SpirographComputed`, `SpirographTrick`.
 * The page holds the state and the play, `spirograph-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/spirograph";
import { SmallFlower } from "./spirograph-views";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.spirograph.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.spirograph.${key}`, o),
    symbol,
    ring: symbol("R", "R"),
    wheel: symbol("r", "r"),
    petals: symbol("p", "p"),
    rounds: symbol("u", "u"),
    hole: symbol("d", "d"),
  };
}

export function SpirographModel() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.petal")}</p>
      <Equation tex="p\,r = u\,R" reads={p("model.closing")} symbols={[w.petals, w.wheel, w.rounds, w.ring]} />
      <Equation
        tex={String.raw`p = \frac{R}{\operatorname{gcd}(R, r)}, \quad u = \frac{r}{\operatorname{gcd}(R, r)}`}
        reads={p("model.count")}
        symbols={[w.petals, w.rounds, w.ring, w.wheel, symbol(String.raw`\operatorname{gcd}`, "gcd")]}
      />
      <p>{p("model.same")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x &= (R - r)\cos t + d\,\cos\!\left(\tfrac{R - r}{r}\,t\right) \\ y &= (R - r)\sin t - d\,\sin\!\left(\tfrac{R - r}{r}\,t\right) \end{aligned}`}
        reads={p("model.curve")}
        symbols={[symbol("x,\\ y", "xy"), w.ring, w.wheel, w.hole, symbol("t", "t", "rad")]}
      />
      <p>{p("model.history")}</p>
    </>
  );
}

export function SpirographComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.euclid")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a &= (R - r) + d \\ b &= \left|\,(R - r) - d\,\right| \end{aligned}`}
        reads={p("computed.reach")}
        symbols={[symbol("a", "a"), symbol("b", "b"), w.ring, w.wheel, w.hole]}
      />
      <p>{p("computed.drawn")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["epicycles", "cicadas", "harmonograph"];
/** The three small flowers: the page's, one tooth less on the wheel, one more on the ring. */
const SMALL = [
  { wheel_teeth: 60, ring_teeth: 96 },
  { wheel_teeth: 59, ring_teeth: 96 },
  { wheel_teeth: 60, ring_teeth: 97 },
] as const;

export function SpirographTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.less")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-2xl space-y-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SMALL.map((pair) => (
              <SmallFlower key={`${pair.wheel_teeth}-${pair.ring_teeth}`} setup={{ ...setup, ...pair }} />
            ))}
          </div>
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.prime")}</p>
      <p>{p("sweet.trick")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
