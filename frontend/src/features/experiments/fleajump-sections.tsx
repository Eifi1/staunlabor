/**
 * The text below the play of the flea that draws a spring: `FleajumpModel`, `FleajumpComputed`, `FleajumpTrick`.
 *
 * Apart from `fleajump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fleajump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fleajump.${part}.${key}`);
}

/** The push: how long it lasts, and the power it asks for. */
function PushEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`t = \frac{2\,s}{v}`}
        reads={m("time")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{v^2/2}{\varphi\,t}`}
        reads={m("power")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "W/kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "t", meaning: s("t_any"), unit: "s" },
        ]}
      />
      <p>{m("load")}</p>
    </>
  );
}

/** What muscles do without a spring, and from which push on they need none. */
function MuscleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("alone")}</p>
      <Equation
        tex={String.raw`v_\text{M} = \sqrt[3]{3\,\varphi\,P\,s}`}
        reads={m("cube_root")}
        symbols={[
          { tex: String.raw`v_\text{M}`, meaning: s("vM"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "P", meaning: s("P"), unit: "W/kg" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`s^* = \frac{v^3}{3\,\varphi\,P}`}
        reads={m("enough")}
        symbols={[
          { tex: "s^*", meaning: s("s_enough"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "P", meaning: s("P"), unit: "W/kg" },
        ]}
      />
    </>
  );
}

export function FleajumpModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <MuscleEquations />
      <p>{m("real")}</p>
      <p>
        {m("scaling_link")}{" "}
        <TextLink href={exhibitEntry("scaling").path}>{t("experiments.exhibits.scaling.title")}</TextLink>
      </p>
    </>
  );
}

export function FleajumpComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("push")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}\vec u}{\mathrm{d}t} = \vec g - k\,|\vec u|\,\vec u`}
        reads={c("flight")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "m/s" },
          { tex: "t", meaning: s("t_flight"), unit: "s" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{c("drag")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FleajumpTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("energy")}</p>
      <p>{w("lengths")}</p>
      <p>
        {w("bow")} <TextLink href={exhibitEntry("bow").path}>{t("experiments.exhibits.bow.title")}</TextLink>
      </p>
    </>
  );
}
