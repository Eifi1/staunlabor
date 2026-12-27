/**
 * The text below the play of the sail in one's own wind: `FanboatModel`, `FanboatComputed`, `FanboatTrick`.
 *
 * Apart from `fanboat-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `fanboat-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WaysView } from "./fanboat-views";

/** A symbol of the page's equations: how it is set, its words' key and its unit. */
const SYMBOLS = {
  fan: { tex: "F", key: "F", unit: "N" },
  sail: { tex: "S", key: "S", unit: "N" },
  flow: { tex: String.raw`\dot m`, key: "mdot", unit: "kg/s" },
  jet: { tex: "v", key: "v", unit: "m/s" },
  density: { tex: String.raw`\rho`, key: "rho", unit: "kg/m³" },
  across: { tex: "d", key: "d", unit: "m" },
  caught: { tex: "c", key: "c", unit: undefined },
  kept: { tex: "e", key: "e", unit: undefined },
  turn: { tex: String.raw`\theta`, key: "theta", unit: "°" },
  mass: { tex: "M", key: "M", unit: "kg" },
  speed: { tex: "u", key: "u", unit: "m/s" },
  friction: { tex: "R", key: "R", unit: "N" },
  end: { tex: String.raw`u_\infty`, key: "uend", unit: "m/s" },
  settle: { tex: String.raw`\tau`, key: "tau", unit: "s" },
  way: { tex: "x", key: "x", unit: "m" },
  time: { tex: "t", key: "t", unit: "s" },
};

/** The page's words, and an equation's legend from its symbols' names. */
function useWords() {
  const { t } = useTranslation();
  const legend = (...names: (keyof typeof SYMBOLS)[]) =>
    names.map((name) => {
      const { tex, key, unit } = SYMBOLS[name];
      return { tex, meaning: t(`experiments.fanboat.symbols.${key}`), unit };
    });
  return { w: (key: string) => t(`experiments.fanboat.${key}`), t, legend };
}

export function FanboatModel() {
  const { w, legend } = useWords();
  return (
    <>
      <p>{w("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= \dot m\,v \\[2pt] \dot m &= \rho\,\frac{\pi d^2}{4}\,v \end{aligned}`}
        reads={w("model.fan")}
        symbols={legend("fan", "flow", "jet", "density", "across")}
      />
      <Equation
        tex={String.raw`S = c\,\dot m\,v\,(1 - e\cos\theta)`}
        reads={w("model.sail")}
        symbols={legend("sail", "caught", "flow", "jet", "kept", "turn")}
      />
      <Equation
        tex={String.raw`\begin{aligned} S - F = {}& {-\dot m}\,v\,\big[(1 - c) \\ &+ c\,e\cos\theta\big] \end{aligned}`}
        reads={w("model.sum")}
        symbols={legend("sail", "fan", "flow", "jet", "caught", "kept", "turn")}
      />
      <p>{w("model.answer")}</p>
    </>
  );
}

export function FanboatComputed() {
  const { w, legend } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`M\,\frac{\mathrm{d}u}{\mathrm{d}t} = |S - F| - R - \dot m\,u`}
        reads={w("computed.motion")}
        symbols={legend("mass", "speed", "time", "sail", "fan", "friction", "flow")}
      />
      <Equation
        tex={String.raw`\begin{gathered} x = u_\infty\big(t - \tau\,(1 - \mathrm{e}^{-t/\tau})\big) \\[2pt] u_\infty = \frac{|S - F| - R}{\dot m}, \quad \tau = \frac{M}{\dot m} \end{gathered}`}
        reads={w("computed.run")}
        symbols={legend("way", "end", "time", "settle", "sail", "fan", "friction", "flow", "mass")}
      />
      <p>{w("computed.values")}</p>
      <p>{w("computed.real")}</p>
      <p>{w("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest this one: a push from water, from an engine's air, and a sail in a wind that is there already. */
const NEAR = ["firehose", "jetengine", "sail"] as const;

export function FanboatTrick() {
  const { w, t } = useWords();
  return (
    <>
      <p>{w("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaysView />
        <figcaption className="text-center text-caption text-muted">{w("ways.caption")}</figcaption>
      </figure>
      <p>{w("sweet.plane")}</p>
      <p>{w("sweet.boat")}</p>
      <p>
        {w("sweet.links")}{" "}
        {NEAR.map((id, i) => (
          <span key={id}>
            {i > 0 && ", "}
            <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}
