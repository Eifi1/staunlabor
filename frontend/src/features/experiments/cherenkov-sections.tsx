/**
 * The text below the blue glow's play: `CherenkovModel`, `CherenkovComputed`, `CherenkovTrick`.
 *
 * Apart from `cherenkov-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cherenkov-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpectrumView } from "./cherenkov-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cherenkov.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.cherenkov.${key}`), symbol };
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

/** How fast the electron is, and from which energy that is faster than the light around it. */
function SpeedEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\beta = \frac{v}{c} = \sqrt{1 - \frac{1}{\gamma^2}}, \qquad \gamma = 1 + \frac{E}{m\,c^2}`}
        reads={p("model.speed")}
        symbols={[
          symbol(String.raw`\beta`, "beta"),
          symbol("v", "v", "m/s"),
          symbol("c", "c", "m/s"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("E", "E", "MeV"),
          symbol("m\\,c^2", "mc2", "MeV"),
        ]}
      />
      <Equation
        tex={String.raw`E_\text{s} = m\,c^2\left(\frac{1}{\sqrt{1 - 1/n^2}} - 1\right)`}
        reads={p("model.threshold")}
        symbols={[symbol(String.raw`E_\text{s}`, "Es", "MeV"), symbol("m\\,c^2", "mc2", "MeV"), symbol("n", "n")]}
      />
      <p>{p("model.threshold_numbers")}</p>
    </>
  );
}

export function CherenkovModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <SpeedEquations />
      <Equation
        tex={String.raw`\cos\theta = \frac{c/n}{v} = \frac{1}{n\,\beta}`}
        reads={p("model.angle")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("c", "c", "m/s"),
          symbol("n", "n"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\beta`, "beta"),
        ]}
      />
      <p>{p("model.angle_numbers")}</p>
      <p>{p("model.found")}</p>
      <p>{p("model.used")}</p>
    </>
  );
}

export function CherenkovComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`N = 2\pi\,\alpha\,\sin^2\theta\left(\frac{1}{\lambda_1} - \frac{1}{\lambda_2}\right)`}
        reads={p("computed.photons")}
        symbols={[
          symbol("N", "N", "1/m"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\lambda_1, \lambda_2`, "band", "m"),
        ]}
      />
      <Equation
        tex={String.raw`P(\lambda) \propto \frac{1}{\lambda^2}\cdot\frac{1}{\lambda} = \frac{1}{\lambda^3}`}
        reads={p("computed.power")}
        symbols={[symbol(String.raw`P(\lambda)`, "P"), symbol(String.raw`\lambda`, "lambda", "m")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CherenkovTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.waves")}</p>
      <Linked text={p("sweet.boom")} exhibit="boom" />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpectrumView />
        <figcaption className="text-center text-caption text-muted">{p("spectrum.caption")}</figcaption>
      </figure>
      <p>{p("sweet.blue")}</p>
    </>
  );
}
