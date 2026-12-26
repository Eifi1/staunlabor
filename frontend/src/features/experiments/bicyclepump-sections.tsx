/**
 * The text below the bicycle pump's play: `BicyclepumpModel`, `BicyclepumpComputed`, `BicyclepumpTrick`.
 *
 * Apart from `bicyclepump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bicyclepump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { HeatChart } from "./bicyclepump-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Rig } from "./simulate/bicyclepump";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bicyclepump.symbols.${key}`),
    unit,
  });
  return { p: (key: string, o?: Record<string, string>) => t(`experiments.bicyclepump.${key}`, o), symbol };
}

export function BicyclepumpModel() {
  const { p, symbol } = useWords();
  const pressures = [symbol("p", "p", "Pa"), symbol("p_0", "p0", "Pa")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = T_0 \left(\frac{p}{p_0}\right)^{2/7}`}
        reads={p("model.heat")}
        symbols={[symbol("T", "T", "K"), symbol("T_0", "T0", "K"), ...pressures]}
      />
      <p>{p("model.valve")}</p>
      <Equation
        tex={String.raw`W_1 = \frac{7}{2}\, p_0 V_0 \left[\left(\frac{p}{p_0}\right)^{2/7} - 1\right]`}
        reads={p("model.quick")}
        symbols={[symbol("W_1", "W1", "J"), symbol("V_0", "V0", "m³"), ...pressures]}
      />
      <Equation
        tex={String.raw`W_2 = p_0 V_0 \ln \frac{p}{p_0}`}
        reads={p("model.slow")}
        symbols={[symbol("W_2", "W2", "J"), symbol("V_0", "V0", "m³"), ...pressures]}
      />
      <p>{p("model.between")}</p>
    </>
  );
}

export function BicyclepumpComputed() {
  const { p, symbol } = useWords();
  const pressures = [symbol("p", "p", "Pa"), symbol("p_0", "p0", "Pa")];
  const volumes = [symbol("V", "V", "m³"), symbol("V_0", "V0", "m³")];
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`N = \frac{(p - p_0)\, V}{p_0 V_0}`}
        reads={p("computed.strokes")}
        symbols={[symbol("N", "N"), ...pressures, ...volumes]}
      />
      <Equation
        tex={String.raw`W_N = \frac{V}{p_0 V_0} \int_{p_0}^{p} W(p')\, \mathrm{d}p'`}
        reads={p("computed.total")}
        symbols={[
          symbol("W_N", "WN", "J"),
          symbol("W(p')", "Wp", "J"),
          symbol("p'", "pp", "Pa"),
          ...pressures,
          ...volumes,
        ]}
      />
      <Equation
        tex={String.raw`\Delta T = \frac{W_N}{m\,c}`}
        reads={p("computed.metal")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("W_N", "WN", "J"),
          symbol("m", "m", "kg"),
          symbol("c", "c", "J/(kg·K)"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BicyclepumpTrick({ rig }: { rig: Rig | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.metal")}</p>
      <p>{p("sweet.alone")}</p>
      {rig && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeatChart rig={rig} />
          <figcaption className="text-center text-caption text-muted">{p("chart.heat_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.later")}</p>
      <Equation
        tex={String.raw`p_\text{max} = p_0 \left(\frac{p}{p_0}\right)^{7/5}`}
        reads={p("sweet.kept")}
        symbols={[symbol(String.raw`p_\text{max}`, "pmax", "Pa"), symbol("p", "p", "Pa"), symbol("p_0", "p0", "Pa")]}
      />
      {rig && (
        <p>
          {p("sweet.limit", {
            bar: formatNumber(rig.bar, 1, locale),
            kept: formatNumber(figures(rig).kept_bar, 1, locale),
          })}
        </p>
      )}
      <p>
        {p("sweet.piston")}{" "}
        <TextLink href={exhibitEntry("piston").path}>{t("experiments.exhibits.piston.title")}</TextLink>
      </p>
      <p>
        {p("sweet.tyre")}{" "}
        <TextLink href={exhibitEntry("tyrepressure").path}>{t("experiments.exhibits.tyrepressure.title")}</TextLink>
      </p>
    </>
  );
}
