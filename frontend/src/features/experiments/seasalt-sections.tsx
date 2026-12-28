/**
 * The text below the play of the page on the sea's salt: `SeasaltModel`, `SeasaltComputed`, `SeasaltTrick`.
 *
 * Apart from `seasalt-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `seasalt-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StayView } from "./seasalt-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.seasalt.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.seasalt.${key}`), symbol };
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

export function SeasaltModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.river")}</p>
      <p>{p("model.leaves")}</p>
      <Equation
        tex={String.raw`\frac{dM}{dt} = F - \frac{M}{\tau}`}
        reads={p("model.balance")}
        symbols={[
          symbol("M", "M", "t"),
          symbol("t", "t", "a"),
          symbol("F", "F", "t/a"),
          symbol(String.raw`\tau`, "tau", "a"),
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{M}{F}`}
        reads={p("model.stay")}
        symbols={[symbol(String.raw`\tau`, "tau", "a"), symbol("M", "Mtoday", "t"), symbol("F", "F", "t/a")]}
      />
      <p>{p("model.early")}</p>
      <Linked text={p("model.link_seawater")} exhibit="seawater" />
    </>
  );
}

export function SeasaltComputed() {
  const { p, symbol } = useWords();
  const shared = [
    symbol("M", "M", "t"),
    symbol("F", "F", "t/a"),
    symbol(String.raw`\tau`, "tau", "a"),
    symbol("t", "t", "a"),
  ];
  return (
    <>
      <p>{p("computed.table")}</p>
      <Equation
        tex={String.raw`\begin{gathered} M(t) = F\tau \\ {} + (M_0 - F\tau)\,e^{-t/\tau} \end{gathered}`}
        reads={p("computed.solution")}
        symbols={[...shared, symbol("M_0", "M0", "t")]}
      />
      <Equation
        tex={String.raw`\frac{M(t)}{F} = \tau\left(1 - e^{-t/\tau}\right)`}
        reads={p("computed.clock")}
        symbols={shared}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.kept")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SeasaltTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.water")}</p>
      <Equation
        tex={String.raw`\frac{c_{\mathrm{S}}}{c_{\mathrm{R}}} = \frac{\tau}{\tau_{\mathrm{W}}}`}
        reads={p("sweet.ratio")}
        symbols={[
          symbol(String.raw`c_{\mathrm{S}}`, "cS", "g/L"),
          symbol(String.raw`c_{\mathrm{R}}`, "cR", "g/L"),
          symbol(String.raw`\tau`, "tau", "a"),
          symbol(String.raw`\tau_{\mathrm{W}}`, "tauW", "a"),
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <StayView />
        <figcaption className="text-center text-caption text-muted">{p("stay.caption")}</figcaption>
      </figure>
      <p>{p("sweet.halley")}</p>
      <p>{p("sweet.joly")}</p>
      <Linked text={p("sweet.link_zircon")} exhibit="zircon" />
    </>
  );
}
