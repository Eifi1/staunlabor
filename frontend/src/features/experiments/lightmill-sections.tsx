/**
 * The text below the play of the light mill's page: `LightmillModel`, `LightmillComputed`, `LightmillTrick`.
 *
 * Apart from `lightmill-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lightmill-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RimView } from "./lightmill-views";
import type { Setup } from "./simulate/lightmill";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lightmill.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lightmill.${key}`), symbol };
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

export function LightmillModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F_L = \left(\frac{2\,I}{c} - \frac{I}{c}\right)A = \frac{I}{c}\,A`}
        reads={p("model.light")}
        symbols={[symbol("F_L", "FL", "N"), symbol("I", "I", "W/m²"), symbol("c", "c", "m/s"), symbol("A", "A", "m²")]}
      />
      <Linked text={p("model.link_lightsail")} exhibit="lightsail" />
      <p>{p("model.warm")}</p>
      <p>{p("model.rim")}</p>
      <Equation
        tex={String.raw`F_G = \tfrac12\,p\,L^2\,\frac{\Delta T}{T}\,f(\kappa)`}
        reads={p("model.gas")}
        symbols={[
          symbol("F_G", "FG", "N"),
          symbol("p", "p", "Pa"),
          symbol("L", "L", "m"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("T", "T", "K"),
          symbol("f", "f"),
          symbol(String.raw`\kappa`, "kappa"),
        ]}
      />
      <p>{p("model.between")}</p>
      <p>{p("model.history")}</p>
    </>
  );
}

export function LightmillComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\kappa = \frac{\mu\,v}{p\,L}, \qquad v = \sqrt{2\,R_s\,T}`}
        reads={p("computed.thin")}
        symbols={[
          symbol(String.raw`\kappa`, "kappa"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
          symbol("v", "v", "m/s"),
          symbol("p", "p", "Pa"),
          symbol("L", "L", "m"),
          symbol("R_s", "Rs", "J/(kg·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} n_e &= \frac{30}{\pi\,a}\,\frac{F_G - F_L - F_B}{p\,L^2\,h(\kappa)}\,v \\[4pt] F_B &= \frac{M}{4\,a} \end{aligned}`}
        reads={p("computed.end")}
        symbols={[
          symbol("n_e", "ne", "1/min"),
          symbol("a", "a", "m"),
          symbol("F_G", "FG", "N"),
          symbol("F_L", "FL", "N"),
          symbol("F_B", "FB", "N"),
          symbol("h", "h"),
          symbol("M", "M", "N·m"),
        ]}
      />
      <Equation
        tex={String.raw`n(t) = n_e + (n_0 - n_e)\,e^{-t/\tau}`}
        reads={p("computed.settles")}
        symbols={[
          symbol("n", "n", "1/min"),
          symbol("t", "t", "s"),
          symbol("n_0", "n0", "1/min"),
          symbol("n_e", "ne", "1/min"),
          symbol(String.raw`\tau`, "tau", "s"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.real")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LightmillTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <RimView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("rim.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.light_wins")}</p>
      <Linked text={p("sweet.link_gasspeeds")} exhibit="gasspeeds" />
    </>
  );
}
