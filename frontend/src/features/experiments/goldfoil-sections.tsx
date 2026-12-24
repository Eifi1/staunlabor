/**
 * The text below the play of the shot that came back: `GoldfoilModel`, `GoldfoilComputed`,
 * `GoldfoilTrick`.
 *
 * Apart from `goldfoil-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `goldfoil-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CountsChart, HillView } from "./goldfoil-views";
import { figures, type Shot } from "./simulate/goldfoil";

/** The model's and the symbols' words. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.goldfoil.model.${key}`),
    s: (key: string) => t(`experiments.goldfoil.symbols.${key}`),
  };
}

/** How near an alpha gets, and by how much one is turned that passes beside the middle. */
function ShotEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`d = \frac{2 Z e^2}{4\pi\varepsilon_0\,E}`}
        reads={m("head_on")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "Z", meaning: s("Z") },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: "E", meaning: s("E"), unit: "J" },
        ]}
      />
      <p>{m("head_on_numbers")}</p>
      <Equation
        tex={String.raw`\tan\frac{\varphi}{2} = \frac{d}{2p}`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
        ]}
      />
      <p>{m("angle_numbers")}</p>
    </>
  );
}

/** The hill of a ball of charge, and the largest ball that turns an alpha back. */
function HillEquation() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("hill_intro")}</p>
      <Equation
        tex={String.raw`V(0) = \frac{3}{2}\cdot\frac{2 Z e^2}{4\pi\varepsilon_0\,S} > E \quad\Longleftrightarrow\quad S < \frac{3}{2}\,d`}
        reads={m("hill")}
        symbols={[
          { tex: "V(0)", meaning: s("V0"), unit: "J" },
          { tex: "S", meaning: s("S"), unit: "m" },
          { tex: "Z", meaning: s("Z") },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("hill_numbers")}</p>
    </>
  );
}

/** The leaf: the share turned by an angle and more, and the count on a small screen. */
function LeafEquations() {
  const { t } = useTranslation();
  const { m, s } = useWords();
  return (
    <>
      <p>{m("leaf_intro")}</p>
      <Equation
        tex={String.raw`P(\ge\varphi) = \pi\,n\,t\,p^2 = \frac{\pi}{4}\,n\,t\,d^2\cot^2\frac{\varphi}{2}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`P(\ge\varphi)`, meaning: s("P") },
          { tex: "n", meaning: s("n"), unit: "1/m³" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`N(\varphi) \propto \frac{1}{\sin^4(\varphi/2)}`}
        reads={m("counts")}
        symbols={[
          { tex: String.raw`N(\varphi)`, meaning: s("N") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("counts_numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CountsChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.goldfoil.counts.caption")}
        </figcaption>
      </figure>
      <p>{m("size")}</p>
    </>
  );
}

export function GoldfoilModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <ShotEquations />
      <HillEquation />
      <LeafEquations />
    </>
  );
}

export function GoldfoilComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.goldfoil.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`m\,\ddot{\vec r} = \frac{2 Z e^2}{4\pi\varepsilon_0}\,\frac{\vec r}{\max(r, S)^3}`}
        reads={c("newton")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: "r", meaning: s("rlen"), unit: "m" },
          { tex: "S", meaning: s("S"), unit: "m" },
          { tex: "Z", meaning: s("Z") },
          { tex: "e", meaning: s("e"), unit: "C" },
          { tex: String.raw`\varepsilon_0`, meaning: s("eps0"), unit: "F/m" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`p = \sqrt{\frac{-\ln(1-u)}{\pi\,n\,t}}`}
        reads={c("random")}
        symbols={[
          { tex: "p", meaning: s("pnear"), unit: "m" },
          { tex: "u", meaning: s("u") },
          { tex: "n", meaning: s("n"), unit: "1/m³" },
          { tex: "t", meaning: s("t"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function GoldfoilTrick({ start }: { start: Shot | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.goldfoil.sweet.trick")}</p>
      <p>{t("experiments.goldfoil.sweet.numbers")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HillView shot={start} shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.goldfoil.hill.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.goldfoil.sweet.empty")}</p>
    </>
  );
}
