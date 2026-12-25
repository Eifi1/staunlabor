/**
 * The text below the smoke alarms' play: `SmokealarmModel`, `SmokealarmComputed`, `SmokealarmTrick`.
 *
 * Apart from `smokealarm-page.tsx` from the first line (the size limits); the drawings are in `smokealarm-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareView } from "./smokealarm-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.smokealarm.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.smokealarm.${key}`), symbol };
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

export function SmokealarmModel() {
  const { p, symbol } = useWords();
  const [N, D, eta] = [symbol("N", "N", "1/cm³"), symbol("D", "D", "cm"), symbol(String.raw`\eta`, "eta", "1/cm²")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`N = \frac{m}{\rho\,\pi D^3/6}`}
        reads={p("model.number")}
        symbols={[N, symbol("m", "m", "g/cm³"), symbol(String.raw`\rho`, "rho", "g/cm³"), D]}
      />
      <Equation
        tex={String.raw`\begin{gathered} q = \alpha\,n^2 + \tfrac{C}{3}\,N D\,n \\[4pt] \eta = \frac{3\sqrt{\alpha\,q}}{C} \end{gathered}`}
        reads={p("model.balance")}
        symbols={[
          symbol("q", "q", "1/(cm³·s)"),
          symbol(String.raw`\alpha`, "alpha", "cm³/s"),
          symbol("n", "n", "1/cm³"),
          symbol("C", "C", "cm²/s"),
          N,
          D,
          eta,
        ]}
      />
      <Equation
        tex={String.raw`\frac{I}{I_0} = \sqrt{\left(\frac{N D}{2\eta}\right)^2 + 1} - \frac{N D}{2\eta}`}
        reads={p("model.current")}
        symbols={[symbol("I", "I", "A"), symbol("I_0", "I0", "A"), N, D, eta]}
      />
      <p>{p("model.current_numbers")}</p>
      <Linked text={p("model.to_geiger")} exhibit="geiger" />
      <Equation
        tex={String.raw`S \propto N\,\frac{D^6}{\lambda^4} \qquad (D \ll \lambda)`}
        reads={p("model.light")}
        symbols={[symbol("S", "S"), N, D, symbol(String.raw`\lambda`, "lambda", "cm")]}
      />
      <p>{p("model.light_numbers")}</p>
      <Linked text={p("model.to_sky")} exhibit="sky" />
      <p>{p("model.measured")}</p>
      <p>{p("model.fires")}</p>
    </>
  );
}

export function SmokealarmComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} S \propto N\,\frac{|S_1|^2 + |S_2|^2}{2} \\[4pt] S_1 = \sum_n \frac{2n+1}{n(n+1)}\,(a_n \pi_n + b_n \tau_n) \\[4pt] S_2 = \sum_n \frac{2n+1}{n(n+1)}\,(a_n \tau_n + b_n \pi_n) \end{gathered}`}
        reads={p("computed.mie")}
        symbols={[
          symbol("S", "S"),
          symbol("N", "N", "1/cm³"),
          symbol("S_1, S_2", "S12"),
          symbol("a_n, b_n", "ab"),
          symbol(String.raw`\pi_n, \tau_n`, "pitau"),
          symbol("n", "order"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SmokealarmTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareView />
        <figcaption className="text-center text-caption text-muted">{p("share.caption")}</figcaption>
      </figure>
      <p>{p("sweet.which")}</p>
      <p>{p("sweet.swiss")}</p>
      <Linked text={p("sweet.to_shielding")} exhibit="shielding" />
    </>
  );
}
