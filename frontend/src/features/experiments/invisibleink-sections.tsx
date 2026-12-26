/**
 * The text below the invisible ink's play: `InvisibleinkModel`, `InvisibleinkComputed`, `InvisibleinkTrick`.
 *
 * Apart from `invisibleink-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `invisibleink-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { WindowChart } from "./invisibleink-views";
import type { Sheet } from "./simulate/invisibleink";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.invisibleink.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.invisibleink.${key}`), symbol };
}

export function InvisibleinkModel() {
  const { p, symbol } = useWords();
  const [delta, grown, pace] = [symbol(String.raw`\Delta E`, "E"), symbol("x", "x"), symbol("p", "p")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \Delta E = \sqrt{a^2 + b^2 + c^2} \\ a = \Delta L^*,\; b = \Delta a^*,\; c = \Delta b^* \end{gathered}`}
        reads={p("model.distance")}
        symbols={[
          delta,
          symbol(String.raw`\Delta L^*`, "dL"),
          symbol(String.raw`\Delta a^*`, "da"),
          symbol(String.raw`\Delta b^*`, "db"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta E = E_m\,\frac{x^n}{1 + x^n}`}
        reads={p("model.curve")}
        symbols={[delta, symbol("E_m", "Em"), grown, symbol("n", "n")]}
      />
      <Equation
        tex={String.raw`x = A\,p\,\frac{t}{t_h}`}
        reads={p("model.grown")}
        symbols={[grown, symbol("A", "A"), pace, symbol("t", "t", "s"), symbol("t_h", "th", "s")]}
      />
      <Equation
        tex={String.raw`p = e^{\frac{E_a}{R}\left(\frac{1}{T_0} - \frac{1}{T}\right)}`}
        reads={p("model.pace")}
        symbols={[
          pace,
          symbol("E_a", "Ea", "J/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T_0", "T0", "K"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.hundred")}</p>
      <p>{p("model.acid")}</p>
    </>
  );
}

export function InvisibleinkComputed() {
  const { p, symbol } = useWords();
  const head = symbol("A", "A");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`t_s = \frac{t_h}{A\,p}\left(\frac{E_s}{E_m - E_s}\right)^{1/n}`}
        reads={p("computed.turns")}
        symbols={[
          symbol("t_s", "ts", "s"),
          symbol("t_h", "th", "s"),
          head,
          symbol("p", "p"),
          symbol("E_s", "Es"),
          symbol("E_m", "Em"),
          symbol("n", "n"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{1}{T'} = \frac{1}{T} + \frac{R}{E_a}\,\ln A`}
        reads={p("computed.matching")}
        symbols={[
          symbol("T'", "Tp", "K"),
          symbol("T", "T", "K"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("E_a", "Ea", "J/mol"),
          head,
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function InvisibleinkTrick({ sheet }: { sheet: Sheet | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "glowstick" | "browning" | "fluorescence" | "cabbage") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {sheet && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WindowChart sheet={sheet} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.heat")}</p>
      <p>{p("sweet.others")}</p>
      <p>
        {p("sweet.indicator")} {link("cabbage")}
      </p>
      <p>
        {p("sweet.uv")} {link("fluorescence")}
      </p>
      <p>
        {p("sweet.pace")} {link("glowstick")}
      </p>
      <p>
        {p("sweet.apple")} {link("browning")}
      </p>
    </>
  );
}
