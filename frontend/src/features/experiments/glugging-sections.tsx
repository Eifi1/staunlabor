/**
 * The text below the glugging bottle's play: `GluggingModel`, `GluggingComputed`, `GluggingTrick`. The page holds the state
 * and the play, `glugging-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CoreChart } from "./glugging-views";
import type { Bottle } from "./simulate/glugging";

/** Taking turns: how long the bottle takes, and the rhythm of the air spring. */
function TurnsEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.glugging.model.${key}`);
  const s = (key: string) => t(`experiments.glugging.symbols.${key}`);
  return (
    <>
      <p>{m("time_intro")}</p>
      <Equation
        tex={String.raw`T_e = 3.7\,\frac{V}{d^{3}}\,\sqrt{\frac{d}{g}}`}
        reads={m("time")}
        symbols={[
          { tex: "T_e", meaning: s("te"), unit: "s" },
          { tex: "V", meaning: s("volume"), unit: "m³" },
          { tex: "d", meaning: s("hole"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("time_measured")}</p>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{\rho\,z\,(h + m)}{\gamma\,p_0}}`}
        reads={m("rhythm")}
        symbols={[
          { tex: "T", meaning: s("period"), unit: "s" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "z", meaning: s("air"), unit: "m" },
          { tex: "h", meaning: s("water"), unit: "m" },
          { tex: "m", meaning: s("mass"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
        ]}
      />
      <p>{m("rhythm_measured")}</p>
    </>
  );
}

/** Side by side: what is left of Torricelli's flow round an air core. */
function SwirlEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.glugging.model.${key}`);
  const s = (key: string) => t(`experiments.glugging.symbols.${key}`);
  return (
    <>
      <p>{m("swirl_intro")}</p>
      <Equation
        tex={String.raw`T_0 = \left(\frac{D}{d}\right)^{2}\sqrt{\frac{2H}{g}}`}
        reads={m("open")}
        symbols={[
          { tex: "T_0", meaning: s("t0"), unit: "s" },
          { tex: "D", meaning: s("width"), unit: "m" },
          { tex: "d", meaning: s("hole"), unit: "m" },
          { tex: "H", meaning: s("height"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`T_s = T_0\sqrt{\frac{1+x}{(1-x)^3} + \frac{2.2\,\rho_a}{\rho\,x^2}}`}
        reads={m("swirl")}
        symbols={[
          { tex: "T_s", meaning: s("ts"), unit: "s" },
          { tex: "x", meaning: s("core") },
          { tex: String.raw`\rho_a`, meaning: s("rhoa"), unit: "kg/m³" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("swirl_measured")}</p>
    </>
  );
}

/** The three exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["vessel", "to_vessel"],
    ["drain", "to_drain"],
    ["bottles", "to_bottles"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.glugging.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function GluggingModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.glugging.model.intro")}</p>
      <TurnsEquations />
      <SwirlEquations />
      <Neighbours />
    </>
  );
}

export function GluggingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glugging.computed.${key}`);
  const s = (key: string) => t(`experiments.glugging.symbols.${key}`);
  return (
    <>
      <p>{c("spring")}</p>
      <Equation
        tex={String.raw`\rho\,(h + m)\,\ddot\xi = -\frac{\gamma\,p_0}{z}\,\xi`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("water"), unit: "m" },
          { tex: "m", meaning: s("mass"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "z", meaning: s("air"), unit: "m" },
        ]}
      />
      <p>{c("levels")}</p>
      <p>{c("core")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GluggingTrick({ bottle }: { bottle: Bottle | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.glugging.sweet.${key}`);
  return (
    <>
      <p>{w("turns")}</p>
      <p>{w("side")}</p>
      {bottle && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CoreChart bottle={bottle} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("too_much")}</p>
    </>
  );
}
