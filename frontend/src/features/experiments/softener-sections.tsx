/**
 * The text below the play of lime swapped for salt: `SoftenerModel`, `SoftenerComputed`, `SoftenerTrick`.
 *
 * Apart from `softener-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `softener-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Softener } from "./simulate/softener";
import { TrickView } from "./softener-views";

/** The symbols more than one formula uses. */
function useSymbols() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.softener.symbols.${key}`);
  return {
    s,
    x: { tex: "x", meaning: s("x") },
    y: { tex: "y", meaning: s("y") },
    Q: { tex: "Q", meaning: s("Q"), unit: "eq/L" },
    C: { tex: "C", meaning: s("C"), unit: "eq/L" },
    V: { tex: "V", meaning: s("V"), unit: "L" },
    L: { tex: "L", meaning: s("L"), unit: "L" },
    h: { tex: "h", meaning: s("h"), unit: "°fH" },
  };
}

export function SoftenerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.softener.model.${key}`);
  const { s, x, y, Q, C, V, L, h } = useSymbols();
  return (
    <>
      <p>{m("swap_intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Ca^{2+} + 2\,NaR \;\rightleftharpoons\; CaR_2 + 2\,Na^+}`}
        reads={m("swap")}
        symbols={[
          { tex: String.raw`\mathrm{Ca^{2+}}`, meaning: s("Ca") },
          { tex: String.raw`\mathrm{Na^+}`, meaning: s("Na") },
          { tex: String.raw`\mathrm{R}`, meaning: s("R") },
        ]}
      />
      <p>{m("balance_intro")}</p>
      <Equation
        tex={String.raw`\frac{y}{(1-y)^2} = K\,\frac{Q}{C}\,\frac{x}{(1-x)^2}`}
        reads={m("balance")}
        symbols={[y, x, { tex: "K", meaning: s("K") }, Q, C]}
      />
      <p>{m("balance_numbers")}</p>
      <p>{m("lasts_intro")}</p>
      <Equation
        tex={String.raw`L = \frac{Q\,V}{C}, \qquad C = 0.0002\,h`}
        reads={m("lasts")}
        symbols={[L, Q, V, C, h]}
      />
      <p>{m("lasts_numbers")}</p>
      <Equation
        tex={String.raw`m = M\,C`}
        reads={m("sodium")}
        symbols={[{ tex: "m", meaning: s("m"), unit: "g/L" }, { tex: "M", meaning: s("M"), unit: "g/mol" }, C]}
      />
    </>
  );
}

export function SoftenerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.softener.computed.${key}`);
  const { s, Q, C, V, L } = useSymbols();
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`\frac{Q\,V}{N}\,\frac{\mathrm{d}y_i}{\mathrm{d}L} = C\,(x_{i-1} - x_i)`}
        reads={c("slice")}
        symbols={[
          { tex: "y_i", meaning: s("yi") },
          { tex: "x_i", meaning: s("xi") },
          { tex: "N", meaning: s("N") },
          Q,
          V,
          C,
          L,
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("real")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SoftenerTrick({ softener }: { softener: Softener | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.softener.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("trick")}</p>
      {softener && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView softener={softener} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.softener.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("soil")}</p>
      <p>
        {w("limescale")}{" "}
        <TextLink href={exhibitEntry("limescale").path}>{t("experiments.exhibits.limescale.title")}</TextLink>
      </p>
      <p>
        {w("soap")} <TextLink href={exhibitEntry("soap").path}>{t("experiments.exhibits.soap.title")}</TextLink>
      </p>
    </>
  );
}
