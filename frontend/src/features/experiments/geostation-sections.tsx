/**
 * The text below the play of the satellite that stands still: `GeostationModel`, `GeostationComputed`, `GeostationTrick`.
 *
 * Apart from `geostation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `geostation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LapChart } from "./geostation-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.geostation.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.geostation.${key}`), symbol };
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

/** The lap, the height of the day and what a wrong height does. */
function HeightEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{r^3}{\mu}}, \qquad r = R + h`}
        reads={p("model.lap")}
        symbols={[
          symbol("T", "T", "s"),
          symbol("r", "r", "km"),
          symbol(String.raw`\mu`, "mu", "km³/s²"),
          symbol("R", "R", "km"),
          symbol("h", "h", "km"),
        ]}
      />
      <p>{p("model.lap_numbers")}</p>
      <Equation
        tex={String.raw`h = \sqrt[3]{\frac{\mu\,T_E^2}{4\pi^2}} - R`}
        reads={p("model.height")}
        symbols={[symbol("T_E", "TE", "s")]}
      />
      <p>{p("model.height_numbers")}</p>
      <Equation
        tex={String.raw`\delta = 360^\circ\left(\frac{1}{T} - \frac{1}{T_E}\right)`}
        reads={p("model.drift")}
        symbols={[symbol(String.raw`\delta`, "delta", "°/s")]}
      />
      <p>{p("model.drift_numbers")}</p>
      <p>{p("model.tilt")}</p>
    </>
  );
}

/** Where the dish points and how long the signal takes. */
function DishEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \cos\gamma &= \cos\varphi\,\cos\Delta\lambda \\ \tan\varepsilon &= \frac{\cos\gamma - R/r}{\sin\gamma} \\ \tan\alpha &= \frac{\tan\Delta\lambda}{\sin\varphi} \end{aligned}`}
        reads={p("model.look")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\Delta\lambda`, "dlambda", "°"),
          symbol(String.raw`\gamma`, "gamma", "°"),
          symbol(String.raw`\varepsilon`, "epsilon", "°"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{p("model.look_numbers")}</p>
      <Equation
        tex={String.raw`\tau = \frac{2d}{c}`}
        reads={p("model.delay")}
        symbols={[symbol(String.raw`\tau`, "tau", "s"), symbol("d", "d", "km"), symbol("c", "c", "km/s")]}
      />
      <p>{p("model.delay_numbers")}</p>
      <p>{p("model.swarm")}</p>
    </>
  );
}

export function GeostationModel() {
  const { p } = useWords();
  return (
    <>
      <HeightEquations />
      <DishEquations />
      <p>{p("model.real")}</p>
      <Linked text={p("model.orbit")} exhibit="orbit" />
      <Linked text={p("model.gps")} exhibit="gps" />
    </>
  );
}

export function GeostationComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u &= u_0 + \frac{2\pi t}{T} \\ \sin\beta &= \sin i\,\sin u \\ \lambda &= \lambda_0 + \operatorname{atan2}(\cos i\,\sin u,\ \cos u) \\ &\quad - \frac{2\pi t}{T_E} \end{aligned}`}
        reads={p("computed.place")}
        symbols={[
          symbol("u", "u", "rad"),
          symbol("u_0", "u0", "rad"),
          symbol("t", "t", "s"),
          symbol("i", "i", "rad"),
          symbol(String.raw`\beta`, "beta", "rad"),
          symbol(String.raw`\lambda`, "lambda", "rad"),
          symbol(String.raw`\lambda_0`, "lambda0", "rad"),
          symbol("T", "T", "s"),
          symbol("T_E", "TE", "s"),
        ]}
      />
      <p>{p("computed.dish")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GeostationTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.ring")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LapChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
    </>
  );
}
