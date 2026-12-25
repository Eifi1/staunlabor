/**
 * The text below the whistling kettle's play: `KettlewhistleModel`, `KettlewhistleComputed`, `KettlewhistleTrick`.
 *
 * Apart from `kettlewhistle-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `kettlewhistle-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./kettlewhistle-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.kettlewhistle.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.kettlewhistle.${key}`), symbol };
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

export function KettlewhistleModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.loop")}</p>
      <Equation
        tex={String.raw`f = \mathrm{St}\,\frac{U}{\delta}`}
        reads={p("model.rings")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol(String.raw`\mathrm{St}`, "St"),
          symbol("U", "U", "m/s"),
          symbol(String.raw`\delta`, "delta", "m"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.early")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f_K &= \frac{c}{2\pi}\sqrt{\frac{A}{V\,\delta}} \\[4pt] &= \frac{c}{2\pi D}\sqrt{\frac{\delta}{h}} \end{aligned}`}
        reads={p("model.chamber")}
        symbols={[
          symbol("f_K", "fK", "Hz"),
          symbol("c", "c", "m/s"),
          symbol("A", "A", "m²"),
          symbol("V", "V", "m³"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol("D", "D", "m"),
          symbol("h", "h", "m"),
        ]}
      />
      <Linked text={p("model.bottle")} exhibit="bottles" />
      <Linked text={p("model.wire")} exhibit="aeolian" />
    </>
  );
}

export function KettlewhistleComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U = \frac{4P}{\pi\,\delta^2\,\rho\,L_v} \\[4pt] f = \mathrm{St}\,\frac{4P}{\pi\,\delta^3\,\rho\,L_v} \end{gathered}`}
        reads={p("computed.speed")}
        symbols={[
          symbol("U", "U", "m/s"),
          symbol("P", "P", "W"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("L_v", "Lv", "J/kg"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\mathrm{St}`, "St"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Re} = \frac{\rho\,U\,\delta}{\mu} = 2000 \\[4pt] P = 2000\,\frac{\pi\,\mu\,\delta\,L_v}{4} \end{gathered}`}
        reads={p("computed.switch")}
        symbols={[
          symbol(String.raw`\mathrm{Re}`, "Re"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("U", "U", "m/s"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol("P", "P", "W"),
          symbol("L_v", "Lv", "J/kg"),
        ]}
      />
      <Equation
        tex={String.raw`f_n = \frac{n\,c}{4L}, \quad n = 1, 3, 5, \dots`}
        reads={p("computed.spout")}
        symbols={[symbol("f_n", "fn", "Hz"), symbol("n", "n"), symbol("c", "c", "m/s"), symbol("L", "L", "m")]}
      />
      <Linked text={p("computed.pull")} exhibit="pipes" />
      <p>{p("computed.sizes")}</p>
      <p>{p("computed.recorded")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KettlewhistleTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.two_holes")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\lambda = \frac{U}{f} = \frac{\delta}{\mathrm{St}} = 5\,\delta`}
        reads={p("sweet.path")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("U", "U", "m/s"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol(String.raw`\mathrm{St}`, "St"),
        ]}
      />
      <p>{p("sweet.hole")}</p>
    </>
  );
}
