/**
 * The text below the ringing hall's play: `ReverbModel`, `ReverbComputed`, `ReverbTrick`.
 *
 * Apart from `reverb-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `reverb-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { FoggChart } from "./reverb-views";

/** The way between two hits and the open window a room is worth. */
function HitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.reverb.model.${key}`);
  const s = (key: string) => t(`experiments.reverb.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ell = \frac{4\,V}{S}`}
        reads={m("path")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "S", meaning: s("S"), unit: "m²" },
        ]}
      />
      <p>{m("path_numbers")}</p>
      <Equation
        tex={String.raw`A = \sum_i \alpha_i\,S_i + 0.44\,N + 0.80\,K`}
        reads={m("open")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: String.raw`\alpha_i`, meaning: s("alpha") },
          { tex: "S_i", meaning: s("Si"), unit: "m²" },
          { tex: "N", meaning: s("N") },
          { tex: "K", meaning: s("K"), unit: "m²" },
        ]}
      />
      <p>{m("open_numbers")}</p>
    </>
  );
}

/** Sabine's time, and Eyring's for rooms that swallow a lot. */
function TimeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.reverb.model.${key}`);
  const s = (key: string) => t(`experiments.reverb.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`T = \frac{24 \ln 10}{c}\,\frac{V}{A} = 0.161\ \frac{\text{s}}{\text{m}}\cdot\frac{V}{A}`}
        reads={m("sabine")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{m("sabine_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T_E = 0.161\ \frac{\text{s}}{\text{m}}\cdot\frac{V}{-S\,\ln(1 - \bar\alpha)} \\[4pt] \bar\alpha = \frac{A}{S} \end{gathered}`}
        reads={m("eyring")}
        symbols={[
          { tex: "T_E", meaning: s("TE"), unit: "s" },
          { tex: String.raw`\bar\alpha`, meaning: s("abar") },
          { tex: "S", meaning: s("S"), unit: "m²" },
        ]}
      />
      <p>{m("eyring_numbers")}</p>
    </>
  );
}

export function ReverbModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.reverb.model.intro")}</p>
      <HitEquations />
      <TimeEquations />
      <p>{t("experiments.reverb.model.real")}</p>
    </>
  );
}

export function ReverbComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.reverb.computed.${key}`);
  const s = (key: string) => t(`experiments.reverb.symbols.${key}`);
  return (
    <>
      <p>{c("why")}</p>
      <Equation
        tex={String.raw`n = \frac{c}{2}\left(\frac{1}{L} + \frac{1}{W} + \frac{1}{H}\right) = \frac{c\,S}{4\,V}`}
        reads={c("rate")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "L,\\ W,\\ H", meaning: s("LWH"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "S", meaning: s("S"), unit: "m²" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} E(t) = \frac{1}{M}\sum_{k=1}^{M}\ \prod_{j \le n_k(t)} (1 - \alpha_{kj}) \\[4pt] E(T) = 10^{-6} \end{gathered}`}
        reads={c("count")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: "M", meaning: s("M") },
          { tex: "n_k(t)", meaning: s("nk") },
          { tex: String.raw`\alpha_{kj}`, meaning: s("akj") },
        ]}
      />
      <p>{c("dots")}</p>
      <p>{c("mixed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ReverbTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.reverb.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <p>{w("sabine")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FoggChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.reverb.fogg.caption")}</figcaption>
      </figure>
    </>
  );
}
