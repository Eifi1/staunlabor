/**
 * The text below the play of the magnet on the sun: `ZeemanModel`, `ZeemanComputed`, `ZeemanTrick`.
 *
 * Apart from `zeeman-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `zeeman-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LevelsView } from "./zeeman-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.zeeman.${part}.${key}`);
}

/** How far the field moves the parts, and the field read back. */
function SplitEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\Delta\lambda = \frac{e}{4\pi\,m_e\,c}\;g\,\lambda^2 B`}
        reads={m("shift")}
        symbols={[
          { tex: String.raw`\Delta\lambda`, meaning: s("shift"), unit: "m" },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: "m_e", meaning: s("me"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "g", meaning: s("g") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "B", meaning: s("B"), unit: "T" },
        ]}
      />
      <p>{m("shift_numbers")}</p>
      <Equation
        tex={String.raw`B = \frac{4\pi\,m_e\,c}{e}\,\frac{D}{2\,g\,\lambda^2}`}
        reads={m("back")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "B", meaning: s("B"), unit: "T" },
        ]}
      />
      <p>{m("hale")}</p>
    </>
  );
}

export function ZeemanModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <SplitEquations />
      <p>{m("sides_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a_0 = \tfrac{1}{2}\sin^2\gamma \\ a_\pm = \tfrac{1}{4}\,(1 + \cos^2\gamma) \end{gathered}`}
        reads={m("shares")}
        symbols={[
          { tex: "a_0", meaning: s("a0") },
          { tex: String.raw`a_\pm`, meaning: s("apm") },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "°" },
        ]}
      />
      <p>{m("filter")}</p>
      <Equation
        tex={String.raw`w = \frac{\lambda}{c}\,\sqrt{\frac{2\,k\,T}{m} + \xi^2}`}
        reads={m("blur")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m/s" },
        ]}
      />
      <p>{m("blur_numbers")}</p>
      <p>{m("infrared")}</p>
    </>
  );
}

export function ZeemanComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`B(\rho) = \frac{B_0}{1 + \rho^2}`}
        reads={c("spot")}
        symbols={[
          { tex: "B_0", meaning: s("B0"), unit: "T" },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <p>{c("sum_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I(x) = 1 &- d\,a_0\,e^{-x^2/w^2} \\ &- d\,a_+\,e^{-(x-\Delta\lambda)^2/w^2} \\ &- d\,a_-\,e^{-(x+\Delta\lambda)^2/w^2} \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "d", meaning: s("d") },
          { tex: String.raw`a_0, a_\pm`, meaning: s("a") },
          { tex: String.raw`\Delta\lambda`, meaning: s("shift"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
        ]}
      />
      <p>{c("seen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ZeemanTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const links = [
    { key: "spin_link", exhibit: "spin" },
    { key: "sunspots_link", exhibit: "sunspots" },
  ] as const;
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.zeeman.levels.caption")}
        </figcaption>
      </figure>
      <p>{w("far")}</p>
      {links.map(({ key, exhibit }) => (
        <p key={key}>
          {w(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
