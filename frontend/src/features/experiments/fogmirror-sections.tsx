/**
 * The text below the fogged glass's play: `FogmirrorModel`, `FogmirrorComputed`, `FogmirrorTrick`.
 *
 * Apart from `fogmirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fogmirror-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LifeView } from "./fogmirror-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.fogmirror.symbols.<key>`. */
const SYMBOLS = {
  ws: { tex: "w_s", unit: "kg/kg" },
  w: { tex: "w", unit: "kg/kg" },
  es: { tex: "e_s", unit: "Pa" },
  p: { tex: "p", unit: "Pa" },
  T: { tex: "T", unit: "°C" },
  Td: { tex: "T_d", unit: "°C" },
  gamma: { tex: String.raw`\gamma` },
  phi: { tex: String.raw`\varphi` },
  TR: { tex: "T_R", unit: "°C" },
  j: { tex: "j", unit: "kg/(m²·s)" },
  h: { tex: "h", unit: "W/(m²·K)" },
  hs: { tex: "h_s", unit: "W/(m²·K)" },
  cp: { tex: "c_p", unit: "J/(kg·K)" },
  C: { tex: "C", unit: "J/(m²·K)" },
  L: { tex: "L", unit: "J/kg" },
  t: { tex: "t", unit: "s" },
  phiA: { tex: String.raw`\varphi_A` },
  phiN: { tex: String.raw`\varphi_N` },
  TA: { tex: "T_A", unit: "°C" },
  k: { tex: "k", unit: "W/(m·K)" },
  H: { tex: "H", unit: "m" },
  Ra: { tex: String.raw`\mathrm{Ra}` },
  Pr: { tex: String.raw`\mathrm{Pr}` },
  T0: { tex: "T_0", unit: "°C" },
  tau: { tex: String.raw`\tau`, unit: "s" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.fogmirror.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.fogmirror.symbols.${key}`) }))}
    />
  );
}

export function FogmirrorModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fogmirror.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`\begin{gathered} w_s(T) = 0.622\,\frac{e_s(T)}{p - e_s(T)} \\ e_s(T) = 610.94\ \mathrm{Pa} \cdot e^{\frac{17.625\,T}{243.04 + T}} \end{gathered}`}
        reads="model.holds"
        symbols={["ws", "es", "p", "T"]}
      />
      <p>{m("holds_numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} T_d = \frac{243.04\,\gamma}{17.625 - \gamma} \\ \gamma = \ln \varphi + \frac{17.625\,T_R}{243.04 + T_R} \end{gathered}`}
        reads="model.dew"
        symbols={["Td", "gamma", "phi", "TR"]}
      />
      <p>{m("dew_numbers")}</p>
      <Formula
        tex={String.raw`j = \frac{h}{c_p}\,\big(w - w_s(T)\big)`}
        reads="model.settles"
        symbols={["j", "h", "cp", "w", "ws", "T"]}
      />
      <Formula
        tex={String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = (h + h_s)(T_R - T) + L\,j`}
        reads="model.warms"
        symbols={["C", "T", "t", "h", "hs", "TR", "L", "j"]}
      />
      <p>{m("warms_numbers")}</p>
      <Formula
        tex={String.raw`\varphi_N = \varphi_A\,\frac{e_s(T_A)}{e_s(T_R)}`}
        reads="model.airing"
        symbols={["phiN", "phiA", "es", "TA", "TR"]}
      />
      <p>{m("airing_numbers")}</p>
    </>
  );
}

export function FogmirrorComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.fogmirror.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{aligned} h ={} & \frac{k}{H}\,\Bigg(0.68 \\ & + \frac{0.67\,\mathrm{Ra}^{1/4}}{\left(1 + (0.492/\mathrm{Pr})^{9/16}\right)^{4/9}}\Bigg) \end{aligned}`}
        reads="computed.plate"
        symbols={["h", "k", "H", "Ra", "Pr"]}
      />
      <p>{c("plate_numbers")}</p>
      <Formula
        tex={String.raw`\begin{gathered} T = T_R + (T_0 - T_R)\,e^{-t/\tau} \\ \tau = \frac{C}{h + h_s} \end{gathered}`}
        reads="computed.dry"
        symbols={["T", "TR", "T0", "t", "tau", "C", "h", "hs"]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function FogmirrorTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.fogmirror.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("turn")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LifeView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.fogmirror.life.caption")}
        </figcaption>
      </figure>
      <p>{s("mirror")}</p>
      <p>{s("airing")}</p>
      <p>
        {s("links")}{" "}
        <TextLink href={exhibitEntry("mountain").path}>{t("experiments.exhibits.mountain.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("wetbulb").path}>{t("experiments.exhibits.wetbulb.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("thermalbridge").path}>{t("experiments.exhibits.thermalbridge.title")}</TextLink>
      </p>
    </>
  );
}
