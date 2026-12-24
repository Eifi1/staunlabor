/**
 * The text below the play of the ageing cluster: `StarlifeModel`, `StarlifeComputed`, `StarlifeTrick`.
 *
 * Apart from `starlife-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `starlife-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { FuelView } from "./starlife-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.starlife.${part}.${key}`);
}

/** A sentence that ends in links to exhibits beside this one. */
function LinkLine({ text, to }: { text: string; to: readonly Exhibit[] }) {
  const { t } = useTranslation();
  return (
    <p>
      {text}
      {to.map((exhibit, k) => (
        <span key={exhibit}>
          {k > 0 ? ", " : " "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </span>
      ))}
    </p>
  );
}

/** How bright a star of a given mass is, and why so steeply. */
function BrightnessEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\frac{L}{L_\odot} = \begin{cases} 0.23\,m^{2.3} & m < 0.43 \\ m^4 & 0.43 \le m < 2 \\ 1.4\,m^{3.5} & 2 \le m \le 55 \end{cases}`}
        reads={m("luminosity")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "W" },
          { tex: String.raw`L_\odot`, meaning: s("Lsun"), unit: "W" },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("scatter")}</p>
      <Equation
        tex={String.raw`T_c \propto \frac{M}{R}, \quad L \propto \frac{R^4\,T_c^4}{M} \propto M^3`}
        reads={m("why")}
        symbols={[
          { tex: "T_c", meaning: s("Tc"), unit: "K" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "W" },
        ]}
      />
    </>
  );
}

/** How long it lasts, and the Sun's time that the rule is measured by. */
function LifetimeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tau = 10^{10}\,\text{a} \cdot \frac{m}{L/L_\odot}`}
        reads={m("lifetime")}
        symbols={[
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "a" },
          { tex: "m", meaning: s("m") },
          { tex: "L", meaning: s("L"), unit: "W" },
          { tex: String.raw`L_\odot`, meaning: s("Lsun"), unit: "W" },
        ]}
      />
      <Equation
        tex={String.raw`\tau_\odot = \frac{0.1 \cdot 0.007\,M_\odot\,c^2}{L_\odot}`}
        reads={m("sun")}
        symbols={[
          { tex: String.raw`\tau_\odot`, meaning: s("tausun"), unit: "s" },
          { tex: String.raw`M_\odot`, meaning: s("Msun"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`L_\odot`, meaning: s("Lsun"), unit: "W" },
        ]}
      />
      <p>{m("ends")}</p>
      <p>{m("oldest")}</p>
    </>
  );
}

export function StarlifeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <LinkLine text={m("binding")} to={["binding", "fusion"]} />
      <BrightnessEquations />
      <LifetimeEquations />
      <Equation
        tex={String.raw`\frac{R}{R_\odot} = \sqrt{\frac{L}{L_\odot}}\,\left(\frac{T_\odot}{T}\right)^2`}
        reads={m("radius")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`R_\odot`, meaning: s("Rsun"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "W" },
          { tex: String.raw`L_\odot`, meaning: s("Lsun"), unit: "W" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`T_\odot`, meaning: s("Tsun"), unit: "K" },
        ]}
      />
      <LinkLine text={m("colour")} to={["glow"]} />
    </>
  );
}

export function StarlifeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("turnoff_intro")}</p>
      <Equation
        tex={String.raw`m_* = \begin{cases} \left(\dfrac{10^{10}\,\text{a}}{t}\right)^{1/3} & m_* < 2 \\[2ex] \left(\dfrac{10^{10}\,\text{a}}{1.4\,t}\right)^{1/2.5} & m_* \ge 2 \end{cases}`}
        reads={c("turnoff")}
        symbols={[
          { tex: "m_*", meaning: s("mstar") },
          { tex: "t", meaning: s("t"), unit: "a" },
        ]}
      />
      <p>{c("weighed")}</p>
      <Equation
        tex={String.raw`T = T_1 \left(\frac{T_2}{T_1}\right)^{\ln(m/m_1)/\ln(m_2/m_1)}`}
        reads={c("table")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "m", meaning: s("m") },
          { tex: "m_1, m_2", meaning: s("rows") },
          { tex: "T_1, T_2", meaning: s("hot"), unit: "K" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function StarlifeTrick() {
  const w = useWords("sweet");
  const f = useWords("fuel");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FuelView />
        <figcaption className="text-center text-caption text-muted">{f("caption")}</figcaption>
      </figure>
      <p>{w("clock")}</p>
    </>
  );
}
