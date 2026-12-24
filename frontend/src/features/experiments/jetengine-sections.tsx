/**
 * The text below the jet engine's play: `JetengineModel`, `JetengineComputed`, `JetengineTrick`.
 *
 * Apart from `jetengine-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `jetengine-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FuelChart, ThrustChart } from "./jetengine-views";

const V_IN = String.raw`v_\mathrm{in}`;
const V_OUT = String.raw`v_\mathrm{out}`;
const AIR = String.raw`\dot m`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.jetengine.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.jetengine.${key}`), symbol };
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

export function JetengineModel() {
  const { p, symbol } = useWords();
  const speeds = [symbol(V_IN, "in", "m/s"), symbol(V_OUT, "out", "m/s")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \dot m\,(v_\mathrm{out} - v_\mathrm{in})`}
        reads={p("model.push")}
        symbols={[symbol("T", "T", "N"), symbol(AIR, "air", "kg/s"), ...speeds]}
      />
      <Equation
        tex={String.raw`P = \tfrac{1}{2}\,\dot m\,(v_\mathrm{out}^2 - v_\mathrm{in}^2) = \dot m_\mathrm{f}\,e`}
        reads={p("model.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol(AIR, "air", "kg/s"),
          ...speeds,
          symbol(String.raw`\dot m_\mathrm{f}`, "fuel", "kg/s"),
          symbol("e", "e", "J/kg"),
        ]}
      />
      <Equation
        tex={String.raw`\dot m = \dot m_\mathrm{c}\,(1 + B)`}
        reads={p("model.bypass")}
        symbols={[symbol(AIR, "air", "kg/s"), symbol(String.raw`\dot m_\mathrm{c}`, "core", "kg/s"), symbol("B", "B")]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThrustChart />
        <figcaption className="text-center text-caption text-muted">{p("thrust.caption")}</figcaption>
      </figure>
      <p>{p("model.speed")}</p>
      <Linked text={p("model.rocket")} exhibit="rocket" />
    </>
  );
}

export function JetengineComputed() {
  const { p, symbol } = useWords();
  const speeds = [symbol(V_IN, "in", "m/s"), symbol(V_OUT, "out", "m/s")];
  return (
    <>
      <Equation
        tex={String.raw`v_\mathrm{out} = \sqrt{v_\mathrm{in}^2 + \frac{2P}{\dot m}}`}
        reads={p("computed.out")}
        symbols={[...speeds, symbol("P", "P", "W"), symbol(AIR, "air", "kg/s")]}
      />
      <Equation
        tex={String.raw`\eta = \frac{T\,v_\mathrm{in}}{P} = \frac{2}{1 + v_\mathrm{out}/v_\mathrm{in}}`}
        reads={p("computed.share")}
        symbols={[symbol(String.raw`\eta`, "eta"), symbol("T", "T", "N"), ...speeds, symbol("P", "P", "W")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function JetengineTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`T = \frac{2P}{v_\mathrm{in} + v_\mathrm{out}}`}
        reads={p("sweet.slow")}
        symbols={[symbol("T", "T", "N"), symbol("P", "P", "W"), symbol(V_IN, "in", "m/s"), symbol(V_OUT, "out", "m/s")]}
      />
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FuelChart />
        <figcaption className="text-center text-caption text-muted">{p("fuel.caption")}</figcaption>
      </figure>
      <p>{p("sweet.limit")}</p>
      <Linked text={p("sweet.rotor")} exhibit="helicopter" />
    </>
  );
}
