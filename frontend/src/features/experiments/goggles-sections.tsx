/**
 * The text below the prism goggles' play: `GogglesModel`, `GogglesComputed`, `GogglesTrick`.
 *
 * Apart from `goggles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `goggles-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TRICK_THROWS, TrickChart } from "./goggles-views";
import { deviationDeg, throws, type Goggles } from "./simulate/goggles";

/** The goggles: the prism dioptre, and a thin prism's turn. */
function PrismEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.goggles.model.${key}`);
  const s = (key: string) => t(`experiments.goggles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P = 100\,\tan d, \qquad x_s = L\,\tan d = L\,\frac{P}{100}`}
        reads={m("prism")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "Δ" },
          { tex: "d", meaning: s("d"), unit: "°" },
          { tex: "x_s", meaning: s("xs"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("prism_numbers")}</p>
      <Equation
        tex={String.raw`d = (n - 1)\,a`}
        reads={m("thin")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "a", meaning: s("a"), unit: "°" },
        ]}
      />
      <p>{m("thin_numbers")}</p>
    </>
  );
}

/** A throw, and what the hand learns from it. */
function ThrowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.goggles.model.${key}`);
  const s = (key: string) => t(`experiments.goggles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m_n = s_n - c_n + \sigma\,z_n, \qquad x_n = L\,\tan m_n`}
        reads={m("throw")}
        symbols={[
          { tex: "m_n", meaning: s("mn"), unit: "°" },
          { tex: "s_n", meaning: s("sn"), unit: "°" },
          { tex: "c_n", meaning: s("cn"), unit: "°" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "°" },
          { tex: "z_n", meaning: s("zn") },
          { tex: "x_n", meaning: s("xn"), unit: "m" },
        ]}
      />
      <p>{m("throw_numbers")}</p>
      <Equation
        tex={String.raw`c_{n+1} = A\,c_n + B\,m_n, \qquad A = 0.99, \quad B = 0.11`}
        reads={m("learn")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "B", meaning: s("B") },
        ]}
      />
      <p>{m("learn_numbers")}</p>
    </>
  );
}

/** Through the goggles to where the miss settles, and without them back. */
function CourseEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.goggles.model.${key}`);
  const s = (key: string) => t(`experiments.goggles.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m_n = m^* + (d - m^*)\,(A - B)^n, \qquad m^* = d\,\frac{1 - A}{1 - A + B} = \frac{d}{12}`}
        reads={m("closed")}
        symbols={[
          { tex: "m^*", meaning: s("mstar"), unit: "°" },
          { tex: "n", meaning: s("n_throws") },
        ]}
      />
      <p>{m("closed_numbers")}</p>
      <Equation
        tex={String.raw`m_{N+k} = -c_N\,(A - B)^k`}
        reads={m("after")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "k", meaning: s("k") },
          { tex: "c_N", meaning: s("cN"), unit: "°" },
        ]}
      />
      <p>{m("after_numbers")}</p>
    </>
  );
}

export function GogglesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.goggles.model.intro")}</p>
      <PrismEquations />
      <ThrowEquations />
      <CourseEquations />
    </>
  );
}

export function GogglesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.goggles.computed.${key}`);
  const s = (key: string) => t(`experiments.goggles.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`c_{n+1} - c^* = (A - B)\,(c_n - c^*) + B\,\sigma\,z_n, \qquad c^* = \frac{B\,s}{1 - A + B}`}
        reads={c("recursion")}
        symbols={[
          { tex: "c^*", meaning: s("cstar"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "°" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GogglesTrick({ goggles }: { goggles: Goggles | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.goggles.sweet.trick")}</p>
      <p>{t("experiments.goggles.sweet.numbers")}</p>
      {goggles && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart run={throws(goggles, TRICK_THROWS, null)} shift={deviationDeg(goggles.dioptres)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.goggles.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
