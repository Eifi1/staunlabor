/**
 * The text below the play of the long spanner: `BoltstretchModel`, `BoltstretchComputed`, `BoltstretchTrick`.
 *
 * Apart from `boltstretch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `boltstretch-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { FrictionView } from "./boltstretch-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/boltstretch";

/** The page's words, and an equation's symbols with their meanings and units. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.boltstretch.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.boltstretch.${key}`),
    symbol,
    torque: symbol("T", "T", "N·m"),
    force: symbol("F", "F", "kN"),
    factor: symbol("K", "K"),
    size: symbol("d", "d", "mm"),
    middle: symbol("d_2", "d2", "mm"),
    core: symbol("d_0", "d0", "mm"),
    ramp: symbol(String.raw`\varphi`, "phi", "°"),
    rough: symbol(String.raw`\varrho`, "rho", "°"),
    area: symbol("A", "A", "mm²"),
    twist: symbol("k", "k"),
    load: symbol("L", "L", "kN"),
    part: symbol("C", "C"),
  };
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

export function BoltstretchModel() {
  const { p, symbol, torque, force, factor, size, area, twist, load, part } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex={String.raw`F = \frac{T}{K\,d}`} reads={p("model.clamp")} symbols={[force, torque, factor, size]} />
      <p>{p("model.spring")}</p>
      <Equation
        tex={String.raw`F_S = F + C\,L`}
        reads={p("model.shared")}
        symbols={[symbol("F_S", "FS", "kN"), force, part, load]}
      />
      <Equation
        tex={String.raw`L^* = \frac{F}{1 - C}`}
        reads={p("model.opens")}
        symbols={[symbol("L^*", "Lstar", "kN"), force, part]}
      />
      <Equation
        tex={String.raw`\sigma_v = \frac{1}{A}\sqrt{F_S^2 + 3\,k^2F^2}`}
        reads={p("model.stress")}
        symbols={[symbol(String.raw`\sigma_v`, "sigma", "GPa"), area, symbol("F_S", "FS", "kN"), twist, force]}
      />
      <p>{p("model.grade")}</p>
      <Linked text={p("model.link_screwthread")} exhibit="screwthread" />
      <Linked text={p("model.link_straingauge")} exhibit="straingauge" />
    </>
  );
}

export function BoltstretchComputed() {
  const { p, symbol, factor, size, middle, core, ramp, rough, area, twist, force } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} K = {}&\frac{d_2}{2d}\tan(\varphi + \varrho) \\ &+ 0.625\,\mu \end{aligned}`}
        reads={p("computed.factor")}
        symbols={[factor, middle, size, ramp, rough, symbol(String.raw`\mu`, "mu")]}
      />
      <Equation
        tex={String.raw`k = \frac32\,\frac{d_2}{d_0}\tan(\varphi + \varrho)`}
        reads={p("computed.twist")}
        symbols={[twist, middle, core, ramp, rough]}
      />
      <Equation
        tex={String.raw`\Delta l = \frac{F\,l}{E\,A}`}
        reads={p("computed.stretch")}
        symbols={[
          symbol(String.raw`\Delta l`, "dl", "mm"),
          force,
          symbol("l", "l", "mm"),
          symbol("E", "E", "GPa"),
          area,
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BoltstretchTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.lever")}</p>
      <p>{p("sweet.friction")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FrictionView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.scatter")}</p>
      <p>{p("sweet.why")}</p>
    </>
  );
}
