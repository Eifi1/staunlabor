/**
 * The text below the play of "The tone that carries a drop": `SoundliftModel`,
 * `SoundliftComputed`, `SoundliftTrick`.
 *
 * `soundlift-page.tsx` holds the state and the play, `soundlift-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/soundlift";
import { TrickView } from "./soundlift-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.soundlift.${part}.${key}`);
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

/** The wind at the node, its suction, and the measure of the two. */
function WindEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`v_0 = \frac{p_0}{\rho_0 c}, \qquad \Delta p = -\frac{9}{16}\,\rho_0 v_0^2\,\sin^2\theta`}
        reads={m("wind")}
        symbols={[
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: String.raw`\rho_0`, meaning: s("rho0"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("wind_numbers")}</p>
      <Equation
        tex={String.raw`\mathrm{Ba} = \frac{a\,p_0^2}{\sigma\,\rho_0 c^2}`}
        reads={m("bond")}
        symbols={[
          { tex: String.raw`\mathrm{Ba}`, meaning: s("Ba") },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
        ]}
      />
    </>
  );
}

/** The shape of least energy, and the loudest level it exists at. */
function ShapeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{E}{4\pi a^2\sigma} &= s(\chi) - \frac{\mathrm{Ba}}{12}\,\big(1 + \kappa(\chi)\big) \\ \Rightarrow\ \mathrm{Ba} &= 12\,\frac{s'(\chi)}{\kappa'(\chi)} \end{aligned}`}
        reads={m("shape")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: String.raw`\chi`, meaning: s("chi") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
        ]}
      />
      <p>{m("shape_numbers")}</p>
      <Equation
        tex={String.raw`p_\text{max} = \sqrt{\frac{3.27\,\sigma\,\rho_0 c^2}{a}}`}
        reads={m("burst")}
        symbols={[{ tex: String.raw`p_\text{max}`, meaning: s("pmax"), unit: "Pa" }]}
      />
      <p>{m("burst_numbers")}</p>
      <p>{m("measured")}</p>
    </>
  );
}

/** The softest level. */
function CarryEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`p_\text{min} = \sqrt{\frac{4\,\rho_l\,g\,\rho_0 c^2}{3\,\Phi\,k}}, \qquad \Phi = \frac{2 + \kappa}{3}`}
        reads={m("least")}
        symbols={[
          { tex: String.raw`p_\text{min}`, meaning: s("pmin"), unit: "Pa" },
          { tex: String.raw`\rho_l`, meaning: s("rhol"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{m("least_numbers")}</p>
    </>
  );
}

export function SoundliftModel() {
  const m = useWords("model");
  return (
    <>
      <Linked text={m("intro")} exhibit="acoustic" />
      <WindEquations />
      <ShapeEquations />
      <CarryEquations />
      <Linked text={m("rain")} exhibit="raindrop" />
    </>
  );
}

export function SoundliftComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s &= \tfrac12\Big(\chi^{2/3} + \chi^{-4/3}\,\frac{\operatorname{artanh} e}{e}\Big) \\ \kappa &= \frac{\alpha}{2 - \alpha}, \quad \alpha = \frac{2}{e^2}\Big(1 - \frac{\arcsin e}{\chi\,e}\Big) \\ e^2 &= 1 - \frac{1}{\chi^2} \end{aligned}`}
        reads={c("spheroid")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\chi`, meaning: s("chi") },
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SoundliftTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.soundlift.sweet.trick")}</p>
      <p>{t("experiments.soundlift.sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.soundlift.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
