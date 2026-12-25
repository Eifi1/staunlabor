/**
 * The text below the bulging ball's play: `EarthbulgeModel`, `EarthbulgeComputed`, `EarthbulgeTrick`.
 *
 * Apart from `earthbulge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `earthbulge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CoreChart } from "./earthbulge-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.earthbulge.${part}.${key}`);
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

/** Pole and equator on one level, and the short formula for a small bulge. */
function LevelEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\Phi_{\text{e}} - \frac{\omega^2 a^2}{2} = \Phi_{\text{p}}`}
        reads={m("level")}
        symbols={[
          { tex: String.raw`\Phi_{\text{e}},\ \Phi_{\text{p}}`, meaning: s("Phi"), unit: "J/kg" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} f &= \frac{a - c}{a} \approx \frac{m/2}{0.4 + 0.6\,\kappa} \\ m &= \frac{3\,\omega^2}{4\pi\,G\,\rho} \end{aligned}`}
        reads={m("short")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The spin that belongs to a shape, for any flattening. */
function ShapeEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{gathered} \frac{\omega^2}{\pi G\rho} = (1 - \kappa)\,h + \kappa\,\frac{8f}{3} \\ h = \frac{2\sqrt{1 - e^2}}{e^3}\,(3 - 2e^2)\arcsin e \\ {} - \frac{6}{e^2}\,(1 - e^2) \\ e^2 = 1 - \frac{c^2}{a^2} \end{gathered}`}
      reads={m("shape")}
      symbols={[
        { tex: "h", meaning: s("h") },
        { tex: "e", meaning: s("e") },
        { tex: String.raw`\kappa`, meaning: s("kappa") },
        { tex: "f", meaning: s("f") },
      ]}
    />
  );
}

export function EarthbulgeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LevelEquations />
      <ShapeEquation />
      <p>{m("limit")}</p>
      <p>{m("real")}</p>
      <Linked text={m("parabola")} exhibit="parabola" />
      <Linked text={m("moonbrake")} exhibit="moonbrake" />
    </>
  );
}

export function EarthbulgeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("halving")}</p>
      <Equation
        tex={String.raw`a = \frac{R}{(1 - f)^{1/3}}, \qquad c = (1 - f)\,a`}
        reads={c("radii")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function EarthbulgeTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("core")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CoreChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.earthbulge.chart.core_caption")}
        </figcaption>
      </figure>
      <p>{w("planets")}</p>
    </>
  );
}
