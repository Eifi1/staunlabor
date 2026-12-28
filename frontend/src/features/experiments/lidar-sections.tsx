/**
 * The text below the play of the room felt out with light: `LidarModel`, `LidarComputed`, `LidarTrick`. The page holds the state and the
 * play, `lidar-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ReachChart, TripChart } from "./lidar-views";
import type { Setup } from "./simulate/lidar";

/** The page's words, and the equations' symbols with their meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lidar.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.lidar.${key}`),
    symbol,
    away: symbol("d", "d", "m"),
    light: symbol("c", "c", "m/ns"),
    reach: symbol("R", "R", "m"),
    white: symbol(String.raw`R_{\mathrm w}`, "Rw", "m"),
    share: symbol(String.raw`\rho`, "rho"),
    slant: symbol(String.raw`\theta`, "theta", "°"),
  };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LidarModel({ setup }: { setup: Setup | null }) {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <Equation
        tex={String.raw`d = \frac{c\,t}{2}`}
        reads={p("model.time")}
        symbols={[w.away, w.light, w.symbol("t", "t", "ns")]}
      />
      <p>{p("model.time_numbers")}</p>
      <Equation
        tex={String.raw`\Delta d = \frac{c\,\Delta t}{2}`}
        reads={p("model.error")}
        symbols={[w.symbol(String.raw`\Delta d`, "dd", "m"), w.light, w.symbol(String.raw`\Delta t`, "dt", "ns")]}
      />
      <p>{p("model.error_numbers")}</p>
      <Equation
        tex={String.raw`R = R_{\mathrm w}\,\sqrt{\frac{\rho\,\cos\theta}{0.9}}`}
        reads={p("model.reach")}
        symbols={[w.reach, w.white, w.share, w.slant]}
      />
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ReachChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("model.caption")}</figcaption>
        </figure>
      )}
      <p>{p("model.black")}</p>
      <p>{p("model.glass")}</p>
      <p>{p("model.mirror")}</p>
      <p>{p("model.places")}</p>
      <p>{p("model.slam")}</p>
      <Linked text={p("model.to_bat")} exhibit="bat" />
      <Linked text={p("model.to_moon")} exhibit="moonmirror" />
      <Linked text={p("model.to_cable")} exhibit="cableecho" />
    </>
  );
}

export function LidarComputed() {
  const w = useWords();
  const { p } = w;
  return (
    <>
      <p>{p("computed.rays")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x &= x_0 + d\,\cos\varphi \\[4pt] y &= y_0 + d\,\sin\varphi \end{aligned}`}
        reads={p("computed.dot")}
        symbols={[
          w.symbol("x,\\ y", "xy", "m"),
          w.symbol("x_0,\\ y_0", "x0", "m"),
          w.away,
          w.symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <Equation
        tex={String.raw`S = \left(\frac{R}{d}\right)^{2} \geq 1`}
        reads={p("computed.strength")}
        symbols={[w.symbol("S", "S"), w.reach, w.away]}
      />
      <p>{p("computed.pane")}</p>
      <p>{p("computed.known")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LidarTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.fast")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TripChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.still")}</p>
      <p>{p("sweet.other")}</p>
    </>
  );
}
