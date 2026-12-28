/**
 * The text below the play of the valley's page: `ValleyfogModel`, `ValleyfogComputed`, `ValleyfogTrick`.
 *
 * Apart from `valleyfog-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `valleyfog-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.valleyfog.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.valleyfog.${key}`), symbol };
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

export function ValleyfogModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.night")}</p>
      <p>{p("model.tub")}</p>
      <Equation
        tex={String.raw`T(z) = T_0 - a\,z - k\,(h - z)`}
        reads={p("model.profile")}
        symbols={[
          symbol("T(z)", "Tz", "°C"),
          symbol("z", "z", "m"),
          symbol("T_0", "T0", "°C"),
          symbol("a", "a", "K/m"),
          symbol("h", "h", "m"),
          symbol("k", "k", "K/m"),
        ]}
      />
      <p>{p("model.lid")}</p>
      <Equation
        tex={String.raw`z_N = \frac{k\,h - \Delta T}{k - a + b}`}
        reads={p("model.fog")}
        symbols={[
          symbol("z_N", "zN", "m"),
          symbol("h", "h", "m"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("k", "k", "K/m"),
          symbol("a", "a", "K/m"),
          symbol("b", "b", "K/m"),
        ]}
      />
      <p>{p("model.sun")}</p>
      <Linked text={p("model.link_mountain")} exhibit="mountain" />
    </>
  );
}

export function ValleyfogComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.start")}</p>
      <Equation
        tex={String.raw`\begin{aligned} Q = {}&\rho\,c_p\,k\left(\frac{f\,h^2}{2} + \frac{(1 - f)\,h^3}{6\,H}\right) \\ &+ L\,W \end{aligned}`}
        reads={p("computed.deficit")}
        symbols={[
          symbol("Q", "Q", "J/m²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_p", "cp", "J/(kg·K)"),
          symbol("k", "k", "K/m"),
          symbol("h", "h", "m"),
          symbol("f", "f"),
          symbol("H", "H", "m"),
          symbol("L", "L", "J/kg"),
          symbol("W", "W", "kg/m²"),
        ]}
      />
      <p>{p("computed.halving")}</p>
      <Equation
        tex={String.raw`\begin{aligned} Q(t) = {}&q\,t - (1 - A)\,\frac{S}{2} \\ &\cdot\left(1 - \cos\frac{\pi\,(t - t_a)}{D}\right) \end{aligned}`}
        reads={p("computed.balance")}
        symbols={[
          symbol("Q(t)", "Qt", "J/m²"),
          symbol("t", "t", "s"),
          symbol("q", "q", "W/m²"),
          symbol("A", "A"),
          symbol("S", "S", "J/m²"),
          symbol("t_a", "ta", "s"),
          symbol("D", "D", "s"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link_cloudform")} exhibit="cloudform" />
    </>
  );
}

export function ValleyfogTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.shape")}</p>
      <p>{p("sweet.real")}</p>
      <Linked text={p("sweet.link_foehn")} exhibit="foehn" />
    </>
  );
}
