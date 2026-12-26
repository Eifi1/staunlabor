/**
 * The text below the play of "Honey that coils itself up": `HoneycoilModel`, `HoneycoilComputed`, `HoneycoilTrick`.
 *
 * Apart from `honeycoil-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `honeycoil-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry } from "./exhibits";
import { figures, type Setup } from "./simulate/honeycoil";

/** Every symbol of the page's formulas with its unit; its meaning is `experiments.honeycoil.symbols.<key>`. */
const SYMBOLS = {
  v: { tex: "v", unit: "cm/s" },
  dash: { tex: String.raw`{}'`, unit: "1/cm" },
  g: { tex: "g", unit: "cm/s²" },
  nu: { tex: String.raw`\nu`, unit: "cm²/s" },
  v1: { tex: "v_1", unit: "cm/s" },
  a: { tex: "a", unit: "cm" },
  Q: { tex: "Q", unit: "cm³/s" },
  R: { tex: "R", unit: "cm" },
  Omega: { tex: String.raw`\Omega`, unit: "1/s" },
  OmegaV: { tex: String.raw`\Omega_\mathrm{V}`, unit: "1/s" },
  OmegaG: { tex: String.raw`\Omega_\mathrm{G}`, unit: "1/s" },
  OmegaI: { tex: String.raw`\Omega_\mathrm{I}`, unit: "1/s" },
  H: { tex: "H", unit: "cm" },
  u: { tex: "u", unit: undefined },
  s: { tex: "s", unit: "1/cm" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.honeycoil.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.honeycoil.symbols.${key}`) }))}
    />
  );
}

export function HoneycoilModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.honeycoil.model.${key}`);
  return (
    <>
      <p>{m("fall")}</p>
      <Formula
        tex={String.raw`v\,v' = g + 3\nu\,v\left(\frac{v'}{v}\right)'`}
        reads="model.stretch"
        symbols={["v", "dash", "g", "nu"]}
      />
      <p>{m("squeezed")}</p>
      <Formula tex={String.raw`a = 1.2\,\sqrt{\frac{Q}{\pi\,v_1}}`} reads="model.thread" symbols={["a", "Q", "v1"]} />
      <p>{m("circle")}</p>
      <Formula tex={String.raw`R\,\Omega = \frac{Q}{\pi a^2}`} reads="model.laid" symbols={["R", "Omega", "Q", "a"]} />
      <p>{m("three")}</p>
      <Formula
        tex={String.raw`\begin{aligned}\Omega_\mathrm{V} &= 1.36\,\frac{Q}{H a^2}\\ \Omega_\mathrm{G} &= 0.43\left(\frac{g\,Q^3}{\nu\,a^8}\right)^{1/4}\\ \Omega_\mathrm{I} &= 0.18\left(\frac{Q^4}{\nu\,a^{10}}\right)^{1/3}\end{aligned}`}
        reads="model.rates"
        symbols={["OmegaV", "OmegaG", "OmegaI", "Q", "H", "a", "g", "nu"]}
      />
      <Formula
        tex={String.raw`\Omega^4 = \Omega_\mathrm{V}^4 + \Omega_\mathrm{G}^4 + \Omega_\mathrm{I}^3\,\Omega`}
        reads="model.joined"
        symbols={["Omega", "OmegaV", "OmegaG", "OmegaI"]}
      />
      <p>{m("thick")}</p>
      <p>{m("hop")}</p>
      <p>{m("measured")}</p>
    </>
  );
}

export function HoneycoilComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.honeycoil.computed.${key}`);
  return (
    <>
      <p>{c("upwards")}</p>
      <Formula
        tex={String.raw`\begin{aligned}u' &= s\\ s' &= \frac{v^2 s - g}{3\nu\,v}\end{aligned}`}
        reads="computed.system"
        symbols={["u", "s", "v", "g", "nu"]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The table's honey: the page's start, from four heights, each twice the one before. */
const HONEY: Setup = { viscosity_cm2_s: 350, flow_ml_s: 0.08, opening_mm: 8, height_cm: 12 };
const HEIGHTS = [3, 6, 12, 24] as const;

function HeightsTable() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number | null, digits: number) => (value === null ? "–" : formatNumber(value, digits, locale));
  return (
    <figure className="space-y-1">
      <table className="mx-auto text-right text-sm">
        <thead>
          <tr>
            {["height", "speed", "thread", "coil", "turns"].map((key) => (
              <th key={key} scope="col" className="px-1.5 align-bottom font-normal">
                {t(`experiments.honeycoil.table.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HEIGHTS.map((height_cm) => {
            const shown = figures({ ...HONEY, height_cm });
            return (
              <tr key={height_cm} data-testid="height" className="font-mono">
                <td className="px-1.5">{n(height_cm, 0)}</td>
                <td className="px-1.5">{n(shown.landing_cm_s, 1)}</td>
                <td className="px-1.5">{n(shown.thread_mm, 2)}</td>
                <td className="px-1.5">{n(shown.coil_mm, 1)}</td>
                <td className="px-1.5">{n(shown.turns_s, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.honeycoil.table.caption")}
      </figcaption>
    </figure>
  );
}

export function HoneycoilTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.honeycoil.sweet.${key}`);
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("faster")}</p>
      <HeightsTable />
      <p>{s("low")}</p>
      <p>
        {s("buckling_link")}{" "}
        <TextLink href={exhibitEntry("buckling").path}>{t("experiments.exhibits.buckling.title")}</TextLink>
      </p>
    </>
  );
}
