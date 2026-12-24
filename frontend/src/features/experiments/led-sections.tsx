/**
 * The text below the light-emitting diodes' play: `LedModel`, `LedComputed`, `LedTrick`.
 *
 * Apart from `led-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `led-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WarmthView } from "./led-views";
import { LUMEN_PER_W } from "./simulate/led";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.led.symbols.${key}`),
    unit,
  });
  return { p: (key: string, o?: Record<string, string>) => t(`experiments.led.${key}`, o), symbol };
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

/** Where the colour comes from, and how pure it is. */
function ColourEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`h f = \frac{h c}{\lambda} = E_\mathrm{g} + \tfrac{1}{2}\,k T`}
        reads={p("model.colour")}
        symbols={[
          symbol("h", "h", "J·s"),
          symbol("f", "f", "Hz"),
          symbol("c", "c", "m/s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol(String.raw`E_\mathrm{g}`, "Eg", "J"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta\lambda = \frac{1.8\,k T}{h c}\,\lambda^2`}
        reads={p("model.width")}
        symbols={[
          symbol(String.raw`\Delta\lambda`, "dlambda", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
        ]}
      />
      <Linked text={p("model.dots")} exhibit="quantumdot" />
    </>
  );
}

/** The hill, the voltage that takes it down, and Planck's constant out of it. */
function VoltageEquations() {
  const { p, symbol } = useWords();
  const voltage = symbol("U", "U", "V");
  const charge = symbol("e", "e", "C");
  return (
    <>
      <p>{p("model.hill")}</p>
      <Equation
        tex={String.raw`I = B\,\mathrm{e}^{(e U - E_\mathrm{g})/(k T)}`}
        reads={p("model.current")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("B", "B", "A"),
          charge,
          voltage,
          symbol(String.raw`E_\mathrm{g}`, "Eg", "J"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`U_0 = \frac{h}{e}\,f - U_\mathrm{f}`}
        reads={p("model.start")}
        symbols={[
          symbol("U_0", "U0", "V"),
          symbol("h", "h", "J·s"),
          charge,
          symbol("f", "f", "Hz"),
          symbol(String.raw`U_\mathrm{f}`, "Uf", "V"),
        ]}
      />
      <p>{p("model.planck")}</p>
      <Equation
        tex={String.raw`h_1 = \frac{e\,U_0\,\lambda}{c}`}
        reads={p("model.alone")}
        symbols={[
          symbol("h_1", "h1", "J·s"),
          charge,
          symbol("U_0", "U0", "V"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.board")}</p>
      <Linked text={p("model.backwards")} exhibit="photoeffect" />
    </>
  );
}

/** How a blue diode makes white light, and how much of it. */
function White() {
  const { p } = useWords();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const { bulb, tube, diode } = LUMEN_PER_W;
  return (
    <>
      <p>{p("model.white")}</p>
      <p>{p("model.lumen", { diode: n(diode), bulb: n(bulb), tube: n(tube), times: n(diode / bulb) })}</p>
      <Linked text={p("model.bulb")} exhibit="glow" />
    </>
  );
}

export function LedModel() {
  return (
    <>
      <ColourEquations />
      <VoltageEquations />
      <White />
    </>
  );
}

export function LedComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U_\mathrm{N} = U + R\,I \\[4pt] I = \frac{k T}{e R}\,W\!\left(\frac{e R\,I_0}{k T}\,\mathrm{e}^{e (U_\mathrm{N} - U_0)/(k T)}\right) \end{gathered}`}
        reads={p("computed.lambert")}
        symbols={[
          symbol(String.raw`U_\mathrm{N}`, "UN", "V"),
          symbol("U", "U", "V"),
          symbol("R", "R", "Ω"),
          symbol("I", "I", "A"),
          symbol("W", "W"),
          symbol("I_0", "I0", "A"),
          symbol("U_0", "U0", "V"),
          symbol("e", "e", "C"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LedTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WarmthView />
        <figcaption className="text-center text-caption text-muted">{p("warmth.caption")}</figcaption>
      </figure>
      <Linked text={p("sweet.switch")} exhibit="transistor" />
    </>
  );
}
