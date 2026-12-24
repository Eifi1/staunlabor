/**
 * The text below the comet's play: `CometModel`, `CometComputed`, `CometTrick`.
 *
 * Apart from `comet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `comet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GrainView } from "./comet-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.comet.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.comet.${key}`), symbol };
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

/** The dust: a weaker sun, and how much weaker for a grain of which size. */
function DustEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.dust")}</p>
      <Equation
        tex={String.raw`a = (1 - \beta)\,\frac{GM}{r^2}`}
        reads={p("model.weaker")}
        symbols={[
          symbol("a", "a", "m/s²"),
          symbol(String.raw`\beta`, "beta"),
          symbol("GM", "GM", "m³/s²"),
          symbol("r", "r", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\beta = \frac{3\,L}{16\pi\,GM\,c\,\rho\,s}`}
        reads={p("model.share")}
        symbols={[
          symbol(String.raw`\beta`, "beta"),
          symbol("L", "L", "W"),
          symbol("GM", "GM", "m³/s²"),
          symbol("c", "c", "m/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("s", "s", "m"),
        ]}
      />
      <p>{p("model.share_numbers")}</p>
      <Linked text={p("model.trail")} exhibit="meteor" />
    </>
  );
}

/** The gas: the wind as it blows past a comet that flies itself. */
function IonEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.gas")}</p>
      <Equation
        tex={String.raw`\vec{T} = \vec{w} - \vec{V}`}
        reads={p("model.windsock")}
        symbols={[
          symbol(String.raw`\vec{T}`, "T", "m/s"),
          symbol(String.raw`\vec{w}`, "w", "m/s"),
          symbol(String.raw`\vec{V}`, "V", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\tan\varepsilon = \frac{V_\text{t}}{w - V_\text{r}}`}
        reads={p("model.angle")}
        symbols={[
          symbol(String.raw`\varepsilon`, "eps", "°"),
          symbol(String.raw`V_\text{t}`, "Vt", "m/s"),
          symbol(String.raw`V_\text{r}`, "Vr", "m/s"),
          symbol("w", "w_speed", "m/s"),
        ]}
      />
      <p>{p("model.angle_numbers")}</p>
      <p>{p("model.erasmus")}</p>
    </>
  );
}

export function CometModel() {
  return (
    <>
      <DustEquations />
      <IonEquations />
    </>
  );
}

export function CometComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \ddot{\vec r} = -(1-\beta)\,\frac{GM}{r^3}\,\vec r \\ \vec r(t_0) = \vec r_\text{C}(t_0), \quad \dot{\vec r}(t_0) = \dot{\vec r}_\text{C}(t_0) \end{gathered}`}
        reads={p("computed.start")}
        symbols={[
          symbol(String.raw`\vec r`, "place", "m"),
          symbol(String.raw`\vec r_\text{C}`, "place_comet", "m"),
          symbol("t_0", "t0", "s"),
          symbol(String.raw`\beta`, "beta"),
          symbol("GM", "GM", "m³/s²"),
          symbol("r", "r", "m"),
        ]}
      />
      <p>{p("computed.closed")}</p>
      <Linked text={p("computed.path")} exhibit="areas" />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CometTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.no_air")}</p>
      <p>{p("sweet.dust")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrainView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.gas")}</p>
      <Linked text={p("sweet.sail")} exhibit="lightsail" />
    </>
  );
}
