/**
 * The text below the flute's play: `FluteholesModel`, `FluteholesComputed`, `FluteholesTrick`.
 *
 * Apart from `fluteholes-page.tsx` (the size limits): the page holds the state and the play, `fluteholes-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BeyondChart } from "./fluteholes-views";
import type { Flute } from "./simulate/fluteholes";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fluteholes.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fluteholes.${key}`), symbol };
}

export function FluteholesModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["pipes", "to_pipes"],
    ["clarinet", "to_clarinet"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f_n = \frac{n\,v}{2\,(x + m + 0.6133\,a)}`}
        reads={p("model.tube")}
        symbols={[
          symbol("f_n", "fn", "Hz"),
          symbol("n", "n"),
          symbol("v", "v", "m/s"),
          symbol("x", "x", "m"),
          symbol("m", "m", "m"),
          symbol("a", "a", "m"),
        ]}
      />
      <p>{p("model.plug")}</p>
      <Equation
        tex={String.raw`h = \left(\frac{a}{b}\right)^{2} (t + 1.5\,b)`}
        reads={p("model.hole")}
        symbols={[symbol("h", "h", "m"), symbol("a", "a", "m"), symbol("b", "b", "m"), symbol("t", "t", "m")]}
      />
      <Equation
        tex={String.raw`\frac{1}{e} = \frac{1}{h} + \frac{1}{s}`}
        reads={p("model.two_ways")}
        symbols={[symbol("e", "e", "m"), symbol("h", "h", "m"), symbol("s", "s", "m")]}
      />
      <p>{p("model.measured")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FluteholesComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} p'' = -k^2\,p, \qquad k = \frac{2\pi f}{v} \\ p'_{\text{+}} - p'_{\text{-}} = \frac{p}{h_k}, \qquad h_k = \left(\frac{a}{b}\right)^{2} \frac{\tan\!\big(k\,(t + 1.5\,b)\big)}{k} \end{gathered}`}
        reads={p("computed.wave")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("k", "k", "1/m"),
          symbol(String.raw`p'_{\text{+}},\ p'_{\text{-}}`, "jump", "Pa/m"),
          symbol("h_k", "hk", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \cot\varphi_{\text{+}} = \cot\varphi_{\text{-}} + \frac{1}{k\,h_k} \\ \varphi_{\text{M}}(f_n) = n\,\pi \end{gathered}`}
        reads={p("computed.phase")}
        symbols={[
          symbol(String.raw`\varphi_{\text{-}},\ \varphi_{\text{+}}`, "phi"),
          symbol(String.raw`\varphi_{\text{M}}`, "phi_m"),
        ]}
      />
      <p>{p("computed.fitted")}</p>
      <p>{p("computed.tuning")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FluteholesTrick({ start }: { start: Flute | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.plug")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BeyondChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.width")}</p>
      <p>{p("sweet.fork")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
