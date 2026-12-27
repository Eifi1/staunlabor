/**
 * The text below the gamma spectrum's play: `GammaspecModel`, `GammaspecComputed`, `GammaspecTrick`.
 *
 * The page holds the state and the play, `gammaspec-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TwinChart } from "./gammaspec-views";

/** The words of the model and its symbols. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.gammaspec.model.${key}`),
    s: (key: string) => t(`experiments.gammaspec.symbols.${key}`),
  };
}

/** Where a line, the edge below it and its width come from. */
function SpectrumEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`E = E_{\mathrm{a}} - E_{\mathrm{b}}`}
        reads={m("line")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "keV" },
          { tex: String.raw`E_{\mathrm{a}}`, meaning: s("Ea"), unit: "keV" },
          { tex: String.raw`E_{\mathrm{b}}`, meaning: s("Eb"), unit: "keV" },
        ]}
      />
      <p>{m("line_numbers")}</p>
      <Equation
        tex={String.raw`E_{\mathrm{K}} = E - \frac{E}{1 + 2E/(m_{\mathrm{e}}c^2)}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`E_{\mathrm{K}}`, meaning: s("EK"), unit: "keV" },
          { tex: "E", meaning: s("E"), unit: "keV" },
          { tex: String.raw`m_{\mathrm{e}}c^2`, meaning: s("mc2"), unit: "keV" },
        ]}
      />
      <p>{m("edge_numbers")}</p>
      <Equation
        tex={String.raw`B = b\,\sqrt{E\,E_0}`}
        reads={m("blur")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "keV" },
          { tex: "b", meaning: s("b") },
          { tex: "E", meaning: s("E"), unit: "keV" },
          { tex: "E_0", meaning: s("E0"), unit: "keV" },
        ]}
      />
      <p>{m("blur_numbers")}</p>
    </>
  );
}

export function GammaspecModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <SpectrumEquations />
      <p>{m("samples")}</p>
      <p>{m("real")}</p>
      {(["compton", "banana", "starspectrum"] as const).map((id) => (
        <p key={id}>
          {m(`to_${id}`)} <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function GammaspecComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.gammaspec.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x = -\frac{\ln u}{\varrho\,\mu}`}
        reads={c("way")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "g/cm³" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "cm²/g" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned}w &\propto k^2\Bigl(k + \frac{1}{k} - \sin^2\theta\Bigr)\\ k &= \frac{1}{1 + \dfrac{E}{m_{\mathrm{e}}c^2}\,(1-\cos\theta)}\end{aligned}`}
        reads={c("bounce")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "k", meaning: s("k") },
          { tex: "E", meaning: s("E"), unit: "keV" },
          { tex: String.raw`m_{\mathrm{e}}c^2`, meaning: s("mc2"), unit: "keV" },
        ]}
      />
      <p>{c("source")}</p>
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GammaspecTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.gammaspec.sweet.trick")}</p>
      <p>{t("experiments.gammaspec.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TwinChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.gammaspec.sweet.caption")}
        </figcaption>
      </figure>
    </>
  );
}
