/**
 * The text below the play of the helper with only two hands: `EnzymeModel`,
 * `EnzymeComputed`, `EnzymeTrick`.
 *
 * Apart from `enzyme-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `enzyme-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { JarView, TimeView } from "./enzyme-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.enzyme.${part}.${key}`);
}

/** From grabbing, letting go and splitting to the law. */
function LawEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{E} + \mathrm{S}\ \underset{k_{-1}}{\overset{k_1}{\rightleftharpoons}}\ \mathrm{X}\ \xrightarrow{\ k_\mathrm{cat}\ }\ \mathrm{E} + \mathrm{P}`}
        reads={m("scheme")}
        symbols={[
          { tex: String.raw`\mathrm{E}`, meaning: s("scheme_E") },
          { tex: String.raw`\mathrm{S}`, meaning: s("scheme_S") },
          { tex: String.raw`\mathrm{X}`, meaning: s("scheme_X") },
          { tex: String.raw`\mathrm{P}`, meaning: s("scheme_P") },
          { tex: "k_1", meaning: s("k1"), unit: "1/(mM·s)" },
          { tex: "k_{-1}", meaning: s("k1m"), unit: "1/s" },
          { tex: String.raw`k_\mathrm{cat}`, meaning: s("kcat"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`k_1\,(E_0 - X)\,S = (k_{-1} + k_\mathrm{cat})\,X`}
        reads={m("steady")}
        symbols={[
          { tex: "E_0", meaning: s("E0"), unit: "mM" },
          { tex: "X", meaning: s("X"), unit: "mM" },
          { tex: "S", meaning: s("S"), unit: "mM" },
        ]}
      />
      <Equation
        tex={String.raw`v = k_\mathrm{cat}\,X = k_\mathrm{cat}\,E_0\,\frac{S}{K_\mathrm{m} + S}, \qquad K_\mathrm{m} = \frac{k_{-1} + k_\mathrm{cat}}{k_1}`}
        reads={m("law")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "mM/s" },
          { tex: String.raw`K_\mathrm{m}`, meaning: s("Km"), unit: "mM" },
          { tex: "S", meaning: s("S"), unit: "mM" },
          { tex: "E_0", meaning: s("E0"), unit: "mM" },
        ]}
      />
      <p>{m("law_numbers")}</p>
    </>
  );
}

/** What twice the sugar brings, the same as time, and the fructose in the way. */
function DoublingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{v(2S)}{v(S)} = 2\,\frac{K_\mathrm{m} + S}{K_\mathrm{m} + 2S}`}
        reads={m("doubling")}
        symbols={[
          { tex: "v(S)", meaning: s("v"), unit: "mM/s" },
          { tex: String.raw`K_\mathrm{m}`, meaning: s("Km"), unit: "mM" },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{1}{k_\mathrm{cat}} + \frac{K_\mathrm{m}}{k_\mathrm{cat}\,S}`}
        reads={m("time")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`k_\mathrm{cat}`, meaning: s("kcat"), unit: "1/s" },
        ]}
      />
      <p>{m("clock")}</p>
      <Equation
        tex={String.raw`v = k_\mathrm{cat}\,E_0\,\frac{S}{K_\mathrm{m}\left(1 + F/K_F\right) + S}`}
        reads={m("rival")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "mM" },
          { tex: "K_F", meaning: s("KF"), unit: "mM" },
        ]}
      />
      <p>{m("rival_numbers")}</p>
      <p>{m("fails")}</p>
    </>
  );
}

export function EnzymeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LawEquations />
      <DoublingEquations />
    </>
  );
}

export function EnzymeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\Delta t = -\frac{\ln(1 - u)}{R}`}
        reads={c("pause")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "u", meaning: s("u") },
          { tex: "R", meaning: s("R"), unit: "1/s" },
        ]}
      />
      <p>{c("counted")}</p>
      <p>{c("jars")}</p>
      <Equation
        tex={String.raw`\frac{C}{K_\mathrm{m}}\,t = \left(1 + \frac{S_0}{K_F} + \frac{S_0}{K_G}\right)\ln\frac{S_0}{S_0 - P} + P\left(\frac{1}{K_\mathrm{m}} - \frac{1}{K_F} - \frac{1}{K_G}\right)`}
        reads={c("integral")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "S_0", meaning: s("S0"), unit: "mM" },
          { tex: "P", meaning: s("P"), unit: "mM" },
          { tex: "C", meaning: s("C"), unit: "mM/min" },
          { tex: String.raw`K_\mathrm{m},\ K_F,\ K_G`, meaning: s("Ks"), unit: "mM" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <JarView />
        <figcaption className="text-center text-caption text-muted">{c("jar_caption")}</figcaption>
      </figure>
      <p>{c("jar_numbers")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EnzymeTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TimeView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
