/**
 * The text below the play of the eclipse that does not come every month:
 * `EclipseModel`, `EclipseComputed`, `EclipseTrick`.
 *
 * Apart from `eclipse-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `eclipse-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { BarsView, SideView } from "./eclipse-views";
import { exhibitEntry } from "./exhibits";

/** How far the shadow may pass, and how far it does. */
function MissEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eclipse.model.${key}`);
  const s = (key: string) => t(`experiments.eclipse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`h = \frac{a}{R}\,\sin i = 60.3 \cdot \sin 5.145^\circ = 5.4`}
        reads={m("offset")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "R" },
          { tex: "a", meaning: s("a"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: "i", meaning: s("i"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`|\gamma| < 1.5433 + u`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "R" },
          { tex: "u", meaning: s("u"), unit: "R" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

/** The seasons and the saros. */
function CycleEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eclipse.model.${key}`);
  const s = (key: string) => t(`experiments.eclipse.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T = S\,\frac{180^\circ}{\Delta F} = 29.53\ \text{d}\cdot\frac{180^\circ}{30.67^\circ} = 173.31\ \text{d}`}
        reads={m("season")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: String.raw`\Delta F`, meaning: s("dF"), unit: "°" },
        ]}
      />
      <p>{m("season_numbers")}</p>
      <Equation
        tex={String.raw`223\,S = 6585.32\ \text{d}, \qquad 242\,D = 6585.36\ \text{d}`}
        reads={m("saros")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "D", meaning: s("D"), unit: "d" },
        ]}
      />
      <p>{m("saros_numbers")}</p>
    </>
  );
}

export function EclipseModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eclipse.model.${key}`);
  const s = (key: string) => t(`experiments.eclipse.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <MissEquations />
      <CycleEquations />
      <Equation
        tex={String.raw`L = \frac{r\,d}{R_s - r}`}
        reads={m("umbra")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "km" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "R_s", meaning: s("Rs"), unit: "km" },
        ]}
      />
      <p>{m("umbra_numbers")}</p>
      <p>{m("real")}</p>
      <p>
        {m("phases")} <TextLink href={exhibitEntry("phases").path}>{t("experiments.exhibits.phases.title")}</TextLink>
      </p>
    </>
  );
}

export function EclipseComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.eclipse.computed.${key}`);
  const s = (key: string) => t(`experiments.eclipse.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\gamma = (P\cos F_1 + Q\sin F_1)\,(1 - 0.0048\,|\cos F_1|)\,\frac{\sin i}{\sin 5.145^\circ}`}
        reads={c("gamma")}
        symbols={[
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "R" },
          { tex: "P", meaning: s("P"), unit: "R" },
          { tex: "Q", meaning: s("Q"), unit: "R" },
          { tex: "F_1", meaning: s("F1"), unit: "°" },
          { tex: "i", meaning: s("i"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\tau = \frac{2\sqrt{(1.5433 + u)^2 - \gamma^2}}{n}`}
        reads={c("hours")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "h" },
          { tex: "u", meaning: s("u"), unit: "R" },
          { tex: "n", meaning: s("n"), unit: "R/h" },
        ]}
      />
      <p>{c("catalogue")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EclipseTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.eclipse.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SideView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.eclipse.trick.side_caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.eclipse.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BarsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.eclipse.trick.bars_caption")}
        </figcaption>
      </figure>
    </>
  );
}
