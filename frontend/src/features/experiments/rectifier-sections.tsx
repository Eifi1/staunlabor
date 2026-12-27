/**
 * The text below the rectifier's play: `RectifierModel`, `RectifierComputed`, `RectifierTrick`.
 *
 * Apart from `rectifier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rectifier-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CapacitorChart } from "./rectifier-views";
import type { Supply } from "./simulate/rectifier";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rectifier.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.rectifier.${key}`), symbol };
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

export function RectifierModel() {
  const { p, symbol } = useWords();
  const pace = symbol("f", "f", "Hz");
  return (
    <>
      <p>{p("model.valve")}</p>
      <p>{p("model.bridge")}</p>
      <Equation
        tex={String.raw`U = \bigl|\hat U \sin(2\pi f t)\bigr| - 2\,U_D`}
        reads={p("model.turned")}
        symbols={[
          symbol("U", "U", "V"),
          symbol(String.raw`\hat U`, "crest", "V"),
          pace,
          symbol("t", "t", "s"),
          symbol("U_D", "UD", "V"),
        ]}
      />
      <p>{p("model.store")}</p>
      <Equation
        tex={String.raw`\Delta U \approx \frac{I}{2\,f\,C}`}
        reads={p("model.rule")}
        symbols={[symbol(String.raw`\Delta U`, "dU", "V"), symbol("I", "I", "A"), pace, symbol("C", "C", "F")]}
      />
      <Equation
        tex={String.raw`E \approx 4.44\, f\, N\, A\, B`}
        reads={p("model.transformer")}
        symbols={[symbol("E", "E", "V"), pace, symbol("N", "N"), symbol("A", "A", "m²"), symbol("B", "B", "T")]}
      />
      <Linked text={p("model.link_transformer")} exhibit="transformer" />
      <Linked text={p("model.link_led")} exhibit="led" />
    </>
  );
}

export function RectifierComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`-2\pi f R C\,\cos\alpha = \sin\alpha - \frac{2\,U_D}{\hat U}`}
        reads={p("computed.lets_go")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("R", "R", "Ω"),
          symbol("C", "C", "F"),
          symbol(String.raw`\alpha`, "alpha", "rad"),
          symbol("U_D", "UD", "V"),
          symbol(String.raw`\hat U`, "crest", "V"),
        ]}
      />
      <Equation
        tex={String.raw`U = U_0\,e^{-t/(R\,C)}`}
        reads={p("computed.falls")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("U_0", "U0", "V"),
          symbol("t", "waited", "s"),
          symbol("R", "R", "Ω"),
          symbol("C", "C", "F"),
        ]}
      />
      <p>{p("computed.meets")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.sources")}</p>
    </>
  );
}

export function RectifierTrick({ supply }: { supply: Supply | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.faster")}</p>
      {supply && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CapacitorChart supply={supply} />
          <figcaption className="text-center text-caption text-muted">{p("chart.capacitor_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.charger")}</p>
      <p>{p("sweet.price")}</p>
      <p>{p("sweet.history")}</p>
      <Linked text={p("sweet.link_mains")} exhibit="mains" />
      <Linked text={p("sweet.link_lithium")} exhibit="lithium" />
    </>
  );
}
