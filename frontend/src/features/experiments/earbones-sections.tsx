/**
 * The text below the ear's play: `EarbonesModel`, `EarbonesComputed`, `EarbonesTrick`.
 *
 * Apart from `earbones-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `earbones-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ShareChart } from "./earbones-views";
import { exhibitEntry } from "./exhibits";
import type { Ear } from "./simulate/earbones";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.earbones.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.earbones.${key}`), symbol };
}

export function EarbonesModel() {
  const { p, symbol } = useWords();
  const areas = [symbol("A_1", "A1", "m²"), symbol("A_2", "A2", "m²"), symbol("h", "h")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \frac{4\,Z_1 Z}{(Z_1 + Z)^2}`}
        reads={p("model.share")}
        symbols={[symbol("T", "T"), symbol("Z_1", "Z1", "Pa·s/m"), symbol("Z", "Z", "Pa·s/m")]}
      />
      <p>{p("model.inner")}</p>
      <Equation
        tex={String.raw`Z_2 = Z_\text{i}\, A_2`}
        reads={p("model.plate")}
        symbols={[
          symbol("Z_2", "Z2", "Pa·s/m"),
          symbol(String.raw`Z_\text{i}`, "Zi", "Pa·s/m³"),
          symbol("A_2", "A2", "m²"),
        ]}
      />
      <Equation
        tex={String.raw`G = \frac{p_2}{p_1} = h\,\frac{A_1}{A_2}`}
        reads={p("model.gain")}
        symbols={[symbol("G", "G"), symbol("p_1", "p1", "Pa"), symbol("p_2", "p2", "Pa"), ...areas]}
      />
      <Equation
        tex={String.raw`Z = \frac{Z_2\, A_2}{h^2 A_1}`}
        reads={p("model.felt")}
        symbols={[symbol("Z", "Z", "Pa·s/m"), symbol("Z_2", "Z2", "Pa·s/m"), ...areas]}
      />
    </>
  );
}

export function EarbonesComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`L = 20 \log_{10} G`}
        reads={p("computed.decibels")}
        symbols={[symbol("L", "L", "dB"), symbol("G", "G")]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EarbonesTrick({ ear }: { ear: Ear | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.areas")}</p>
      {ear && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart ear={ear} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.match")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.cochlea")}{" "}
        <TextLink href={exhibitEntry("cochlea").path}>{t("experiments.exhibits.cochlea.title")}</TextLink>
      </p>
      <p>
        {p("sweet.earpop")}{" "}
        <TextLink href={exhibitEntry("earpop").path}>{t("experiments.exhibits.earpop.title")}</TextLink>
      </p>
    </>
  );
}
