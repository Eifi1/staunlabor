/**
 * The text below the play of the kernel as a boiler: `PopcornModel`, `PopcornComputed`, `PopcornTrick`.
 *
 * `popcorn-page.tsx` holds the state and the play, `popcorn-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GrowthView, MoistureChart } from "./popcorn-views";
import { figures, type Kernel } from "./simulate/popcorn";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.popcorn.${part}.${key}`);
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
    ps: { tex: String.raw`p_\text{s}`, meaning: s("ps"), unit: "Pa" },
    p0: { tex: "p_0", meaning: s("p0"), unit: "Pa" },
    dp: { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
    m: { tex: "m", meaning: s("m"), unit: "g" },
    t: { tex: "T", meaning: s("T"), unit: "K" },
  };
}

/** The steam's pressure over free water, in the kernel, and when the hull gives way. */
function PressureEquations() {
  const w = useWords("model");
  const { s, ps, p0, dp, m, t } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\ln\frac{p_\text{s}}{p_\text{c}} = \frac{T_\text{c}}{T} \sum_{i=1}^{6} a_i \left(1 - \frac{T}{T_\text{c}}\right)^{n_i}`}
        reads={w("free")}
        symbols={[
          ps,
          t,
          { tex: String.raw`p_\text{c}`, meaning: s("pc"), unit: "Pa" },
          { tex: String.raw`T_\text{c}`, meaning: s("Tc"), unit: "K" },
          { tex: "a_i,\\ n_i", meaning: s("ai") },
        ]}
      />
      <p>{w("free_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p &= a(m)\,p_\text{s}(T) \\ a(m) &= 1 - e^{-0.138\,m^{1.127}} \end{aligned}`}
        reads={w("bound")}
        symbols={[{ tex: "p", meaning: s("p"), unit: "Pa" }, { tex: "a", meaning: s("a") }, m, ps, t]}
      />
      <p>{w("bound_numbers")}</p>
      <Equation
        tex={String.raw`a(m)\,p_\text{s}(T) = p_0 + \Delta p`}
        reads={w("pop")}
        symbols={[{ tex: "a", meaning: s("a") }, m, ps, t, p0, dp]}
      />
      <p>{w("pop_numbers")}</p>
    </>
  );
}

/** How far steam grows, and how much room all the water would take. */
function GrowthEquations() {
  const w = useWords("model");
  const { s, p0, dp, m, t } = useSymbols();
  return (
    <>
      <p>{w("growth_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{V}{V_0} &= \left(\frac{p_0 + \Delta p}{p_0}\right)^{1/\gamma} \\ \frac{V_\text{W}}{V_0} &= \frac{m}{100\ \text{g}} \cdot \frac{R\,T}{M\,p_0\,v_0} \end{aligned}`}
        reads={w("growth")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "V_0", meaning: s("V0"), unit: "m³" },
          { tex: String.raw`V_\text{W}`, meaning: s("VW"), unit: "m³" },
          p0,
          dp,
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          m,
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          t,
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "v_0", meaning: s("v0"), unit: "m³/kg" },
        ]}
      />
      <p>{w("growth_numbers")}</p>
    </>
  );
}

export function PopcornModel() {
  const w = useWords("model");
  return (
    <>
      <p>{w("intro")}</p>
      <PressureEquations />
      <GrowthEquations />
      <p>{w("open")}</p>
      <Linked text={w("geyser")} exhibit="geyser" />
    </>
  );
}

export function PopcornComputed() {
  const c = useWords("computed");
  const { s } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{d}T}{\mathrm{d}t} &= \frac{T_\text{L} - T}{\tau} \\ \Rightarrow\ T &= T_\text{L} - (T_\text{L} - T_0)\,e^{-t/\tau} \end{aligned}`}
        reads={c("heating")}
        symbols={[
          { tex: "T", meaning: s("Tk"), unit: "°C" },
          { tex: String.raw`T_\text{L}`, meaning: s("TL"), unit: "°C" },
          { tex: "T_0", meaning: s("T0"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PopcornTrick({ start }: { start: Kernel | null }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <GrowthView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.popcorn.growth.caption")}
          </figcaption>
        </figure>
      )}
      <p>{s("dry")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MoistureChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.popcorn.moisture.caption")}
        </figcaption>
      </figure>
    </>
  );
}
