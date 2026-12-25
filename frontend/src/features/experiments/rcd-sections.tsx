/**
 * The text below the residual-current device's play: `RcdModel`, `RcdComputed`, `RcdTrick`.
 *
 * Apart from `rcd-page.tsx` from the first line (the size limits); the drawings are in `rcd-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CompareView } from "./rcd-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rcd.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.rcd.${key}`), symbol };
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

export function RcdModel() {
  const { p, symbol } = useWords();
  const missing = symbol(String.raw`I_\Delta`, "missing", "A");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\oint \vec H \cdot d\vec s = i_{\text{out}}(t) - i_{\text{back}}(t)`}
        reads={p("model.ring")}
        symbols={[
          symbol(String.raw`\vec H`, "H", "A/m"),
          symbol(String.raw`d\vec s`, "s", "m"),
          symbol(String.raw`i_{\text{out}}`, "i_out", "A"),
          symbol(String.raw`i_{\text{back}}`, "i_back", "A"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.any_load")}</p>
      <Linked text={p("model.to_transformer")} exhibit="transformer" />
      <Equation
        tex={String.raw`I_\Delta = \frac{U}{R}`}
        reads={p("model.astray")}
        symbols={[missing, symbol("U", "U", "V"), symbol("R", "R", "Ω")]}
      />
      <p>{p("model.resistance")}</p>
      <Equation
        tex={String.raw`t_{\text{off}} \le \begin{cases} 300\ \text{ms} & I_\Delta \ge I_{\Delta n} \\ 150\ \text{ms} & I_\Delta \ge 2\,I_{\Delta n} \\ 40\ \text{ms} & I_\Delta \ge 5\,I_{\Delta n} \end{cases}`}
        reads={p("model.times")}
        symbols={[
          symbol(String.raw`t_{\text{off}}`, "t_off", "ms"),
          missing,
          symbol(String.raw`I_{\Delta n}`, "rated", "A"),
        ]}
      />
      <p>{p("model.curve")}</p>
    </>
  );
}

export function RcdComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\frac{t}{t_1} = \left(\frac{t_2}{t_1}\right)^{k}, \qquad k = \frac{\ln(I_1/I)}{\ln(I_1/I_2)}`}
        reads={p("computed.between")}
        symbols={[
          symbol("t", "t_curve", "ms"),
          symbol("I", "I", "mA"),
          symbol("t_1, I_1", "first", "ms, mA"),
          symbol("t_2, I_2", "second", "ms, mA"),
          symbol("k", "k"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.to_mains")} exhibit="mains" />
    </>
  );
}

export function RcdTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CompareView />
        <figcaption className="text-center text-caption text-muted">{p("compare.caption")}</figcaption>
      </figure>
      <p>{p("sweet.thirty")}</p>
      <p>{p("sweet.limits")}</p>
    </>
  );
}
