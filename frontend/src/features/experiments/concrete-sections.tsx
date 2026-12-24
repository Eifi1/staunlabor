/**
 * The text below the concrete's play: `ConcreteModel`, `ConcreteComputed`, `ConcreteTrick`.
 *
 * Apart from `concrete-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `concrete-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WaterView } from "./concrete-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/concrete";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.concrete.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How much has reacted, how warmth hurries it, and the water it takes. */
function ReactionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \alpha &= \alpha_u\,e^{-(\tau/t_e)^{\beta}} \\[4pt] \alpha_u &= \frac{1.031\,w}{0.194 + w} \end{aligned}`}
        reads={m("degree")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\alpha_u`, meaning: s("alpha_u") },
          { tex: "t_e", meaning: s("te"), unit: "h" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "h" },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: "w", meaning: s("w"), unit: "kg/kg" },
        ]}
      />
      <p>{m("degree_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}t_e}{\mathrm{d}t} = \exp\left[\frac{E}{R}\left(\frac{1}{T_r} - \frac{1}{T}\right)\right]`}
        reads={m("age")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: "E", meaning: s("E"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_r", meaning: s("Tr"), unit: "K" },
        ]}
      />
      <p>{m("age_numbers")}</p>
      <Equation
        tex={String.raw`W = (0.23 + 0.19)\,\alpha\,C`}
        reads={m("water")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "kg/m³" },
          { tex: "C", meaning: s("C"), unit: "kg/m³" },
        ]}
      />
      <p>{m("water_numbers")}</p>
    </>
  );
}

export function ConcreteModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <ReactionEquations />
      <Equation
        tex={String.raw`\begin{aligned} X &= \frac{0.68\,\alpha}{0.32\,\alpha + w} \\[6pt] f &= 75.75\,X^{2.677} \end{aligned}`}
        reads={m("strength")}
        symbols={[
          { tex: "X", meaning: s("X") },
          { tex: "f", meaning: s("f"), unit: "MPa" },
        ]}
      />
      <p>{m("strength_numbers")}</p>
      <Equation
        tex={String.raw`\Delta T = \frac{H\,C\,\alpha_u}{\rho\,c}`}
        reads={m("rise")}
        symbols={[
          { tex: String.raw`\Delta T`, meaning: s("dT"), unit: "K" },
          { tex: "H", meaning: s("H"), unit: "J/kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{m("rise_numbers")}</p>
      <Linked text={m("compost")} exhibit="compost" />
      <Linked text={m("heatpack")} exhibit="heatpack" />
    </>
  );
}

export function ConcreteComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \rho\,c\,\frac{\partial T}{\partial t} &= k\,\frac{\partial^2 T}{\partial x^2} + H\,C\,\frac{\partial \alpha}{\partial t} \\[8pt] -k\,\frac{\partial T}{\partial x} &= h\,(T - T_a) \end{aligned}`}
        reads={c("heat")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: "h", meaning: s("h"), unit: "W/(m²·K)" },
          { tex: "T_a", meaning: s("Ta"), unit: "K" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ConcreteTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("under")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaterView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.concrete.water.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("too_much")}</p>
      <p>{w("dam")}</p>
    </>
  );
}
