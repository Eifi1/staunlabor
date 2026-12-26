/**
 * The text below the play of the wall against the slope: `RetainingwallModel`, `RetainingwallComputed`, `RetainingwallTrick`.
 *
 * Apart from `retainingwall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `retainingwall-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PushChart } from "./retainingwall-views";
import { figures, type Setup } from "./simulate/retainingwall";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.retainingwall.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.retainingwall.${key}`), symbol };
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

/** What pushes: the soil alone, then the water with it. */
function PushEquations() {
  const { p, symbol } = useWords();
  const share = symbol("K", "K");
  const push = symbol("F", "F", "kN");
  const weight = symbol(String.raw`\gamma`, "gamma", "kN/m³");
  const height = symbol("H", "H", "m");
  return (
    <>
      <Equation
        tex={String.raw`K = \frac{1 - \sin\varphi}{1 + \sin\varphi}`}
        reads={p("model.share")}
        symbols={[share, symbol(String.raw`\varphi`, "phi", "°")]}
      />
      <Equation
        tex={String.raw`F = \tfrac12\,K\,\gamma\,H^2`}
        reads={p("model.dry")}
        symbols={[push, share, weight, height]}
      />
      <p>{p("model.water")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= \tfrac12\,K\,\gamma\,H^2 + \tfrac12\,\Gamma\,h^2 \\ \Gamma &= \gamma_w\left(1 - K\,(1 - s)\right) \end{aligned}`}
        reads={p("model.wet")}
        symbols={[
          push,
          share,
          weight,
          height,
          symbol(String.raw`\Gamma`, "Gamma", "kN/m³"),
          symbol("h", "h", "m"),
          symbol(String.raw`\gamma_w`, "gammaw", "kN/m³"),
          symbol("s", "s"),
        ]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

export function RetainingwallModel() {
  const { p, symbol } = useWords();
  const lift = symbol("U", "U", "kN");
  const foot = symbol("b", "b", "m");
  return (
    <>
      <p>{p("model.intro")}</p>
      <PushEquations />
      <Equation
        tex={String.raw`\begin{aligned} S &= \frac{\mu\,(W - U)}{F} \\ U &= \tfrac12\,\gamma_w\,h\,b \end{aligned}`}
        reads={p("model.slide")}
        symbols={[
          symbol("S", "S"),
          symbol(String.raw`\mu`, "mu"),
          symbol("W", "W", "kN"),
          lift,
          symbol("F", "F", "kN"),
          symbol(String.raw`\gamma_w`, "gammaw", "kN/m³"),
          symbol("h", "h", "m"),
          foot,
        ]}
      />
      <p>{p("model.lift")}</p>
      <Linked text={p("model.link_dam")} exhibit="dam" />
      <Linked text={p("model.link_landslide")} exhibit="landslide" />
    </>
  );
}

export function RetainingwallComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= \frac{W\,x}{M} \\ M &= \tfrac16\left(K\,\gamma\,H^3 + \Gamma\,h^3\right) \\ &\quad + \tfrac23\,U\,b \end{aligned}`}
        reads={p("computed.tip")}
        symbols={[
          symbol("T", "T"),
          symbol("W", "W", "kN"),
          symbol("x", "x", "m"),
          symbol("M", "M", "kN·m"),
          symbol("K", "K"),
          symbol(String.raw`\gamma`, "gamma", "kN/m³"),
          symbol("H", "H", "m"),
          symbol(String.raw`\Gamma`, "Gamma", "kN/m³"),
          symbol("h", "h", "m"),
          symbol("U", "U", "kN"),
          symbol("b", "b", "m"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RetainingwallTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PushChart setup={setup} f={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.weight")}</p>
      <p>{p("sweet.half")}</p>
      <p>{p("sweet.holes")}</p>
      <p>{p("sweet.honest")}</p>
      <Linked text={p("sweet.link_sandpile")} exhibit="sandpile" />
    </>
  );
}
