/**
 * The text below the gel's play: `DiaperModel`, `DiaperComputed`, `DiaperTrick`.
 *
 * Apart from `diaper-page.tsx` from the first line (the size limits); the drawings are in `diaper-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./diaper-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Glass } from "./simulate/diaper";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.diaper.model.${key}`),
    s: (key: string) => t(`experiments.diaper.symbols.${key}`),
  };
}

/** The charges in the gel's water, the salt they keep out, and the push that comes of both. */
function PushEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`c = \frac{f}{M\,Q}`}
        reads={m("charge")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "mol/L" },
          { tex: "f", meaning: s("f") },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: "Q", meaning: s("Q"), unit: "g/g" },
        ]}
      />
      <Equation
        tex={String.raw`c_i\,(c_i + c) = c_a^2`}
        reads={m("donnan")}
        symbols={[
          { tex: "c_i", meaning: s("ci"), unit: "mol/L" },
          { tex: "c_a", meaning: s("ca"), unit: "mol/L" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Pi_I &= R\,T\,(2c_i + c - 2c_a) \\ &= R\,T\left(\sqrt{c^2 + 4c_a^2} - 2c_a\right) \end{aligned}`}
        reads={m("push")}
        symbols={[
          { tex: String.raw`\Pi_I`, meaning: s("PiI"), unit: "kPa" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>{m("push_numbers")}</p>
    </>
  );
}

/** The net's pull, and where the two are even. */
function PullEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("pull_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Pi_N &= \frac{G}{J^{1/3}}\cdot\frac{1 - x^2/3}{1 - x^2} \\ x &= \left(\frac{J}{J_m}\right)^{1/3} \end{aligned}`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`\Pi_N`, meaning: s("PiN"), unit: "kPa" },
          { tex: "G", meaning: s("G"), unit: "kPa" },
          { tex: "J", meaning: s("J") },
          { tex: "J_m", meaning: s("Jm") },
          { tex: "x", meaning: s("x") },
        ]}
      />
      <Equation
        tex={String.raw`\Pi_I + \Pi_M = \Pi_N`}
        reads={m("rest")}
        symbols={[{ tex: String.raw`\Pi_M`, meaning: s("PiM"), unit: "kPa" }]}
      />
      <p>{m("fitted")}</p>
    </>
  );
}

export function DiaperModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <PullEquations />
      <p>
        {m("to_osmosis")}{" "}
        <TextLink href={exhibitEntry("osmosis").path}>{t("experiments.exhibits.osmosis.title")}</TextLink>
      </p>
    </>
  );
}

export function DiaperComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.diaper.computed.${key}`);
  return (
    <>
      <p>{c("rest")}</p>
      <Equation
        tex={String.raw`c_i\,w + c_a\,(W - w) = c_0\,W`}
        reads={c("balance")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "L" },
          { tex: "W", meaning: s("W"), unit: "L" },
          { tex: "c_0", meaning: s("c0"), unit: "mol/L" },
          { tex: "c_i", meaning: s("ci"), unit: "mol/L" },
          { tex: "c_a", meaning: s("ca"), unit: "mol/L" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \Pi_M = -\frac{R\,T}{V_W}\big(&\ln(1 - \varphi) + \varphi \\ &+ (\chi_0 + \chi_1\varphi)\,\varphi^2\big) \end{aligned}`}
        reads={c("mixing")}
        symbols={[
          { tex: String.raw`\Pi_M`, meaning: s("PiM"), unit: "kPa" },
          { tex: "V_W", meaning: s("VW"), unit: "L/mol" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\chi_0,\ \chi_1`, meaning: s("chi") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function DiaperTrick({ glass }: { glass: Glass | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.diaper.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("salt")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView glass={glass} now={glass && figures(glass)} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.diaper.trick.caption")}</figcaption>
      </figure>
      <p>{w("nappy")}</p>
      <p>{w("limits")}</p>
    </>
  );
}
