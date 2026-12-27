/**
 * The text below the jacket's play: `DownjacketModel`, `DownjacketComputed`, `DownjacketTrick`.
 *
 * Apart from `downjacket-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `downjacket-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ShareChart } from "./downjacket-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/downjacket";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.downjacket.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.downjacket.${key}`), symbol };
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

/** The layer, and the person in it. */
function PersonEquations() {
  const { p, symbol } = useWords();
  const film = symbol("R_L", "RL", "m²·K/W");
  const resistance = symbol("R", "R", "m²·K/W");
  const skin = symbol("T_H", "TH", "°C");
  return (
    <>
      <Equation
        tex={String.raw`R = \frac{d}{k}`}
        reads={p("model.layer")}
        symbols={[resistance, symbol("d", "d", "m"), symbol("k", "k", "W/(m·K)")]}
      />
      <p>{p("model.layer_numbers")}</p>
      <Equation
        tex={String.raw`P = \frac{A\,(T_H - T_L)}{R + R_L}`}
        reads={p("model.loss")}
        symbols={[symbol("P", "P", "W"), symbol("A", "A", "m²"), skin, symbol("T_L", "TL", "°C"), resistance, film]}
      />
      <p>{p("model.loss_numbers")}</p>
      <Equation
        tex={String.raw`T_{\min} = T_H - q\,(R + R_L)`}
        reads={p("model.holds")}
        symbols={[symbol(String.raw`T_{\min}`, "Tmin", "°C"), skin, symbol("q", "q", "W/m²"), resistance, film]}
      />
      <p>{p("model.holds_numbers")}</p>
    </>
  );
}

/** The ice in the same layer, and how long it lasts. */
function IceEquations() {
  const { p, symbol } = useWords();
  const power = symbol("P_E", "PE", "W");
  return (
    <>
      <Equation
        tex={String.raw`P_E = \frac{4\pi\,T_L}{\dfrac1k\left(\dfrac1{r_1}-\dfrac1{r_2}\right)+\dfrac{R_L}{r_2^2}}`}
        reads={p("model.ice")}
        symbols={[
          power,
          symbol("T_L", "TL", "°C"),
          symbol("k", "k", "W/(m·K)"),
          symbol("r_1", "r1", "m"),
          symbol("r_2", "r2", "m"),
          symbol("R_L", "RL", "m²·K/W"),
        ]}
      />
      <Equation
        tex={String.raw`t_s = \frac{m\,L}{P_E}`}
        reads={p("model.melt")}
        symbols={[symbol("t_s", "ts", "s"), symbol("m", "m", "kg"), symbol("L", "L", "J/kg"), power]}
      />
      <p>{p("model.melt_numbers")}</p>
    </>
  );
}

export function DownjacketModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <PersonEquations />
      <IceEquations />
      <Linked text={p("model.link_igloo")} exhibit="igloo" />
      <Linked text={p("model.link_penguins")} exhibit="penguins" />
    </>
  );
}

export function DownjacketComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`x = 1 - \frac{t}{t_s}`}
        reads={p("computed.left")}
        symbols={[symbol("x", "x"), symbol("t", "t", "s"), symbol("t_s", "ts", "s")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DownjacketTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.ball")}</p>
      <p>{p("sweet.person")}</p>
      <p>{p("sweet.air")}</p>
      <p>{p("sweet.wet")}</p>
      <p>{p("sweet.honest")}</p>
      <Linked text={p("sweet.link_thermos")} exhibit="thermos" />
    </>
  );
}
