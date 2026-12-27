/**
 * The text below the heavy wall's play: `HeavywallModel`, `HeavywallComputed`, `HeavywallTrick`.
 *
 * Apart from `heavywall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `heavywall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MassChart } from "./heavywall-views";
import type { Setup } from "./simulate/heavywall";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.heavywall.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.heavywall.${key}`), symbol };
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

export function HeavywallModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m\,\frac{dv}{dt} = 2\,p - 2\,\rho c\,v`}
        reads={p("model.newton")}
        symbols={[
          symbol("m", "m", "kg/m²"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`\rho c`, "Z", "Pa·s/m"),
        ]}
      />
      <Equation
        tex={String.raw`R = 10\,\lg\!\left(1 + \Big(\frac{\pi f m}{\rho c}\Big)^2\right)`}
        reads={p("model.mass")}
        symbols={[
          symbol("R", "R", "dB"),
          symbol("f", "f", "Hz"),
          symbol("m", "m", "kg/m²"),
          symbol(String.raw`\rho c`, "Z", "Pa·s/m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R_\text{S} &= -10\,\lg\big((1 - s)\,\tau + s\big) \\ \tau &= 10^{-R/10} \end{aligned}`}
        reads={p("model.slit")}
        symbols={[
          symbol(String.raw`R_\text{S}`, "RS", "dB"),
          symbol("s", "s"),
          symbol(String.raw`\tau`, "tau"),
          symbol("R", "R", "dB"),
        ]}
      />
      <Equation
        tex={String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{\rho c^2}{d}\Big(\frac{1}{m_1} + \frac{1}{m_2}\Big)}`}
        reads={p("model.spring")}
        symbols={[
          symbol("f_0", "f0", "Hz"),
          symbol(String.raw`\rho c^2`, "K", "Pa"),
          symbol("d", "d", "m"),
          symbol(String.raw`m_1,\ m_2`, "m12", "kg/m²"),
        ]}
      />
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.link_decibel")} exhibit="decibel" />
    </>
  );
}

export function HeavywallComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{1}{\sqrt{\tau}} ={}& \big|(1 + iU)^2\,e^{b} \\ &+ U^2\,e^{-b - 2ikd}\big| \\ U ={}& \frac{\pi f m_1}{\rho c} \\ b ={}& 0.1\,kd \end{aligned}`}
        reads={p("computed.two")}
        symbols={[
          symbol(String.raw`\tau`, "tau"),
          symbol("U", "U"),
          symbol("m_1", "m1", "kg/m²"),
          symbol("k", "k", "1/m"),
          symbol("d", "d", "m"),
          symbol("b", "b"),
          symbol("i", "i"),
        ]}
      />
      <p>{p("computed.sources")}</p>
    </>
  );
}

export function HeavywallTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MassChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.slit")}</p>
      <p>{p("sweet.two")}</p>
      <p>{p("sweet.trap")}</p>
      <p>{p("sweet.built")}</p>
      <Linked text={p("sweet.link_noisewall")} exhibit="noisewall" />
    </>
  );
}
