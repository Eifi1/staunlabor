/**
 * The text below the forking vessel's play: `VesselsModel`, `VesselsComputed`, `VesselsTrick`.
 *
 * Apart from `vessels-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `vessels-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DragView } from "./vessels-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.vessels.${part}.${key}`);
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

/** What a stretch of vessel costs, and the width at which it costs least. */
function CostEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`P = \frac{8\,\mu\,\ell\,Q^2}{\pi\,r^4} + \lambda\,\pi\,r^2\,\ell`}
        reads={m("cost")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "W/m³" },
        ]}
      />
      <p>{m("prices")}</p>
      <Equation
        tex={String.raw`r^3 = \frac{4\,Q}{\pi}\sqrt{\frac{\mu}{\lambda}}`}
        reads={m("best")}
        symbols={[
          { tex: "r", meaning: s("r_best"), unit: "m" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "W/m³" },
        ]}
      />
      <p>{m("flat")}</p>
    </>
  );
}

/** The fork: the cubes, and the drag that is the same in every vessel. */
function ForkEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} Q_0 &= Q_1 + Q_2 \\ d_0^{\,3} &= d_1^{\,3} + d_2^{\,3} \end{aligned}`}
        reads={m("cubes")}
        symbols={[
          { tex: "Q_0", meaning: s("Q0"), unit: "m³/s" },
          { tex: String.raw`Q_1,\ Q_2`, meaning: s("Q12"), unit: "m³/s" },
          { tex: "d_0", meaning: s("d0"), unit: "m" },
          { tex: String.raw`d_1,\ d_2`, meaning: s("d12"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{4\,\mu\,Q}{\pi\,r^3} = \sqrt{\lambda\,\mu}`}
        reads={m("drag")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "Pa" },
          { tex: "Q", meaning: s("Q"), unit: "m³/s" },
          { tex: "r", meaning: s("r_best"), unit: "m" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "Pa·s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "W/m³" },
        ]}
      />
    </>
  );
}

export function VesselsModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CostEquations />
      <ForkEquations />
      <p>{m("measured")}</p>
      <p>{m("plants")}</p>
      <p>{m("half")}</p>
      <Linked text={m("heart")} exhibit="heart" />
      <Linked text={m("lung")} exhibit="lung" />
      <Linked text={m("tree")} exhibit="tree" />
    </>
  );
}

export function VesselsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`d_0^{\,x} = d_1^{\,x} + d_2^{\,x}, \qquad d_i = d_0\left(\frac{Q_i}{Q_0}\right)^{1/x}`}
        reads={c("exponent")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "d_0", meaning: s("d0"), unit: "m" },
          { tex: "d_i", meaning: s("d12"), unit: "m" },
          { tex: "Q_0", meaning: s("Q0"), unit: "m³/s" },
          { tex: "Q_i", meaning: s("Q12"), unit: "m³/s" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VesselsTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("feel")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DragView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.vessels.drag.caption")}</figcaption>
      </figure>
      <p>{w("answer")}</p>
      <p>{w("nearly")}</p>
    </>
  );
}
