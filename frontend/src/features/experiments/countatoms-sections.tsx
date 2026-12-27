/**
 * The text below the play of the page on counting atoms: `CountatomsModel`, `CountatomsComputed`, `CountatomsTrick`.
 *
 * Apart from `countatoms-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `countatoms-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ModernChart, WaysChart } from "./countatoms-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.countatoms.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.countatoms.${key}`), symbol };
}

const AVOGADRO = String.raw`N_\mathrm{A}`;

export function CountatomsModel() {
  const { p, symbol } = useWords();
  const volume = symbol("V", "V", "m³");
  const diameter = symbol("d", "d", "m");
  const count = symbol("N", "N");
  const edge = symbol("a", "a", "m");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex={String.raw`V = \frac{\pi\,d^3}{6}`} reads={p("model.volume")} symbols={[volume, diameter]} />
      <Equation tex={String.raw`N = \frac{8\,V}{a^3}`} reads={p("model.count")} symbols={[count, volume, edge]} />
      <p>{p("model.box")}</p>
      <Equation
        tex={String.raw`\frac{u_N}{N} = \sqrt{\left(\frac{3\,u_d}{d}\right)^{2} + \left(\frac{3\,u_a}{a}\right)^{2}}`}
        reads={p("model.unsure")}
        symbols={[symbol("u_N", "uN"), count, symbol("u_d", "ud", "m"), diameter, symbol("u_a", "ua", "m"), edge]}
      />
      <Equation
        tex={String.raw`${AVOGADRO} = \frac{M}{m}\,N`}
        reads={p("model.mole")}
        symbols={[symbol(AVOGADRO, "NA", "1/mol"), symbol("M", "M", "kg/mol"), symbol("m", "m", "kg"), count]}
      />
    </>
  );
}

export function CountatomsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <p>{p("computed.digits")}</p>
      <Equation
        tex={String.raw`${AVOGADRO} = \frac{K}{h}`}
        reads={p("computed.planck")}
        symbols={[symbol(AVOGADRO, "NA", "1/mol"), symbol("K", "K", "J·s/mol"), symbol("h", "h", "J·s")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** Nobody counts one by one; and how well very different ways agree. */
export function CountatomsTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.never")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WaysChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.ways_caption")}</figcaption>
      </figure>
      <p>{p("sweet.ways")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ModernChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.modern_caption")}</figcaption>
      </figure>
      <p>{p("sweet.kilogram")}</p>
      <p>
        {p("sweet.links")}{" "}
        <TextLink href={exhibitEntry("bragg").path}>{t("experiments.exhibits.bragg.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("brownian").path}>{t("experiments.exhibits.brownian.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("oilfilm").path}>{t("experiments.exhibits.oilfilm.title")}</TextLink>
      </p>
    </>
  );
}
