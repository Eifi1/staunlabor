/**
 * The text below the cooling alloy's play: `SolderModel`, `SolderComputed`, `SolderTrick`.
 *
 * Apart from `solder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `solder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { IdealView, MeltingView } from "./solder-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.solder.symbols.<key>`. */
const SYMBOLS = {
  s: { tex: "s" },
  c: { tex: "c", unit: "%" },
  cS: { tex: "c_S", unit: "%" },
  cK: { tex: "c_K", unit: "%" },
  x: { tex: "x" },
  dH: { tex: String.raw`\Delta H`, unit: "J/mol" },
  R: { tex: "R", unit: "J/(mol·K)" },
  T: { tex: "T", unit: "K" },
  Tm: { tex: "T_m", unit: "K" },
  dt: { tex: String.raw`\Delta t`, unit: "s" },
  m: { tex: "m", unit: "g" },
  h: { tex: "h", unit: "J/g" },
  K: { tex: "K", unit: "W/K" },
  TE: { tex: "T_E", unit: "°C" },
  TR: { tex: "T_R", unit: "°C" },
  mu: { tex: String.raw`\mu_i^S, \mu_i^K`, unit: "J/mol" },
  i: { tex: "i" },
  G: { tex: "G", unit: "J/mol" },
  Gi: { tex: String.raw`G_{\mathrm{Pb}}, G_{\mathrm{Sn}}`, unit: "J/mol" },
  L: { tex: "L_0, L_1", unit: "J/mol" },
  H: { tex: "H", unit: "J" },
  t: { tex: "t", unit: "s" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.solder.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.solder.symbols.${key}`) }))}
    />
  );
}

export function SolderModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.solder.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`s = \frac{c - c_K}{c_S - c_K}`} reads="model.lever" symbols={["s", "c", "cS", "cK"]} />
      <p>{m("lever_numbers")}</p>
      <Formula
        tex={String.raw`\Delta t = \frac{m\,s\,h}{K\,(T_E - T_R)}`}
        reads="model.halt"
        symbols={["dt", "m", "s", "h", "K", "TE", "TR"]}
      />
      <p>{m("halt_numbers")}</p>
      <Formula
        tex={String.raw`\ln x = -\frac{\Delta H}{R}\left(\frac{1}{T} - \frac{1}{T_m}\right)`}
        reads="model.ideal"
        symbols={["x", "dH", "R", "T", "Tm"]}
      />
      <p>{m("ideal_numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <IdealView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.solder.ideal_view.caption")}
        </figcaption>
      </figure>
    </>
  );
}

export function SolderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.solder.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\mu_i^S = \mu_i^K, \qquad i = \mathrm{Pb}, \mathrm{Sn}`}
        reads="computed.balance"
        symbols={["mu", "i"]}
      />
      <Formula
        tex={String.raw`\begin{aligned} G ={}& (1 - x)\,G_{\mathrm{Pb}} + x\,G_{\mathrm{Sn}} \\ &+ R T\,[(1 - x)\ln(1 - x) + x \ln x] \\ &+ x (1 - x)\,[L_0 + L_1 (1 - 2x)] \end{aligned}`}
        reads="computed.gibbs"
        symbols={["G", "x", "Gi", "R", "T", "L"]}
      />
      <p>{c("solved")}</p>
      <Formula
        tex={String.raw`\frac{\mathrm{d}H}{\mathrm{d}t} = -K\,(T - T_R)`}
        reads="computed.cooling"
        symbols={["H", "t", "K", "T", "TR"]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SolderTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.solder.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("both")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeltingView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.solder.melting_view.caption")}
        </figcaption>
      </figure>
      <p>{s("paste")}</p>
      <p>{s("lead_free")}</p>
      <p>
        {s("salt")} <TextLink href={exhibitEntry("saltice").path}>{t("experiments.exhibits.saltice.title")}</TextLink>
      </p>
    </>
  );
}
