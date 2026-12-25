/**
 * The text below the car's play: `GyrocarModel`, `GyrocarComputed`, `GyrocarTrick`.
 *
 * Apart from `gyrocar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `gyrocar-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { GyrocarRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickChart } from "./gyrocar-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gyrocar.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.gyrocar.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How the wheel holds the car by giving way, and how the motor turns the car by pushing the wheel. */
function YieldEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`H\,\dot\alpha = W\,\varphi`}
        reads={p("model.yield")}
        symbols={[
          symbol("H", "H", "N·m·s"),
          symbol(String.raw`\dot\alpha`, "alpha_rate", "rad/s"),
          symbol("W", "W", "N·m"),
          symbol(String.raw`\varphi`, "phi", "rad"),
        ]}
      />
      <p>{p("model.yield_numbers")}</p>
      <Equation
        tex={String.raw`H\,\dot\varphi = -M`}
        reads={p("model.push")}
        symbols={[
          symbol("H", "H", "N·m·s"),
          symbol(String.raw`\dot\varphi`, "phi_rate", "rad/s"),
          symbol("M", "M", "N·m"),
        ]}
      />
      <p>{p("model.push_on")}</p>
    </>
  );
}

export function GyrocarModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <YieldEquations />
      <Equation
        tex={String.raw`c > 0, \qquad k > \frac{b\,W}{H}`}
        reads={p("model.stands")}
        symbols={[
          symbol("c", "c", "N·m/rad"),
          symbol("k", "k", "N·m/rad"),
          symbol("b", "b", "N·m·s"),
          symbol("W", "W", "N·m"),
          symbol("H", "H", "N·m·s"),
        ]}
      />
      <p>{p("model.brake")}</p>
      <p>{p("model.speed")}</p>
      <p>{p("model.load")}</p>
      <p>{p("model.turn")}</p>
      <Linked text={p("model.shipgyro")} exhibit="shipgyro" />
      <Linked text={p("model.gyroscope")} exhibit="gyroscope" />
      <Linked text={p("model.bicycle")} exhibit="bicycle" />
    </>
  );
}

export function GyrocarComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} A\ddot\varphi + H\dot\alpha\cos\alpha &= W\sin\varphi \\ &\quad + M_L\cos\varphi \\ J\ddot\alpha - H\dot\varphi\cos\alpha &= k\varphi + c\,\alpha \\ &\quad - b\,\dot\alpha \end{aligned}`}
        reads={p("computed.pair")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("A", "A", "kg·m²"),
          symbol("J", "J", "kg·m²"),
          symbol("H", "H", "N·m·s"),
          symbol("W", "W", "N·m"),
          symbol("M_L", "ML", "N·m"),
          symbol("k", "k", "N·m/rad"),
          symbol("c", "c", "N·m/rad"),
          symbol("b", "b", "N·m·s"),
        ]}
      />
      <p>{p("computed.source")}</p>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GyrocarTrick() {
  const { p } = useWords();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gyrocar as GyrocarRequest | undefined;
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.wrong")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart drive={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.work")}</p>
    </>
  );
}
