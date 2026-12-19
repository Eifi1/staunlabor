/**
 * The text below the prisoner's dilemma's play: `DilemmaModel`, `DilemmaComputed`, `DilemmaTrick`.
 *
 * Apart from `dilemma-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dilemma-views.tsx` the
 * drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { GameStrip, WinsView } from "./dilemma-views";
import { AXELROD_W, DUEL_ROUNDS, DUEL_SLIP, STRATEGIES, duel, tournament, type Payoffs } from "./simulate/dilemma";

/** Axelrod's payoffs, which the trick's drawings keep. */
export const AXELROD: Payoffs = { temptation: 5, reward: 3, punishment: 1, sucker: 0 };

/** The game's rules and the strategies' rules. */
function GameEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dilemma.model.${key}`);
  const s = (key: string) => t(`experiments.dilemma.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T > R > P > S \ge 0, \qquad 2R > T + S, \qquad T = 5,\ R = 3,\ P = 1,\ S = 0`}
        reads={m("rules")}
        symbols={[
          { tex: "T", meaning: s("T") },
          { tex: "R", meaning: s("R") },
          { tex: "P", meaning: s("P") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("strategies")}</p>
      <Equation
        tex={String.raw`g = \min\left\{1 - \frac{T - R}{R - S},\ \frac{R - P}{T - P}\right\} = \frac{1}{3}`}
        reads={m("generous")}
        symbols={[{ tex: "g", meaning: s("g") }]}
      />
      <Equation
        tex={String.raw`x' = \varepsilon + (1 - 2\varepsilon)\,x`}
        reads={m("trembling")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "x'", meaning: s("xp") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
        ]}
      />
    </>
  );
}

/** The long game, tit for tat's stability, and the population. */
function LongEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dilemma.model.${key}`);
  const s = (key: string) => t(`experiments.dilemma.symbols.${key}`);
  return (
    <>
      <p>{m("long_intro")}</p>
      <Equation
        tex={String.raw`R + wR + w^2R + \dots = \frac{R}{1 - w}, \qquad T + wP + w^2P + \dots = T + \frac{wP}{1 - w}`}
        reads={m("long")}
        symbols={[{ tex: "w", meaning: s("w") }]}
      />
      <Equation
        tex={String.raw`w \ge \max\left\{\frac{T - R}{T - P},\ \frac{T - R}{R - S}\right\} = \frac{2}{3}`}
        reads={m("stable")}
        symbols={[{ tex: "w", meaning: s("w") }]}
      />
      <p>{m("stable_numbers")}</p>
      <p>{m("ecology_intro")}</p>
      <Equation
        tex={String.raw`p_i^* = p_i\,\frac{V_i}{\bar V}, \qquad V_i = \sum_j a_{ij}\,p_j, \qquad \bar V = \sum_i p_i\,V_i`}
        reads={m("ecology")}
        symbols={[
          { tex: "p_i", meaning: s("p") },
          { tex: "p_i^*", meaning: s("pstar") },
          { tex: "V_i", meaning: s("V") },
          { tex: String.raw`\bar V`, meaning: s("Vbar") },
          { tex: "a_{ij}", meaning: s("a") },
        ]}
      />
      <p>{m("mistakes_numbers")}</p>
    </>
  );
}

export function DilemmaModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dilemma.model.intro")}</p>
      <GameEquations />
      <LongEquations />
    </>
  );
}

export function DilemmaComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dilemma.computed.${key}`);
  const s = (key: string) => t(`experiments.dilemma.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\bar u = (1 - w)\,\pi_0\,(I - wM)^{-1}\,u`}
        reads={c("chain")}
        symbols={[
          { tex: String.raw`\bar u`, meaning: s("ubar") },
          { tex: String.raw`\pi_0`, meaning: s("pi0") },
          { tex: "M", meaning: s("M") },
          { tex: "I", meaning: s("I") },
          { tex: "u", meaning: s("u") },
          { tex: "w", meaning: s("w") },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\dot x_i = x_i\,(f_i - \varphi) \ \Rightarrow\ x_i + \frac{1}{\varphi}\,x_i\,(f_i - \varphi) = x_i\,\frac{f_i}{\varphi}`}
        reads={c("euler")}
        symbols={[
          { tex: "x_i", meaning: s("xi") },
          { tex: "f_i", meaning: s("fi") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{c("seeded")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: winning matches is not scoring, and one slip between two of a kind. */
export function DilemmaTrick() {
  const { t } = useTranslation();
  const codes = STRATEGIES.map((s) => t(`experiments.dilemma.code.${s}`));
  const round = useMemo(() => tournament(STRATEGIES, AXELROD, 0, AXELROD_W), []);
  const duels = useMemo(
    () =>
      (["tft", "wsls"] as const).map((s) => ({
        s,
        rounds: duel(s, s, DUEL_ROUNDS, AXELROD, 0, 0, [DUEL_SLIP]),
      })),
    [],
  );
  return (
    <>
      <p>{t("experiments.dilemma.trick.never_behind")}</p>
      <p>{t("experiments.dilemma.trick.why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WinsView tournament={round} codes={codes} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.dilemma.trick.wins_caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.dilemma.trick.mistakes")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        {duels.map(({ s, rounds }) => (
          <GameStrip
            key={s}
            rounds={rounds}
            names={[t(`experiments.dilemma.code.${s}`), t(`experiments.dilemma.code.${s}`)]}
            label={t("experiments.dilemma.view_duel", { name: t(`experiments.dilemma.strategy.${s}`) })}
          />
        ))}
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.dilemma.trick.duels_caption")}
        </figcaption>
      </figure>
    </>
  );
}
