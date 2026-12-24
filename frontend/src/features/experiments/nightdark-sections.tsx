/**
 * The text below the play on why the night is black: `NightdarkModel`, `NightdarkComputed`, `NightdarkTrick`.
 *
 * Apart from `nightdark-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `nightdark-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShellChart } from "./nightdark-views";

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How far a line of sight goes, among trunks and among stars. */
function FreeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nightdark.model.${key}`);
  const s = (key: string) => t(`experiments.nightdark.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ell = \frac{1}{n\,d}`}
        reads={m("wood")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "n", meaning: s("trees"), unit: "1/m²" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("wood_numbers")}</p>
      <Equation
        tex={String.raw`\ell = \frac{1}{n\,\pi R^2}`}
        reads={m("stars")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "n", meaning: s("suns"), unit: "1/m³" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("stars_numbers")}</p>
    </>
  );
}

export function NightdarkModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.nightdark.model.${key}`);
  const s = (key: string) => t(`experiments.nightdark.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <FreeEquations />
      <Equation
        tex={String.raw`A = 1 - e^{-r/\ell}`}
        reads={m("share")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("share_numbers")}</p>
      <p>{m("life")}</p>
      <p>{m("stretch")}</p>
      <p>{m("glow")}</p>
      <p>{m("history")}</p>
      <Pointer text={m("hubble")} exhibit="hubble" />
      <Pointer text={m("starlife")} exhibit="starlife" />
      <Pointer text={m("forest")} exhibit="forest" />
    </>
  );
}

export function NightdarkComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.nightdark.computed.${key}`);
  const s = (key: string) => t(`experiments.nightdark.symbols.${key}`);
  return (
    <>
      <p>{c("pictures")}</p>
      <p>{c("enlarged")}</p>
      <Equation
        tex={String.raw`S = 4\left(\frac{a}{R}\right)^2 A`}
        reads={c("suns")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{c("kinds")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function NightdarkTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.nightdark.sweet.${key}`);
  const s = (key: string) => t(`experiments.nightdark.symbols.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("shells")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N &= n \cdot 4\pi r^2\,\Delta r \\ A_1 &= \frac{\pi R^2}{4\pi r^2} \\ N A_1 &= n\,\pi R^2\,\Delta r = \frac{\Delta r}{\ell} \end{aligned}`}
        reads={w("cancel")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("suns"), unit: "1/m³" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Delta r`, meaning: s("dr"), unit: "m" },
          { tex: "A_1", meaning: s("A1") },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShellChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("dust")}</p>
    </>
  );
}
