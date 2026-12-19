/**
 * The text below the rope round the bollard's play: `CapstanModel`, `CapstanComputed`, `CapstanTrick`.
 *
 * Apart from `capstan-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `capstan-views.tsx` the
 * drawings. Every figure in these words is asserted in
 * `backend/tests/unit/test_experiment_capstan.py`.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./capstan-views";
import type { Pair } from "./simulate/capstan";

/** The words of a model's part and of a symbol. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.capstan.model.${key}`),
    s: (key: string) => t(`experiments.capstan.symbols.${key}`),
  };
}

/** A piece of rope on the post, and the capstan equation it adds up to. */
function CapstanEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{d}N = T\,\mathrm{d}\theta, \qquad \mathrm{d}T = \mu\,\mathrm{d}N \quad\Rightarrow\quad \frac{\mathrm{d}T}{\mathrm{d}\theta} = \mu\,T`}
        reads={m("piece")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <Equation
        tex={String.raw`T_L = T_H\,e^{\mu\varphi}, \qquad \varphi = 2\pi n`}
        reads={m("capstan")}
        symbols={[
          { tex: "T_L", meaning: s("TL"), unit: "N" },
          { tex: "T_H", meaning: s("TH"), unit: "N" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("capstan_numbers")}</p>
    </>
  );
}

/** Holding against hauling, the turns it takes, and a running rope. */
function LimitEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("range_intro")}</p>
      <Equation
        tex={String.raw`T_L\,e^{-\mu\varphi} \le T_H \le T_L\,e^{\mu\varphi}`}
        reads={m("range")}
        symbols={[
          { tex: "T_L", meaning: s("TL"), unit: "N" },
          { tex: "T_H", meaning: s("TH"), unit: "N" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("range_numbers")}</p>
      <Equation
        tex={String.raw`n = \frac{\ln(T_L/T_H)}{2\pi\mu}`}
        reads={m("turns")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: String.raw`T_L, T_H`, meaning: s("TLH"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{m("turns_numbers")}</p>
      <p>{m("sliding_intro")}</p>
      <Equation
        tex={String.raw`T_S = T_L\,e^{-\mu_k\varphi} > T_L\,e^{-\mu_s\varphi}, \qquad \mu_k < \mu_s`}
        reads={m("sliding")}
        symbols={[
          { tex: "T_S", meaning: s("TS"), unit: "N" },
          { tex: String.raw`\mu_s`, meaning: s("mus") },
          { tex: String.raw`\mu_k`, meaning: s("muk") },
        ]}
      />
      <p>{m("sliding_numbers")}</p>
    </>
  );
}

/** The post's thickness, which drops out of the hold and not out of the press. */
function PressEquation() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`q = \frac{\mathrm{d}N}{r\,\mathrm{d}\theta} = \frac{T}{r}`}
        reads={m("press")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "N/m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("press_numbers")}</p>
    </>
  );
}

export function CapstanModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.capstan.model.intro")}</p>
      <CapstanEquations />
      <LimitEquations />
      <PressEquation />
    </>
  );
}

export function CapstanComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.capstan.computed.${key}`);
  const s = (key: string) => t(`experiments.capstan.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`T_{k+1} = T_k\,(1 - \mu\,\Delta\theta), \quad \Delta\theta = \frac{\varphi}{K} \quad\Rightarrow\quad T_K = T_L\left(1 - \frac{\mu\varphi}{K}\right)^{K} \;\xrightarrow{K \to \infty}\; T_L\,e^{-\mu\varphi}`}
        reads={c("steps")}
        symbols={[
          { tex: "T_k", meaning: s("Tk"), unit: "N" },
          { tex: String.raw`\Delta\theta`, meaning: s("dtheta"), unit: "rad" },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{c("steps_numbers")}</p>
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CapstanTrick({ pair }: { pair: Pair | "custom" | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.capstan.sweet.trick")}</p>
      <p>{t("experiments.capstan.sweet.numbers")}</p>
      {pair && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart pair={pair} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.capstan.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
