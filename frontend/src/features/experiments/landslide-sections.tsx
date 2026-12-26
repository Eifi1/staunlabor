/**
 * The text below the play of the slope after the rain: `LandslideModel`, `LandslideComputed`, `LandslideTrick`.
 *
 * Apart from `landslide-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `landslide-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WaterChart } from "./landslide-views";
import { figures, type Setup } from "./simulate/landslide";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.landslide.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.landslide.${key}`), symbol };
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

/** What pulls, what holds, and the one over the other. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  const pull = symbol(String.raw`\tau`, "tau", "kPa");
  const hold = symbol("s", "s", "kPa");
  const weight = symbol(String.raw`\gamma`, "gamma", "kN/m³");
  const water = symbol(String.raw`\gamma_w`, "gammaw", "kN/m³");
  const slope = symbol(String.raw`\beta`, "beta", "°");
  const friction = symbol(String.raw`\varphi`, "phi", "°");
  const depth = symbol("z", "z", "m");
  return (
    <>
      <Equation
        tex={String.raw`\tau = \gamma\,z\,\sin\beta\,\cos\beta`}
        reads={p("model.pull")}
        symbols={[pull, weight, depth, slope]}
      />
      <Equation
        tex={String.raw`s = c + (\gamma z - \gamma_w h)\cos^2\!\beta\,\tan\varphi`}
        reads={p("model.hold")}
        symbols={[hold, symbol("c", "c", "kPa"), weight, depth, water, symbol("h", "h", "m"), slope, friction]}
      />
      <Equation
        tex={String.raw`F = \frac{s}{\tau}`}
        reads={p("model.factor")}
        symbols={[symbol("F", "F"), hold, pull]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`h_c = z\,\frac{\gamma}{\gamma_w}\left(1 - \frac{\tan\beta}{\tan\varphi}\right)`}
        reads={p("model.critical")}
        symbols={[symbol("h_c", "hc", "m"), depth, weight, water, slope, friction]}
      />
    </>
  );
}

export function LandslideModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <BalanceEquations />
      <p>{p("model.water")}</p>
      <Equation
        tex={String.raw`n\,\frac{\mathrm{d}h}{\mathrm{d}t} = R - \frac{K\,h\,\sin\beta\,\cos\beta}{X}`}
        reads={p("model.fills")}
        symbols={[
          symbol("n", "n"),
          symbol("h", "h", "m"),
          symbol("t", "t", "s"),
          symbol("R", "R", "m/s"),
          symbol("K", "K", "m/s"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("X", "X", "m"),
        ]}
      />
      <p>{p("model.water_numbers")}</p>
      <Linked text={p("model.link_avalanche")} exhibit="avalanche" />
      <Linked text={p("model.link_quicksand")} exhibit="quicksand" />
    </>
  );
}

export function LandslideComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= h_\infty\left(1 - e^{-t/T}\right) \\ h_\infty &= \frac{R\,X}{K\,\sin\beta\,\cos\beta} \\ T &= \frac{n\,h_\infty}{R} \end{aligned}`}
        reads={p("computed.rises")}
        symbols={[
          symbol("h", "h", "m"),
          symbol(String.raw`h_\infty`, "hinf", "m"),
          symbol("t", "t", "s"),
          symbol("T", "T", "s"),
          symbol("R", "R", "m/s"),
          symbol("X", "X", "m"),
          symbol("K", "K", "m/s"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol("n", "n"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LandslideTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaterChart setup={setup} f={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.weight")}</p>
      <p>{p("sweet.angle")}</p>
      <p>{p("sweet.roots")}</p>
      <p>{p("sweet.honest")}</p>
      <Linked text={p("sweet.link_sandpile")} exhibit="sandpile" />
    </>
  );
}
