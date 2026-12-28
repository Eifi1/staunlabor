/**
 * The text below the play of the charging cloud: `CloudchargeModel`, `CloudchargeComputed`, `CloudchargeTrick`.
 *
 * Apart from `cloudcharge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cloudcharge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HeightChart } from "./cloudcharge-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/cloudcharge";

/** The cloud the trick's chart shows and the texts' numbers belong to: the page's start. */
const EXAMPLE: Setup = { temp_c: -20, charge_fc: 20, size_mm: 3, graupel_m3: 500, crystals_l: 100 };

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cloudcharge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cloudcharge.${key}`), symbol };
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

export function CloudchargeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{4\,g\,\varrho_g\,D}{3\,c\,\varrho}}`}
        reads={p("model.fall")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\varrho_g`, "rhog", "kg/m³"),
          symbol("D", "D", "m"),
          symbol("c", "c"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("model.touch")}</p>
      <Equation
        tex={String.raw`G = \frac{\pi}{4}\,D^2\,v\,N_e\,P\,N_g\,q`}
        reads={p("model.rate")}
        symbols={[
          symbol("G", "G", "C/(m³·s)"),
          symbol("D", "D", "m"),
          symbol("v", "v", "m/s"),
          symbol("N_e", "Ne", "1/m³"),
          symbol("P", "P"),
          symbol("N_g", "Ng", "1/m³"),
          symbol("q", "q", "C"),
        ]}
      />
      <p>{p("model.sign")}</p>
      <p>{p("model.why")}</p>
      <p>{p("model.flash")}</p>
      <Linked text={p("model.link_kelvin")} exhibit="kelvin" />
    </>
  );
}

export function CloudchargeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.slices")}</p>
      <Equation
        tex={String.raw`E = \sum_i \frac{\sigma_i}{2\,\varepsilon_0} \left(1 - \frac{a_i}{\sqrt{a_i^2 + R^2}}\right)`}
        reads={p("computed.field")}
        symbols={[
          symbol("E", "E", "V/m"),
          symbol(String.raw`\sigma_i`, "sigmai", "C/m²"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
          symbol("a_i", "ai", "m"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("computed.choices")}</p>
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.compare")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CloudchargeTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <HeightChart setup={EXAMPLE} />
        <figcaption className="text-center text-caption text-muted">{p("heights.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\sigma = \tfrac{1}{2}\,G\,v\,t^2`}
        reads={p("sweet.square")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "C/m²"),
          symbol("G", "G", "C/(m³·s)"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("sweet.answer")}</p>
      <Linked text={p("sweet.link_thunder")} exhibit="thunder" />
      <Linked text={p("sweet.link_rod")} exhibit="lightningrod" />
    </>
  );
}
