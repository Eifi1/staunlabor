/**
 * The text below the play of the contrail's page: `ContrailModel`, `ContrailComputed`, `ContrailTrick`.
 *
 * Apart from `contrail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `contrail-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MixingChart } from "./contrail-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/contrail";

const T_L = String.raw`T_L`;
const ETA = String.raw`\eta`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.contrail.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.contrail.${key}`), symbol };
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

export function ContrailModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`e = e_L + G\,(T - T_L)`}
        reads={p("model.mixing")}
        symbols={[
          symbol("e", "e", "Pa"),
          symbol("e_L", "eL", "Pa"),
          symbol("G", "G", "Pa/K"),
          symbol("T", "T", "°C"),
          symbol(T_L, "TL", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`G = \frac{E\,p\,c_p}{\varepsilon\,Q\,(1 - \eta)}`}
        reads={p("model.slope")}
        symbols={[
          symbol("G", "G", "Pa/K"),
          symbol("E", "E", "kg/kg"),
          symbol("p", "p", "Pa"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("Q", "Q", "J/kg"),
          symbol(ETA, "eta"),
        ]}
      />
      <p>{p("model.efficiency")}</p>
      <p>{p("model.curve")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}e_W}{\mathrm{d}T}(T_B) = G`}
        reads={p("model.touch")}
        symbols={[
          symbol("e_W", "eW", "Pa"),
          symbol("T", "T", "°C"),
          symbol("T_B", "TB", "°C"),
          symbol("G", "G", "Pa/K"),
        ]}
      />
      <p>{p("model.limit")}</p>
      <p>{p("model.ice")}</p>
    </>
  );
}

export function ContrailComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T - T_L &= \frac{Q\,(1 - \eta)}{c_p\,N} \\ N &= 7000 \left(\frac{t}{1\,\mathrm{s}}\right)^{0.8} \end{aligned}`}
        reads={p("computed.thinning")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol(T_L, "TL", "°C"),
          symbol("Q", "Q", "J/kg"),
          symbol(ETA, "eta"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol("N", "N", "kg/kg"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.crossings")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The mixing chart in the reader's air; the clock does not matter to it. */
function Mixing({ setup }: { setup: Setup }) {
  const { height_km, warmer_k, humidity_pct, a_pct, b_pct } = setup;
  const shown = useMemo(
    () => figures({ height_km, warmer_k, humidity_pct, a_pct, b_pct, seconds: 0 }),
    [height_km, warmer_k, humidity_pct, a_pct, b_pct],
  );
  return <MixingChart shown={shown} />;
}

export function ContrailTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <Mixing setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.height")}</p>
      <p>{p("sweet.frugal")}</p>
      <p>{p("sweet.weather")}</p>
      <Linked text={p("sweet.link_mirror")} exhibit="fogmirror" />
      <Linked text={p("sweet.link_engine")} exhibit="jetengine" />
    </>
  );
}
