/**
 * The text below the cooling tower's play: `CoolingtowerModel`, `CoolingtowerComputed`, `CoolingtowerTrick`.
 *
 * Apart from `coolingtower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `coolingtower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { LimitChart } from "./coolingtower-views";
import { exhibitEntry } from "./exhibits";
import { SUPPLY_C, figures, heatPrice, type Setup } from "./simulate/coolingtower";

const T_COLD = String.raw`T_\text{c}`;
const T_HOT = String.raw`T_\text{h}`;
const MOST = String.raw`\eta_\text{max}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.coolingtower.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.coolingtower.${key}`, values),
    symbol,
  };
}

export function CoolingtowerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\eta_\text{max} = 1 - \frac{T_\text{c}}{T_\text{h}}`}
        reads={p("model.limit")}
        symbols={[symbol(MOST, "limit"), symbol(T_COLD, "Tc", "K"), symbol(T_HOT, "Th", "K")]}
      />
      <p>{p("model.why")}</p>
      <Equation
        tex={String.raw`P = g\,\eta_\text{max}\,Q`}
        reads={p("model.power")}
        symbols={[symbol("P", "P", "W"), symbol("g", "g"), symbol(MOST, "limit"), symbol("Q", "Q", "W")]}
      />
      <Equation
        tex={String.raw`Q_\text{c} = Q - P`}
        reads={p("model.waste")}
        symbols={[symbol(String.raw`Q_\text{c}`, "Qc", "W"), symbol("Q", "Q", "W"), symbol("P", "P", "W")]}
      />
      <p>{p("model.combined")}</p>
    </>
  );
}

export function CoolingtowerComputed() {
  const { p, symbol } = useWords();
  const waste = symbol(String.raw`Q_\text{c}`, "Qc", "W");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`m = \frac{x\,Q_\text{c}}{L}`}
        reads={p("computed.tower")}
        symbols={[symbol("m", "m", "kg/s"), symbol("x", "x"), waste, symbol("L", "L", "J/kg")]}
      />
      <Equation
        tex={String.raw`\Delta T = \frac{Q_\text{c}}{\varrho\,c\,\dot V}`}
        reads={p("computed.river")}
        symbols={[
          symbol(String.raw`\Delta T`, "dT", "K"),
          waste,
          symbol(String.raw`\varrho\,c`, "rhoc", "J/(m³·K)"),
          symbol(String.raw`\dot V`, "V", "m³/s"),
        ]}
      />
      <p>{p("computed.plants")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The limit over the steam's temperature, why the cooling is needed at all, and what heat for houses costs. */
export function CoolingtowerTrick({ setup, start }: { setup: Setup | null; start: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const locale = useLocale();
  const units = (supply: number) => formatNumber(start ? 100 * heatPrice(start, supply) : 0, 0, locale);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LimitChart setup={setup} shown={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.tower")}</p>
      {start && (
        <>
          <p>{p("sweet.houses", { summer: units(SUPPLY_C[0]), winter: units(SUPPLY_C[1]) })}</p>
          <Equation
            tex={String.raw`v = g\,\left(1 - \frac{T_\text{c}}{T_\text{s}}\right)`}
            reads={p("sweet.price")}
            symbols={[
              symbol("v", "v"),
              symbol("g", "g"),
              symbol(T_COLD, "Tc", "K"),
              symbol(String.raw`T_\text{s}`, "Ts", "K"),
            ]}
          />
        </>
      )}
      <p>
        {p("sweet.links")}{" "}
        <TextLink href={exhibitEntry("stirling").path}>{t("experiments.exhibits.stirling.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("heatpump").path}>{t("experiments.exhibits.heatpump.title")}</TextLink>
      </p>
    </>
  );
}
