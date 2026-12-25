/**
 * The text below the föhn's play: `FoehnModel`, `FoehnComputed`, `FoehnTrick`.
 *
 * Apart from `foehn-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `foehn-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./foehn-views";
import type { Crossing } from "./simulate/foehn";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.foehn.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.foehn.${key}`), symbol };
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

/** What sinking alone gives: the air from aloft against the air that stands below it. */
function DrawnEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} T_B &= T_0 - \gamma\,z_B \\ \Delta T_{\downarrow} &= (\Gamma_d - \gamma)\,z_B, \quad \Gamma_d = \frac{g}{c_{pd}} \end{aligned}`}
        reads={p("model.drawn")}
        symbols={[
          symbol("T_B", "TB", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol(String.raw`\gamma`, "gamma", "K/m"),
          symbol("z_B", "zB", "m"),
          symbol(String.raw`\Delta T_{\downarrow}`, "dTd", "K"),
          symbol(String.raw`\Gamma_d`, "Gd", "K/m"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`c_{pd}`, "cpd", "J/(kg·K)"),
        ]}
      />
      <p>{p("model.drawn_numbers")}</p>
    </>
  );
}

/** What the rain adds: where the cloud begins, how slowly the air cools in it, and what stays. */
function RainEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.rain_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} e_s(\vartheta) &= a\,\exp\frac{b\,\vartheta}{\vartheta + c}, \quad r_s = \frac{\varepsilon\,e_s}{p - e_s} \\ r_s(z_W) &= \frac{\varepsilon\,\varphi\,e_s(T_B)}{p_B - \varphi\,e_s(T_B)} \end{aligned}`}
        reads={p("model.base")}
        symbols={[
          symbol("e_s", "es", "Pa"),
          symbol(String.raw`\vartheta`, "theta", "°C"),
          symbol("a, b, c", "abc"),
          symbol("r_s", "rs", "kg/kg"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("p", "p", "Pa"),
          symbol("p_B", "pB", "Pa"),
          symbol("z_W", "zW", "m"),
          symbol(String.raw`\varphi`, "phi"),
        ]}
      />
      <Equation
        tex={String.raw`\Gamma_w = g\,\frac{1 + \dfrac{L_v\,r_s}{R_{sd}\,T}}{c_{pd} + \dfrac{L_v^2\,r_s}{R_{sw}\,T^2}}`}
        reads={p("model.moist")}
        symbols={[
          symbol(String.raw`\Gamma_w`, "Gw", "K/m"),
          symbol("L_v", "Lv", "J/kg"),
          symbol(String.raw`R_{sd}`, "Rsd", "J/(kg·K)"),
          symbol(String.raw`R_{sw}`, "Rsw", "J/(kg·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Delta T &= \Delta T_{\downarrow} + \Delta T_{R} \\ \Delta T_{R} &= \int_{z_W}^{z_K} (\Gamma_d - \Gamma_w)\,\mathrm{d}z \end{aligned}`}
        reads={p("model.sum")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol(String.raw`\Delta T_{R}`, "dTr", "K"),
          symbol("z_K", "zK", "m"),
        ]}
      />
      <p>{p("model.rain_numbers")}</p>
    </>
  );
}

export function FoehnModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <DrawnEquations />
      <RainEquations />
      <Equation
        tex={String.raw`\varphi_L = \frac{e_L}{e_s(T_L)}, \qquad e_L = \frac{r_K\,p_0}{\varepsilon + r_K}`}
        reads={p("model.dry")}
        symbols={[
          symbol(String.raw`\varphi_L`, "phiL"),
          symbol("e_L", "eL", "Pa"),
          symbol("T_L", "TL", "°C"),
          symbol("r_K", "rK", "kg/kg"),
          symbol("p_0", "p0", "Pa"),
        ]}
      />
      <p>{p("model.dry_numbers")}</p>
      <p>{p("model.found")}</p>
      <p>{p("model.earth")}</p>
      <Linked text={p("model.link_mountain")} exhibit="mountain" />
      <Linked text={p("model.link_front")} exhibit="front" />
    </>
  );
}

export function FoehnComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \uparrow\ \frac{\mathrm{d}T}{\mathrm{d}z} &= \begin{cases} -\Gamma_d & z < z_W \\ -\Gamma_w(T, p) & z \ge z_W \end{cases} \\ \downarrow\ \frac{\mathrm{d}T}{\mathrm{d}z} &= -\Gamma_d \end{aligned}`}
        reads={p("computed.equation")}
        symbols={[
          symbol("T", "T", "K"),
          symbol("z", "z", "m"),
          symbol("z_W", "zW", "m"),
          symbol(String.raw`\Gamma_d`, "Gd", "K/m"),
          symbol(String.raw`\Gamma_w`, "Gw", "K/m"),
          symbol("p", "p", "Pa"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FoehnTrick({ crossing }: { crossing: Crossing | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {crossing && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView crossing={crossing} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
