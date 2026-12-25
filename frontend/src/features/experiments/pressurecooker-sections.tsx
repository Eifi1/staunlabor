/**
 * The text below the play of "Hotter than boiling": `PressurecookerModel`, `PressurecookerComputed`,
 * `PressurecookerTrick`.
 *
 * `pressurecooker-page.tsx` holds the state and the play, `pressurecooker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PieceChart } from "./pressurecooker-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.pressurecooker.${part}.${key}`);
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

/** Where the water boils under a pressure. */
function WaterEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{aligned} p &= p_\text{a} + \Delta p \\ \ln\frac{p}{p_0} &= \frac{L}{R}\left(\frac{1}{T_0} - \frac{1}{T}\right) \end{aligned}`}
      reads={m("water")}
      symbols={[
        { tex: "p", meaning: s("p"), unit: "Pa" },
        { tex: String.raw`p_\text{a}`, meaning: s("pa"), unit: "Pa" },
        { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
        { tex: "p_0", meaning: s("p0"), unit: "Pa" },
        { tex: "T", meaning: s("T"), unit: "K" },
        { tex: "T_0", meaning: s("T0"), unit: "K" },
        { tex: "L", meaning: s("L"), unit: "J/mol" },
        { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
      ]}
    />
  );
}

/** How fast the potato softens, and how the softening adds up while the cube is warming. */
function SofteningEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const k = { tex: "k", meaning: s("k"), unit: "1/min" };
  return (
    <>
      <Equation
        tex={String.raw`k(T) = 7.49 \cdot 10^{19}\; e^{-17\,400/T}`}
        reads={m("rate")}
        symbols={[k, { tex: "T", meaning: s("Tp"), unit: "K" }]}
      />
      <p>{m("rate_numbers")}</p>
      <Equation
        tex={String.raw`x(t) = 1 - \exp\left(-\int_0^{t} k\bigl(T(t')\bigr)\,\mathrm{d}t'\right)`}
        reads={m("sum")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "t", meaning: s("t"), unit: "min" },
          k,
          { tex: "T(t')", meaning: s("Tt"), unit: "K" },
        ]}
      />
    </>
  );
}

export function PressurecookerModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <WaterEquation />
      <p>{m("water_numbers")}</p>
      <SofteningEquations />
      <p>{m("beyond")}</p>
      <p>{m("cool")}</p>
      <Linked text={m("to_egg")} exhibit="egg" />
      <Linked text={m("to_geyser")} exhibit="geyser" />
      <Linked text={m("to_glowstick")} exhibit="glowstick" />
    </>
  );
}

export function PressurecookerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T &= T_\text{w} + (T_\text{s} - T_\text{w}) \\ &\quad \cdot u(X)\,u(Y)\,u(Z) \\ u(X) &= \sum_{n=0}^{\infty} \frac{2\,(-1)^n}{\mu_n} \cos\!\left(\mu_n \tfrac{X}{A}\right) \\ &\quad \cdot e^{-\mu_n^2 a t/A^2} \\ \mu_n &= \left(n + \tfrac{1}{2}\right)\pi \end{aligned}`}
        reads={c("series")}
        symbols={[
          { tex: "T", meaning: s("Tp"), unit: "°C" },
          { tex: String.raw`T_\text{w}`, meaning: s("Tw"), unit: "°C" },
          { tex: String.raw`T_\text{s}`, meaning: s("Ts"), unit: "°C" },
          { tex: "u", meaning: s("u") },
          { tex: "X, Y, Z", meaning: s("X"), unit: "cm" },
          { tex: "A", meaning: s("A"), unit: "cm" },
          { tex: "a", meaning: s("a"), unit: "cm²/min" },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\mu_n`, meaning: s("mu") },
        ]}
      />
      <p>{c("place")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PressurecookerTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PieceChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.pressurecooker.pieces.caption")}
        </figcaption>
      </figure>
      <p>{w("pieces")}</p>
      <p>{w("mountain")}</p>
    </>
  );
}
