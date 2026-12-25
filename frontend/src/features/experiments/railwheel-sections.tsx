/**
 * The text below the self-steering wheels' play: `RailwheelModel`, `RailwheelComputed`, `RailwheelTrick`.
 *
 * Apart from `railwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `railwheel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./railwheel-views";
import type { Setup } from "./simulate/railwheel";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.railwheel.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.railwheel.${key}`), symbol };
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

/** Two rolling radii, the circle they make, and the swing on a straight track. */
function SwingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`r_l = r + \gamma\,y, \quad r_r = r - \gamma\,y`}
        reads={p("model.radii")}
        symbols={[
          symbol("r_l,\\ r_r", "rlr", "m"),
          symbol("r", "r", "m"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("y", "y", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{1}{R_w} = \frac{r_l - r_r}{s\,r} = \frac{2\gamma\,y}{s\,r}`}
        reads={p("model.circle")}
        symbols={[symbol("R_w", "Rw", "m"), symbol("s", "s", "m")]}
      />
      <p>{p("model.overshoot")}</p>
      <Equation
        tex={String.raw`\lambda = 2\pi\sqrt{\frac{s\,r}{2\gamma}}`}
        reads={p("model.wave")}
        symbols={[symbol(String.raw`\lambda`, "lambda", "m")]}
      />
      <p>{p("model.wave_numbers")}</p>
    </>
  );
}

/** The balance in a bend, the tightest bend, and what the speed adds. */
function BendEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.bend_intro")}</p>
      <Equation
        tex={String.raw`y^* = \frac{s\,r}{2\gamma R}, \quad R_{\min} = \frac{s\,r}{2\gamma\,p}`}
        reads={p("model.balance")}
        symbols={[
          symbol("y^*", "ystar", "m"),
          symbol("R", "R", "m"),
          symbol(String.raw`R_{\min}`, "Rmin", "m"),
          symbol("p", "p", "m"),
        ]}
      />
      <p>{p("model.bend_numbers")}</p>
      <p>{p("model.flange")}</p>
      <p>{p("model.speed_intro")}</p>
      <Equation
        tex={String.raw`f = \frac{v}{\lambda}, \quad a = (2\pi f)^2 A`}
        reads={p("model.speed")}
        symbols={[symbol("f", "f", "Hz"), symbol("v", "v", "m/s"), symbol("a", "a", "m/s²"), symbol("A", "A", "m")]}
      />
      <p>{p("model.speed_numbers")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.cone")} exhibit="cone" />
    </>
  );
}

export function RailwheelModel() {
  return (
    <>
      <SwingEquations />
      <BendEquations />
    </>
  );
}

export function RailwheelComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`y'' = \frac{1}{R} - k^2\,y, \quad k^2 = \frac{2\gamma}{s\,r}`}
        reads={p("computed.law")}
        symbols={[
          symbol("y''", "ypp", "1/m"),
          symbol("y", "y", "m"),
          symbol("R", "R", "m"),
          symbol("k", "k", "1/m"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("s", "s", "m"),
          symbol("r", "r", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} y(x + h) = y^* &+ (y - y^*)\cos kh \\ &+ \frac{y'}{k}\sin kh \end{aligned}`}
        reads={p("computed.step")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("h", "h", "m"),
          symbol("y'", "yp"),
          symbol("y^*", "ystar", "m"),
          symbol("k", "k", "1/m"),
        ]}
      />
      <p>{p("computed.sign")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.maglev")} exhibit="maglev" />
    </>
  );
}

export function RailwheelTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
