/**
 * The text below the play of the galaxy too fast at its edge: `DarkmatterModel`, `DarkmatterComputed`,
 * `DarkmatterTrick`.
 *
 * Apart from `darkmatter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `darkmatter-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MassChart } from "./darkmatter-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The scales: the weight from speed and distance, and what stars and gas hold. */
function WeightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkmatter.model.${key}`);
  const s = (key: string) => t(`experiments.darkmatter.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{v^2}{r} = \frac{G\,M}{r^2} \quad\Rightarrow\quad M = \frac{v^2\,r}{G}`}
        reads={m("weight")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "r", meaning: s("r"), unit: "kpc" },
          { tex: "G", meaning: s("G"), unit: "kpc·(km/s)²/M☉" },
          { tex: "M", meaning: s("M"), unit: "M☉" },
        ]}
      />
      <p>{m("weight_numbers")}</p>
      <Equation
        tex={String.raw`V_{\text{bar}}^2 = |V_{\text{gas}}|\,V_{\text{gas}} + \Upsilon\,V_{\text{disk}}^2`}
        reads={m("seen")}
        symbols={[
          { tex: String.raw`V_{\text{bar}}`, meaning: s("Vbar"), unit: "km/s" },
          { tex: String.raw`V_{\text{gas}}`, meaning: s("Vgas"), unit: "km/s" },
          { tex: String.raw`V_{\text{disk}}`, meaning: s("Vdisk"), unit: "km/s" },
          { tex: String.raw`\Upsilon`, meaning: s("Y"), unit: "M☉/L☉" },
        ]}
      />
      <p>{m("seen_numbers")}</p>
    </>
  );
}

/** The two ways out: a halo, or another law. */
function WaysOut() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkmatter.model.${key}`);
  const s = (key: string) => t(`experiments.darkmatter.symbols.${key}`);
  return (
    <>
      <p>{m("halo_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \rho &= \frac{\rho_0}{1 + (r/r_c)^2} \\ V_{\text{halo}}^2 &= V_\infty^2\left(1 - \frac{r_c}{r}\arctan\frac{r}{r_c}\right) \\ v^2 &= V_{\text{bar}}^2 + V_{\text{halo}}^2 \end{aligned}`}
        reads={m("halo")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "M☉/kpc³" },
          { tex: String.raw`\rho_0`, meaning: s("rho0"), unit: "M☉/kpc³" },
          { tex: "r_c", meaning: s("rc"), unit: "kpc" },
          { tex: String.raw`V_{\text{halo}}`, meaning: s("Vhalo"), unit: "km/s" },
          { tex: String.raw`V_\infty`, meaning: s("Vinf"), unit: "km/s" },
        ]}
      />
      <p>{m("halo_numbers")}</p>
      <p>{m("stars_open")}</p>
      <p>{m("law_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} g &= \frac{g_{\text{bar}}}{1 - e^{-\sqrt{g_{\text{bar}}/g_\dagger}}} \\[0.4em] g_\dagger &= 1.2 \cdot 10^{-10}\ \text{m/s}^2 \end{aligned}`}
        reads={m("law")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`g_{\text{bar}}`, meaning: s("gbar"), unit: "m/s²" },
          { tex: String.raw`g_\dagger`, meaning: s("gd"), unit: "m/s²" },
        ]}
      />
      <p>{m("law_numbers")}</p>
      <p>{m("clusters")}</p>
    </>
  );
}

export function DarkmatterModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.darkmatter.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <WeightEquations />
      <WaysOut />
      <Pointer text={m("lensing")} exhibit="lensing" />
    </>
  );
}

export function DarkmatterComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.darkmatter.computed.${key}`);
  const s = (key: string) => t(`experiments.darkmatter.symbols.${key}`);
  return (
    <>
      <p>{c("table")}</p>
      <Equation
        tex={String.raw`\Delta = \sqrt{\frac{1}{43}\sum_{k=1}^{43}\left(\frac{v_k - V_k}{\sigma_k}\right)^2}`}
        reads={c("miss")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("miss") },
          { tex: "v_k", meaning: s("vk"), unit: "km/s" },
          { tex: "V_k", meaning: s("Vk"), unit: "km/s" },
          { tex: String.raw`\sigma_k`, meaning: s("sigma"), unit: "km/s" },
        ]}
      />
      <p>{c("fit")}</p>
      <Equation
        tex={String.raw`T = \frac{2\pi\,r}{v}`}
        reads={c("lap")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function DarkmatterTrick({ stars }: { stars: number | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.darkmatter.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      {stars !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MassChart stars={stars} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("heavy")}</p>
      <p>{w("known")}</p>
    </>
  );
}
