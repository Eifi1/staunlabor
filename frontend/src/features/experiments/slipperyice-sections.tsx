/**
 * The text below the play on why ice is slippery: `SlipperyiceModel`, `SlipperyiceComputed`, `SlipperyiceTrick`. The page holds the state
 * and the play, `slipperyice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PressureChart } from "./slipperyice-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.slipperyice.${part}.${key}`);
}

/** The two frictions: the loose layer's, and the groove's with the ice's hardness. */
function FrictionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\mu_s = c\,e^{\Delta E/(R\,T)}`}
        reads={m("surface")}
        symbols={[
          { tex: String.raw`\mu_s`, meaning: s("mu_s") },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("surface_says")}</p>
      <Equation
        tex={String.raw`\mu_g = \frac{4\sqrt{2}}{3\,\pi^{3/2}}\,\frac{1}{a}\sqrt{\frac{N}{P_h}}`}
        reads={m("groove")}
        symbols={[
          { tex: String.raw`\mu_g`, meaning: s("mu_g") },
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "P_h", meaning: s("Ph"), unit: "MPa" },
        ]}
      />
      <Equation
        tex={String.raw`P_h = 19.2 - 1.01\,\vartheta`}
        reads={m("hardness")}
        symbols={[
          { tex: "P_h", meaning: s("Ph"), unit: "MPa" },
          { tex: String.raw`\vartheta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
    </>
  );
}

export function SlipperyiceModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <FrictionEquations />
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`P_m = -13.5\,\vartheta`}
        reads={m("melting")}
        symbols={[
          { tex: "P_m", meaning: s("Pm"), unit: "MPa" },
          { tex: String.raw`\vartheta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <p>{m("melting_says")}</p>
    </>
  );
}

export function SlipperyiceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("larger")}</p>
      <Equation
        tex={String.raw`s = \frac{v^2}{2\,\mu\,g}`}
        reads={c("way")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function SlipperyiceTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("pressure")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PressureChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.slipperyice.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("debate")}</p>
      <Linked text={w("to_wire")} to="wire" />
      <Linked text={w("to_glassmaking")} to="glassmaking" />
    </>
  );
}
