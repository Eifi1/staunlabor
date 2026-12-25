/**
 * The text below the play of "Hard by quenching": `SteelModel`, `SteelComputed`,
 * `SteelTrick`.
 *
 * `steel-page.tsx` holds the state and the play, `steel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ThicknessChart } from "./steel-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.steel.${part}.${key}`);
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

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    T: { tex: "T", meaning: s("T"), unit: "°C" },
    Tb: { tex: String.raw`T_\text{b}`, meaning: s("Tb"), unit: "°C" },
    X: { tex: "X", meaning: s("X") },
    S: { tex: "S", meaning: s("S") },
    t: { tex: "t", meaning: s("t"), unit: "s" },
    mu: { tex: String.raw`\mu_n`, meaning: s("mu") },
    l: { tex: "l", meaning: s("l"), unit: "m" },
  };
}

/** How long pearlite takes, and the sum along a cooling curve. */
function RaceEquations() {
  const m = useWords("model");
  const { s, T, X, S, t } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \tau_1(T) &= \frac{F\,e^{Q/(T + 273.15)}}{2^{0.32\,G}\,(T_1 - T)^3} \\ \tau(X, T) &= S(X)\,\tau_1(T) \end{aligned}`}
        reads={m("held")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\tau_1`, meaning: s("tau1"), unit: "s" },
          T,
          X,
          { tex: "F", meaning: s("F") },
          { tex: "G", meaning: s("G") },
          { tex: "T_1", meaning: s("T1"), unit: "°C" },
          { tex: "Q", meaning: s("Q"), unit: "K" },
          S,
        ]}
      />
      <p>{m("nose")}</p>
      <Equation
        tex={String.raw`S(X) = \int_0^{t} \frac{\mathrm{d}t'}{\tau_1\bigl(T(t')\bigr)}`}
        reads={m("sum")}
        symbols={[S, X, { tex: String.raw`\tau_1`, meaning: s("tau1"), unit: "s" }, T, t]}
      />
      <p>{m("critical")}</p>
    </>
  );
}

/** What is left for martensite, and how hard the mixture is. */
function HardEquations() {
  const m = useWords("model");
  const { s, T, X } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} Y &= (1 - X)\left(1 - e^{-0.011\,(M_\text{s} - T)}\right) \\ M_\text{s} &= 539 - 423\,c - 30.4\,m \end{aligned}`}
        reads={m("snap")}
        symbols={[
          { tex: "Y", meaning: s("Y") },
          X,
          { tex: String.raw`M_\text{s}`, meaning: s("Ms"), unit: "°C" },
          T,
          { tex: "c", meaning: s("c"), unit: "%" },
          { tex: "m", meaning: s("m"), unit: "%" },
        ]}
      />
      <p>{m("left")}</p>
      <Equation
        tex={String.raw`H = X\,H_\text{P} + (1 - X)\,H_\text{M}`}
        reads={m("mix")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "HV" },
          X,
          { tex: String.raw`H_\text{P}`, meaning: s("HP"), unit: "HV" },
          { tex: String.raw`H_\text{M}`, meaning: s("HM"), unit: "HV" },
        ]}
      />
      <p>{m("scale")}</p>
    </>
  );
}

export function SteelModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <RaceEquations />
      <HardEquations />
      <p>{m("temper")}</p>
      <Linked text={m("glow")} exhibit="glow" />
      <Linked text={m("film")} exhibit="leidenfrost" />
    </>
  );
}

export function SteelComputed() {
  const c = useWords("computed");
  const { s, T, Tb, t, mu, l } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= T_\text{b} + (T_0 - T_\text{b}) \\ &\quad \cdot \sum_n C_n \cos\!\left(\mu_n \tfrac{x}{l}\right) e^{-\mu_n^2 a t/l^2} \\ \mu_n \tan\mu_n &= \frac{h\,l}{k} \end{aligned}`}
        reads={c("series")}
        symbols={[
          T,
          Tb,
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
          { tex: "C_n", meaning: s("Cn") },
          mu,
          { tex: "x", meaning: s("x"), unit: "m" },
          l,
          { tex: "a", meaning: s("a"), unit: "m²/s" },
          t,
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
        ]}
      />
      <p>{c("numbers")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SteelTrick() {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThicknessChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.steel.thick.caption")}</figcaption>
      </figure>
      <p>{s("thick")}</p>
      <p>{s("price")}</p>
    </>
  );
}
