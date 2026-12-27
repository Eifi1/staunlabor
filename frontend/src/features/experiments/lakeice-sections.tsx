/**
 * The text below the lake's play: `LakeiceModel`, `LakeiceComputed`, `LakeiceTrick`. The page holds the state and the
 * play, `lakeice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ToneChart } from "./lakeice-views";

/** The three exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["swell", "to_swell"],
    ["stairs", "to_stairs"],
    ["ice", "to_ice"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.lakeice.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function LakeiceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.lakeice.model.${key}`);
  const s = (key: string) => t(`experiments.lakeice.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{\dfrac{D\,k^5}{\varrho_\text{w}} + g\,k}{1 + k\,h\,\dfrac{\varrho_\text{i}}{\varrho_\text{w}}}`}
        reads={m("wave")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "D", meaning: s("D"), unit: "N·m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\varrho_\text{i}`, meaning: s("rho_i"), unit: "kg/m³" },
          { tex: String.raw`\varrho_\text{w}`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{E\,h^3}{12\,(1 - \sigma^2)}`}
        reads={m("stiffness")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "N·m" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{r}{v}, \quad v = \frac{\mathrm{d}\omega}{\mathrm{d}k}`}
        reads={m("arrival")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{m("speeds")}</p>
      <p>{m("landing")}</p>
      <p>{m("too_simple")}</p>
      <Neighbours />
    </>
  );
}

export function LakeiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.lakeice.computed.${key}`);
  const s = (key: string) => t(`experiments.lakeice.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{E\,k^5}{12\,\varrho_\text{w}(1 - \sigma^2)}\,h^3 \\[4pt] {} - \omega^2 k\,\frac{\varrho_\text{i}}{\varrho_\text{w}}\,h + g\,k - \omega^2 = 0 \\[4pt] \omega = 2\pi f, \quad k = \frac{\omega}{c} \end{gathered}`}
        reads={c("cubic")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: String.raw`\varrho_\text{i}`, meaning: s("rho_i"), unit: "kg/m³" },
          { tex: String.raw`\varrho_\text{w}`, meaning: s("rho_w"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LakeiceTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.lakeice.sweet.${key}`);
  const s = (key: string) => t(`experiments.lakeice.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("land")}</p>
      <Equation
        tex={String.raw`f \cdot h \approx 31\ \text{Hz}\cdot\text{m}`}
        reads={w("product")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`r = \frac{\Delta t}{\dfrac{1}{c} - \dfrac{1}{v}}`}
        reads={w("distance")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "v", meaning: s("v_tone"), unit: "m/s" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ToneChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("holes")}</p>
    </>
  );
}
