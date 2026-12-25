/**
 * The text below the play of the lake that freezes from the top: `LakefreezeModel`,
 * `LakefreezeComputed`, `LakefreezeTrick`.
 *
 * Apart from `lakefreeze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lakefreeze-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { DensityChart } from "./lakefreeze-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.lakefreeze.symbols.<key>`. */
const SYMBOLS = {
  T: { tex: "T", unit: "°C" },
  T0: { tex: "T_0", unit: "°C" },
  Ta: { tex: String.raw`T_\mathrm{a}`, unit: "°C" },
  Tm: { tex: String.raw`T_\mathrm{m}`, unit: "°C" },
  t: { tex: "t", unit: "s" },
  tau: { tex: String.raw`\tau`, unit: "s" },
  tice: { tex: "t_1", unit: "s" },
  tcold: { tex: "t_2", unit: "s" },
  tsolid: { tex: "t_3", unit: "s" },
  rho: { tex: String.raw`\rho`, unit: "kg/m³" },
  rhom: { tex: String.raw`\rho_\mathrm{m}`, unit: "kg/m³" },
  rhow: { tex: String.raw`\rho_\mathrm{w}`, unit: "kg/m³" },
  rhoi: { tex: String.raw`\rho_\mathrm{i}`, unit: "kg/m³" },
  a: { tex: "a_2, a_3, a_4", unit: "°C, °C², °C" },
  c: { tex: "c", unit: "J/(kg·K)" },
  D: { tex: "D", unit: "m" },
  d: { tex: "d", unit: "m" },
  gamma: { tex: String.raw`\gamma`, unit: "W/(m²·K)" },
  theta: { tex: String.raw`\theta`, unit: "K·s" },
  h: { tex: "h", unit: "m" },
  k: { tex: "k", unit: "W/(m·K)" },
  L: { tex: "L", unit: "J/kg" },
} as const;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.lakefreeze.${part}.${key}`);
}

/** One formula, its sentence and the symbols it names. */
function Formula({ tex, reads, names }: { tex: string; reads: string; names: (keyof typeof SYMBOLS)[] }) {
  const s = useWords("symbols");
  return <Equation tex={tex} reads={reads} symbols={names.map((name) => ({ ...SYMBOLS[name], meaning: s(name) }))} />;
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

export function LakefreezeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{aligned} \rho(T) &= \rho_\mathrm{m} \\ &\quad \cdot \left(1 - \frac{(T - T_\mathrm{m})^2\,(T + a_2)}{a_3\,(T + a_4)}\right) \end{aligned}`}
        reads={m("density")}
        names={["rho", "T", "rhom", "Tm", "a"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} T(t) &= T_\mathrm{a} + (T_0 - T_\mathrm{a})\,e^{-t/\tau} \\ \tau &= \frac{\rho_\mathrm{w}\,c\,D}{\gamma} \end{aligned}`}
        reads={m("cooling")}
        names={["T", "t", "Ta", "T0", "tau", "rhow", "c", "D", "gamma"]}
      />
      <p>{m("mixing")}</p>
      <Formula
        tex={String.raw`\begin{aligned} t_1 &= \frac{\rho_\mathrm{w}\,c}{\gamma}\left(D\,\ln\frac{T_0 - T_\mathrm{a}}{T_\mathrm{m} - T_\mathrm{a}}\right. \\ &\qquad \left. +\, d\,\ln\frac{T_\mathrm{m} - T_\mathrm{a}}{0 - T_\mathrm{a}}\right) \end{aligned}`}
        reads={m("skin")}
        names={["tice", "d", "Tm"]}
      />
      <p>{m("plain")}</p>
      <Formula
        tex={String.raw`\begin{aligned} h &= \sqrt{\left(\frac{k}{\gamma}\right)^2 + \frac{2k\,\theta}{\rho_\mathrm{i}\,L}} - \frac{k}{\gamma} \\ \theta &= (0 - T_\mathrm{a})\,(t - t_1) \end{aligned}`}
        reads={m("ice")}
        names={["h", "k", "gamma", "theta", "rhoi", "L", "Ta", "tice"]}
      />
      <Linked text={m("ice_link")} exhibit="ice" />
      <Formula
        tex={String.raw`\begin{aligned} t_2 &= t_1 + \frac{\rho_\mathrm{w}\,c\,(D - d)\,T_\mathrm{m}}{\gamma\,(0 - T_\mathrm{a})} \\ t_3 &= t_2 + \frac{\rho_\mathrm{w}\,L\,D}{\gamma\,(0 - T_\mathrm{a})} \end{aligned}`}
        reads={m("sinks")}
        names={["tcold", "tsolid", "D", "d", "L"]}
      />
      <p>{m("real")}</p>
      <Linked text={m("cellar_link")} exhibit="cellar" />
    </>
  );
}

export function LakefreezeComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("closed")}</p>
      <Formula
        tex={String.raw`\rho_\mathrm{w}\,c\,D\,\frac{\mathrm{d}T}{\mathrm{d}t} = -\gamma\,(T - T_\mathrm{a})`}
        reads={c("newton")}
        names={["rhow", "c", "D", "T", "gamma", "Ta"]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LakefreezeTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("peak")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DensityChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.lakefreeze.density.caption")}
        </figcaption>
      </figure>
      <p>{w("floats")}</p>
      <p>{w("both")}</p>
    </>
  );
}
