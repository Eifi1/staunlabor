/**
 * The text below the play of the moving train: `MovingtrainModel`, `MovingtrainComputed`, `MovingtrainTrick`.
 * The page holds the state and the play, `movingtrain-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.movingtrain.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.movingtrain.${key}`),
    symbol,
    speed: symbol("v", "v", "m/s"),
    time: symbol("t", "t", "s"),
    gravity: symbol("g", "g", "m/s²"),
    height: symbol("h", "h", "m"),
    change: symbol("a", "a", "m/s²"),
    ahead: symbol("d", "d", "m"),
  };
}

export function MovingtrainModel() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("model.keeps")}</p>
      <Equation
        tex={String.raw`x = v\,t, \qquad y = h - \frac{g}{2}\,t^2`}
        reads={p("model.fall")}
        symbols={[symbol("x", "x", "m"), w.speed, w.time, symbol("y", "y", "m"), w.height, w.gravity]}
      />
      <Equation
        tex={String.raw`x' = x - v\,t = 0`}
        reads={p("model.inside")}
        symbols={[symbol("x'", "xin", "m"), symbol("x", "x", "m"), w.speed, w.time]}
      />
      <p>{p("model.both")}</p>
      <Equation tex={String.raw`d = \frac{a}{2}\,t^2`} reads={p("model.brake")} symbols={[w.ahead, w.change, w.time]} />
      <p>{p("model.line")}</p>
    </>
  );
}

export function MovingtrainComputed() {
  const w = useWords();
  const { p, symbol } = w;
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`T = \sqrt{\frac{2\,h}{g}}`}
        reads={p("computed.time")}
        symbols={[symbol("T", "T", "s"), w.height, w.gravity]}
      />
      <p>{p("computed.stands")}</p>
      <p>{p("computed.figures")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["fallingapple", "spinhabitat", "coriolis"];

export function MovingtrainTrick() {
  const { t } = useTranslation();
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.ship")}</p>
      <p>{p("sweet.brake")}</p>
      <Equation
        tex={String.raw`d = \frac{a}{g}\,h`}
        reads={p("sweet.landing")}
        symbols={[w.ahead, w.change, w.gravity, w.height]}
      />
      <p>{p("sweet.tilt")}</p>
      <p>{p("sweet.air")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.to_${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
