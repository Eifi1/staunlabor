/**
 * The text below the play of the X-ray tube: `XraytubeModel`, `XraytubeComputed`, `XraytubeTrick`.
 *
 * Apart from `xraytube-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `xraytube-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { VoltagesChart } from "./xraytube-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.xraytube.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.xraytube.${key}`), symbol };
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

/** The braking rays: where they end and how much energy they carry. */
function BrakingEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E \le e\,U, \qquad \lambda_{\min} = \frac{h\,c}{e\,U}`}
        reads={p("model.end")}
        symbols={[
          symbol("E", "E", "keV"),
          symbol("e", "e", "C"),
          symbol("U", "U", "kV"),
          symbol(String.raw`\lambda_{\min}`, "lambda", "pm"),
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <p>{p("model.end_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w(E) &= 2\,k\,Z\,(e\,U - E) \\ \eta &= k\,Z\,U \end{aligned}`}
        reads={p("model.kramers")}
        symbols={[symbol("w", "w"), symbol("k", "k", "1/kV"), symbol("Z", "Z"), symbol(String.raw`\eta`, "eta")]}
      />
      <p>{p("model.kramers_numbers")}</p>
    </>
  );
}

/** The lines: their energy after Moseley, their number after Storm. */
function LineEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.knock")}</p>
      <Equation
        tex={String.raw`E_{K\alpha} \approx \tfrac{3}{4}\,E_R\,(Z - 1)^2`}
        reads={p("model.moseley")}
        symbols={[symbol(String.raw`E_{K\alpha}`, "EK", "keV"), symbol("E_R", "ER", "keV"), symbol("Z", "Z")]}
      />
      <p>{p("model.moseley_numbers")}</p>
      <Equation
        tex={String.raw`N = N_0\left(\frac{U}{U_K} - 1\right)^{1.67}`}
        reads={p("model.lines")}
        symbols={[symbol("N", "N"), symbol("N_0", "N0"), symbol("U", "U", "kV"), symbol("U_K", "UK", "kV")]}
      />
      <p>{p("model.lines_numbers")}</p>
    </>
  );
}

export function XraytubeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <BrakingEquations />
      <LineEquations />
      <Equation
        tex={String.raw`\frac{\mathrm{d}I}{\mathrm{d}x} = -\mu\,I \;\Rightarrow\; I = I_0\,e^{-\mu x}`}
        reads={p("model.through")}
        symbols={[symbol("I", "I"), symbol("I_0", "I0"), symbol(String.raw`\mu`, "mu", "1/cm"), symbol("x", "x", "cm")]}
      />
      <p>{p("model.filter_numbers")}</p>
      <p>{p("model.contrast_numbers")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.photoeffect")} exhibit="photoeffect" />
      <Linked text={p("model.bragg")} exhibit="bragg" />
      <Linked text={p("model.shielding")} exhibit="shielding" />
    </>
  );
}

export function XraytubeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} W_F &= \sum_i W_i\,e^{-\mu_{A,i}\,a - \mu_{F,i}\,d} \\ W_B &= \sum_i W_i\,e^{-\mu_{A,i}\,a - \mu_{F,i}(d - b) - \mu_{B,i}\,b} \\ C &= 1 - \frac{W_B}{W_F} \end{aligned}`}
        reads={p("computed.sum")}
        symbols={[
          symbol("W_F,\\ W_B", "W", "keV"),
          symbol("W_i", "Wi", "keV"),
          symbol(String.raw`\mu_A,\ \mu_F,\ \mu_B`, "mus", "1/cm"),
          symbol("a", "a", "cm"),
          symbol("d", "d", "cm"),
          symbol("b", "b", "cm"),
          symbol("C", "C"),
        ]}
      />
      <p>{p("computed.table")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function XraytubeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.sixty")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <VoltagesChart />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
    </>
  );
}
