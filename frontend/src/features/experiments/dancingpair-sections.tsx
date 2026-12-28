/**
 * The text below the play of two bodies about their common point: `DancingpairModel`, `DancingpairComputed`, `DancingpairTrick`.
 *
 * Apart from `dancingpair-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dancingpair-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { BalanceView } from "./dancingpair-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The symbols several of the page's formulas share, with their units. */
function useSymbols() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.dancingpair.symbols.${key}`);
  return {
    s,
    a: { tex: "a", meaning: s("a"), unit: "m" },
    r1: { tex: "r_1", meaning: s("r1"), unit: "m" },
    r2: { tex: "r_2", meaning: s("r2"), unit: "m" },
    m1: { tex: "m_1", meaning: s("m1"), unit: "kg" },
    m2: { tex: "m_2", meaning: s("m2"), unit: "kg" },
  };
}

export function DancingpairModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dancingpair.model.${key}`);
  const { s, a, r1, r2, m1, m2 } = useSymbols();
  return (
    <>
      <p>{m("pull")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r_1 &= a\,\frac{m_2}{m_1 + m_2} \\ r_2 &= a - r_1 \end{aligned}`}
        reads={m("point")}
        symbols={[r1, r2, a, m1, m2]}
      />
      <p>{m("pluto")}</p>
      <Equation
        tex={String.raw`r_1 > R_1 \iff a > R_1\left(1 + \frac{m_1}{m_2}\right)`}
        reads={m("outside")}
        symbols={[r1, { tex: "R_1", meaning: s("R1"), unit: "m" }, a, m1, m2]}
      />
      <p>{m("moon")}</p>
      <p>{m("sun")}</p>
      <p>{m("planet")}</p>
      <Leads says={m("to_wobble")} to="wobble" />
      <Leads says={m("to_moonface")} to="moonface" />
      <Leads says={m("to_baton")} to="baton" />
    </>
  );
}

export function DancingpairComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dancingpair.computed.${key}`);
  const { s, a, r1, r2, m1, m2 } = useSymbols();
  const v1 = { tex: "v_1", meaning: s("v1"), unit: "m/s" };
  const v2 = { tex: "v_2", meaning: s("v2"), unit: "m/s" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{a^3}{G\,(m_1 + m_2)}}`}
        reads={c("round")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          a,
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          m1,
          m2,
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m_1 v_1 = m_2 v_2 \\ \frac{L_1}{L_2} = \frac{m_1 v_1 r_1}{m_2 v_2 r_2} = \frac{m_2}{m_1} \end{gathered}`}
        reads={c("momentum")}
        symbols={[
          m1,
          m2,
          v1,
          v2,
          { tex: "L_1", meaning: s("L1"), unit: "kg·m²/s" },
          { tex: "L_2", meaning: s("L2"), unit: "kg·m²/s" },
          r1,
          r2,
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DancingpairTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dancingpair.sweet.balance")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <BalanceView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.dancingpair.balance.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.dancingpair.sweet.both")}</p>
      <p>{t("experiments.dancingpair.sweet.try")}</p>
    </>
  );
}
