/**
 * The text below the band gap's play: `BandgapModel`, `BandgapComputed`, `BandgapTrick`.
 *
 * Apart from `bandgap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `bandgap-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CarriersChart } from "./bandgap-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/bandgap";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bandgap.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.bandgap.${key}`), symbol };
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

export function BandgapModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E_k = E_0 - 2\beta\,\cos\frac{k\pi}{N + 1}`}
        reads={p("model.levels")}
        symbols={[
          symbol("E_k", "E", "eV"),
          symbol("E_0", "E0", "eV"),
          symbol(String.raw`\beta`, "beta", "eV"),
          symbol("k", "k"),
          symbol("N", "N"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`E_g = D - 4\beta`}
        reads={p("model.gap")}
        symbols={[symbol("E_g", "Eg", "eV"), symbol("D", "D", "eV"), symbol(String.raw`\beta`, "beta", "eV")]}
      />
      <Equation
        tex={String.raw`n = 2\Big(\frac{2\pi m k_B T}{h^2}\Big)^{3/2} e^{-E_g/2k_B T}`}
        reads={p("model.carriers")}
        symbols={[
          symbol("n", "n", "1/m³"),
          symbol("m", "m", "kg"),
          symbol("k_B", "kB", "J/K"),
          symbol("T", "T", "K"),
          symbol("h", "h", "J·s"),
          symbol("E_g", "Eg", "J"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{hc}{\lambda} \ge E_g`}
        reads={p("model.light")}
        symbols={[
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("E_g", "Eg", "J"),
        ]}
      />
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.link_transistor")} exhibit="transistor" />
    </>
  );
}

export function BandgapComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\beta = 1.5\ \text{eV}\cdot e^{(0.25\,\text{nm} - a)/0.1\,\text{nm}}`}
        reads={p("computed.coupling")}
        symbols={[symbol(String.raw`\beta`, "beta", "eV"), symbol("a", "a", "nm")]}
      />
      <p>{p("computed.sources")}</p>
    </>
  );
}

export function BandgapTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CarriersChart warmth={setup.warmth_c} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.tenth")}</p>
      <p>{p("sweet.warm")}</p>
      <p>{p("sweet.clear")}</p>
      <Linked text={p("sweet.link_led")} exhibit="led" />
    </>
  );
}
