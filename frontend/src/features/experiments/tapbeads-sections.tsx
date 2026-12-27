/**
 * The text below the play of the stream that breaks into drops: `TapbeadsModel`, `TapbeadsComputed`, `TapbeadsTrick`.
 *
 * Apart from `tapbeads-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `tapbeads-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { NeckView } from "./tapbeads-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tapbeads.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tapbeads.${key}`), symbol };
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

/** Which ripples grow: the skin saved, and Rayleigh's rate. */
export function TapbeadsModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.skin")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\Delta A}{A} = -\frac{s^2}{4}\left(1 - x^2\right), \\ x = \frac{2\pi a}{\lambda} \end{gathered}`}
        reads={p("model.area")}
        symbols={[
          symbol(String.raw`\Delta A/A`, "dA"),
          symbol("s", "s"),
          symbol("x", "x"),
          symbol("a", "a", "m"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <p>{p("model.race")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{\sigma}{\rho a^3}\,\frac{x\,I_1(x)}{I_0(x)}\left(1 - x^2\right)`}
        reads={p("model.rate")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol(String.raw`\sigma`, "sigma", "N/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("I_0, I_1", "bessel"),
        ]}
      />
      <p>{p("model.falling")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v = v_0 + g\,t, \\ a = a_0\sqrt{\frac{v_0}{v}}, \quad \lambda = \lambda_0\,\frac{v}{v_0} \end{gathered}`}
        reads={p("model.stretch")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol("t", "t", "s"),
          symbol(String.raw`v_0, a_0, \lambda_0`, "zero"),
        ]}
      />
      <p>{p("model.start")}</p>
      <Equation
        tex={String.raw`\delta_0 = \sqrt{\frac{k\,T}{\sqrt{8}\,\pi^2\,\sigma}}`}
        reads={p("model.heat")}
        symbols={[symbol(String.raw`\delta_0`, "delta", "m"), symbol("k", "k", "J/K"), symbol("T", "T", "K")]}
      />
      <Linked text={p("model.arcs")} exhibit="arcs" />
    </>
  );
}

export function TapbeadsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.sum")}</p>
      <Equation
        tex={String.raw`\ln\frac{s(t)}{s(0)} = \int_0^{t} \omega\big(a(t'), \lambda(t')\big)\,\mathrm{d}t'`}
        reads={p("computed.breaks")}
        symbols={[
          symbol("s", "s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("t", "t", "s"),
          symbol(String.raw`a(t'), \lambda(t')`, "moment", "m"),
        ]}
      />
      <Equation
        tex={String.raw`d = \sqrt[3]{6\,a_0^2\,\lambda_0}`}
        reads={p("computed.drop")}
        symbols={[symbol("d", "d", "m"), symbol(String.raw`a_0, \lambda_0`, "tap", "m")]}
      />
      <p>{p("computed.inertia")}</p>
      <p>{p("computed.bottle")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TapbeadsTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NeckView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.necks")}</p>
      <p>{p("sweet.hill")}</p>
      <p>{p("sweet.late")}</p>
      <p>{p("sweet.printer")}</p>
    </>
  );
}
