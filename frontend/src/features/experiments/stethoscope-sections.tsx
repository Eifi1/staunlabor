/**
 * The text below the stethoscope's play: `StethoscopeModel`, `StethoscopeComputed`, `StethoscopeTrick`. The page holds the state
 * and the play, `stethoscope-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DistanceChart } from "./stethoscope-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.stethoscope.${part}.${key}`);
}

/** The air shut in, the air outside, and the skin that pushes both. */
function PressureEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const air = { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" };
  return (
    <>
      <Equation
        tex={String.raw`p = \rho c^2\,\frac{\Delta V}{V}`}
        reads={m("closed")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          air,
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "m³" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`p = \frac{\rho f U}{r}`}
        reads={m("open")}
        symbols={[
          { tex: "p", meaning: s("p_open"), unit: "Pa" },
          air,
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "U", meaning: s("U"), unit: "m³/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} C_s = \frac{\pi a^4}{8T} \\[4pt] f_0 = \frac{2.405}{2\pi a}\,\sqrt{\frac{T}{\sigma}} \end{gathered}`}
        reads={m("skin")}
        symbols={[
          { tex: "C_s", meaning: s("Cs"), unit: "m³/Pa" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N/m" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "kg/m²" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["megaphone", "to_megaphone"],
    ["heart", "to_heart"],
    ["bloodflow", "to_bloodflow"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function StethoscopeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PressureEquations />
      <p>{m("own_tones")}</p>
      <p>{m("laennec")}</p>
      <Neighbours />
    </>
  );
}

export function StethoscopeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const omega = { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" };
  const impedance = { tex: "Z_s", meaning: s("Zs"), unit: "Pa·s/m³" };
  return (
    <>
      <p>{c("no_time")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Z_s = \frac{1 - x^2 + 2i\zeta x}{i\omega C_s} \\[4pt] x = f/f_0 \end{gathered}`}
        reads={c("skin")}
        symbols={[
          impedance,
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          omega,
          { tex: "C_s", meaning: s("Cs"), unit: "m³/Pa" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{p_0}{p} &= \left|B + Z_s F\right| \\[4pt] B &= \cosh \Gamma L \\[2pt] F &= \frac{S}{\rho c}\sinh \Gamma L + \frac{i\omega V_B}{\rho c^2}\,B \end{aligned}`}
        reads={c("tube")}
        symbols={[
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "p", meaning: s("p_ear"), unit: "Pa" },
          { tex: "B", meaning: s("B") },
          { tex: "F", meaning: s("F"), unit: "m³/(Pa·s)" },
          impedance,
          { tex: String.raw`\Gamma`, meaning: s("Gamma"), unit: "1/m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "V_B", meaning: s("VB"), unit: "m³" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StethoscopeTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("room")}</p>
      <p>{w("long_wave")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DistanceChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("pressing")}</p>
      <p>{w("measured")}</p>
    </>
  );
}
