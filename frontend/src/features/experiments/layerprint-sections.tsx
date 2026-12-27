/**
 * The text below the play of "The hollow ball from a 3D printer": `LayerprintModel`, `LayerprintComputed`, `LayerprintTrick`.
 *
 * Apart from `layerprint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `layerprint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/layerprint";

/** Every symbol of the page's formulas with its unit; its meaning is `experiments.layerprint.symbols.<key>`. */
const SYMBOLS = {
  r: { tex: "r", unit: "mm" },
  R: { tex: "R", unit: "mm" },
  z: { tex: "z", unit: "mm" },
  delta: { tex: String.raw`\Delta`, unit: "mm" },
  h: { tex: "h", unit: "mm" },
  alpha: { tex: String.raw`\alpha`, unit: "°" },
  limit: { tex: String.raw`\alpha_\mathrm{g}`, unit: "°" },
  w: { tex: "w", unit: "mm" },
  Vs: { tex: String.raw`V_\mathrm{s}`, unit: "mm³" },
  Ri: { tex: String.raw`R_\mathrm{i}`, unit: "mm" },
  s: { tex: "s", unit: "mm" },
  A: { tex: "A", unit: "mm²" },
  t: { tex: "t", unit: "s" },
  V: { tex: "V", unit: "mm³" },
  v: { tex: "v", unit: "mm/s" },
  L: { tex: "L", unit: "mm" },
  d: { tex: "d", unit: "mm" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.layerprint.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.layerprint.symbols.${key}`) }))}
    />
  );
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LayerprintModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.layerprint.model.${key}`);
  return (
    <>
      <p>{m("slices")}</p>
      <Formula tex={String.raw`r = \sqrt{R^2 - z^2}`} reads="model.radius" symbols={["r", "R", "z"]} />
      <p>{m("rim")}</p>
      <Formula tex={String.raw`\Delta = h\,\tan\alpha`} reads="model.reach" symbols={["delta", "h", "alpha"]} />
      <p>{m("half")}</p>
      <Formula
        tex={String.raw`\tan\alpha_\mathrm{g} = \frac{w}{2h}`}
        reads="model.limit"
        symbols={["limit", "w", "h"]}
      />
      <p>{m("zones")}</p>
      <Formula
        tex={String.raw`V_\mathrm{s} = \tfrac43\pi R_\mathrm{i}^3\,(1 - \sin^3\alpha_\mathrm{g})`}
        reads="model.inside"
        symbols={["Vs", "Ri", "limit"]}
      />
      <p>{m("steps")}</p>
      <Formula tex={String.raw`s = h\,\sin\alpha`} reads="model.ridge" symbols={["s", "h", "alpha"]} />
    </>
  );
}

export function LayerprintComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.layerprint.computed.${key}`);
  return (
    <>
      <p>{c("layers")}</p>
      <p>{c("thread")}</p>
      <Formula
        tex={String.raw`A = h\,(w - h) + \pi\left(\tfrac h2\right)^2`}
        reads="computed.area"
        symbols={["A", "w", "h"]}
      />
      <Formula tex={String.raw`t = \frac{V}{A\,v}`} reads="computed.time" symbols={["t", "V", "A", "v"]} />
      <Formula tex={String.raw`L = \frac{V}{\pi\,(d/2)^2}`} reads="computed.filament" symbols={["L", "V", "d"]} />
      <p>{c("left_out")}</p>
    </>
  );
}

/** The ball of the table: the page's start, printed whole. */
const BALL: Setup = {
  way: "whole",
  diameter_mm: 40,
  wall_mm: 2,
  layer_mm: 0.2,
  width_mm: 0.45,
  support: "on",
  done_pct: 100,
};
const HEIGHTS = [0.1, 0.2, 0.3] as const;

/** The same ball from thin, middling and thick layers: the slope that holds, the plastic for supports, the time. */
function HeightsTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <figure className="space-y-1">
      <table className="mx-auto text-right text-sm">
        <thead>
          <tr>
            {["layer", "slope", "support", "time"].map((key) => (
              <th key={key} scope="col" className="px-2 align-bottom font-normal">
                {t(`experiments.layerprint.table.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HEIGHTS.map((layer_mm) => {
            const shown = figures({ ...BALL, layer_mm });
            return (
              <tr key={layer_mm} data-testid="height" className="font-mono">
                <td className="px-2">{formatNumber(layer_mm, 1, locale)}</td>
                <td className="px-2">{formatNumber(shown.limit_deg, 0, locale)}</td>
                <td className="px-2">{formatNumber(shown.outside_g + shown.inside_g, 1, locale)}</td>
                <td className="px-2">{formatNumber(shown.minutes, 0, locale)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.layerprint.table.caption")}
      </figcaption>
    </figure>
  );
}

export function LayerprintTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.layerprint.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("ways")}</p>
      <p>{s("thin")}</p>
      <HeightsTable />
      <p>{s("rule")}</p>
      <Linked text={s("steppermotor_link")} exhibit="steppermotor" />
      <Linked text={s("overhang_link")} exhibit="overhang" />
    </>
  );
}
