/**
 * The text below the play of the sauna's page: `SaunaModel`, `SaunaComputed`, `SaunaTrick`.
 *
 * Apart from `sauna-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `sauna-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FlowView } from "./sauna-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sauna.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.sauna.${key}`), symbol };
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

export function SaunaModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} q ={}& h\,(T_L - T) \\ &+ F\,\varepsilon\,\sigma\,(T_L^4 - T^4) \\ &+ \ell\,h\,(p - p_s) \end{aligned}`}
        reads={p("model.flow")}
        symbols={[
          symbol("q", "q", "W/m²"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("T_L", "TL", "K"),
          symbol("T", "T", "K"),
          symbol("F", "F"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
          symbol(String.raw`\ell`, "lewis", "K/kPa"),
          symbol("p", "p", "kPa"),
          symbol("p_s", "ps", "kPa"),
        ]}
      />
      <p>{p("model.sweat")}</p>
      <p>{p("model.water")}</p>
      <p>{p("model.touch")}</p>
      <Equation
        tex={String.raw`T_K = \frac{e_H\,T_0 + e_B\,T_B}{e_H + e_B}`}
        reads={p("model.contact")}
        symbols={[
          symbol("T_K", "TK", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol("T_B", "TB", "°C"),
          symbol("e_H", "eH", "W·s½/(m²·K)"),
          symbol("e_B", "eB", "W·s½/(m²·K)"),
        ]}
      />
      <p>{p("model.bench")}</p>
      <p>{p("model.blood")}</p>
      <Linked text={p("model.link_contact")} exhibit="contact" />
    </>
  );
}

export function SaunaComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.skin")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T(t) ={}& T_0 + \frac{1}{e_H\sqrt{\pi}} \\ &\cdot \int_0^t \frac{q(t')}{\sqrt{t - t'}}\,dt' \end{aligned}`}
        reads={p("computed.integral")}
        symbols={[
          symbol("T(t)", "Tt", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol("e_H", "eH", "W·s½/(m²·K)"),
          symbol("q(t')", "qt", "W/m²"),
          symbol("t", "t", "s"),
          symbol("t'", "tp", "s"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`h = 1.36\,|T_L - T|^{0.3}`}
        reads={p("computed.still")}
        symbols={[symbol("h", "h", "W/(m²·K)"), symbol("T_L", "TL", "K"), symbol("T", "T", "K")]}
      />
      <Equation
        tex={String.raw`p = \varphi\,p_s(T_L) + \frac{m\,R_W\,T_L}{V}`}
        reads={p("computed.ladle")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("p_s(T_L)", "psL", "Pa"),
          symbol("m", "m", "kg"),
          symbol("R_W", "RW", "J/(kg·K)"),
          symbol("T_L", "TL", "K"),
          symbol("V", "V", "m³"),
        ]}
      />
      <p>{p("computed.tub")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.blagden")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SaunaTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.ladle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <FlowView />
        <figcaption className="text-center text-caption text-muted">{p("flow.caption")}</figcaption>
      </figure>
      <p>{p("sweet.drops")}</p>
      <Linked text={p("sweet.link_steam")} exhibit="steamburn" />
      <Linked text={p("sweet.link_fog")} exhibit="fogmirror" />
    </>
  );
}
