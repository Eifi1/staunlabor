/**
 * The text below the play of the chimney that catches the smoke: `SmokefilterModel`, `SmokefilterComputed`, `SmokefilterTrick`.
 *
 * Apart from `smokefilter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `smokefilter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/smokefilter";
import { SizeChart } from "./smokefilter-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.smokefilter.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.smokefilter.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function SmokefilterTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.share")}</p>
      <p>{p("sweet.size")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SizeChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("chart.size_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.measured")}</p>
    </>
  );
}

export function SmokefilterModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Linked text={p("model.to_ionwind")} to="ionwind" />
      <Equation
        tex={String.raw`\begin{aligned} q ={}& 3\pi\varepsilon_0 d^2 E\,\frac{t}{t + \tau} \\ &+ \frac{2\pi\varepsilon_0 d\,k\,T}{e}\,\ln\!\left(1 + \frac{t}{t_0}\right) \end{aligned}`}
        reads={p("model.charge")}
        symbols={[
          symbol("q", "q", "C"),
          symbol("d", "d", "m"),
          symbol("E", "E", "V/m"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("t_0", "t0", "s"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
          symbol("e", "e", "C"),
        ]}
      />
      <p>{p("model.counts")}</p>
      <Linked text={p("model.to_smokealarm")} to="smokealarm" />
      <Equation
        tex={String.raw`w = \frac{q\,E_\mathrm{p}\,C}{3\pi\,\eta\,d}`}
        reads={p("model.drift")}
        symbols={[
          symbol("w", "w", "m/s"),
          symbol("q", "q", "C"),
          symbol(String.raw`E_\mathrm{p}`, "Ep", "V/m"),
          symbol("C", "C"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("d", "d", "m"),
        ]}
      />
      <Linked text={p("model.to_millikan")} to="millikan" />
      <Equation
        tex={String.raw`\frac{n}{n_0} = \exp\!\left(-\frac{w\,A}{Q}\right)`}
        reads={p("model.deutsch")}
        symbols={[
          symbol("n", "n"),
          symbol("n_0", "n0"),
          symbol("w", "w", "m/s"),
          symbol("A", "A", "m²"),
          symbol("Q", "Q", "m³/s"),
        ]}
      />
      <p>{p("model.dust")}</p>
      <p>{p("model.soot")}</p>
    </>
  );
}

export function SmokefilterComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} N = \frac{j}{e\,b\,E}, \quad j = 4.12 \cdot 10^{-32}\,E^5 \\ \tau = \frac{4\varepsilon_0}{N\,e\,b}, \quad t_0 = \frac{8\varepsilon_0\,k\,T}{d\,v\,N\,e^2} \end{gathered}`}
        reads={p("computed.ions")}
        symbols={[
          symbol("N", "N", "1/m³"),
          symbol("j", "j", "A/m²"),
          symbol("b", "b", "m²/(V·s)"),
          symbol("v", "v", "m/s"),
          symbol("E", "E", "V/m"),
          symbol("e", "e", "C"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("t_0", "t0", "s"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
          symbol("k", "k", "J/K"),
          symbol("T", "T", "K"),
          symbol("d", "d", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{n}{n_0} = \exp\!\left(-\frac{1}{s}\int_0^t w\,\mathrm{d}t'\right) \\ \int_0^t \frac{t'\,\mathrm{d}t'}{t' + \tau} = t - \tau\ln\!\left(1 + \frac{t}{\tau}\right) \end{gathered}`}
        reads={p("computed.way")}
        symbols={[
          symbol("n", "n"),
          symbol("n_0", "n0"),
          symbol("s", "s", "m"),
          symbol("w", "w", "m/s"),
          symbol("t", "t", "s"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <Equation
        tex={String.raw`U_\mathrm{s} = 6.3 \cdot 10^5 \left(\frac{273}{T}\right)^{1.65} s`}
        reads={p("computed.spark")}
        symbols={[symbol(String.raw`U_\mathrm{s}`, "Us", "V"), symbol("T", "T", "K"), symbol("s", "s", "m")]}
      />
      <p>{p("computed.low")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}
