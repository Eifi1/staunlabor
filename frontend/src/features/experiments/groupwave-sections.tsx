/**
 * The text below the play of the page `groupwave`: `GroupwaveModel`, `GroupwaveComputed`, `GroupwaveTrick`. The page holds the
 * state and the play, `groupwave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ThroughView } from "./groupwave-views";
import type { Setup } from "./simulate/groupwave";

/** The trick's second drawing: ripples of 5 mm, whose group is the faster. */
const RIPPLES_CM = 0.5;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.groupwave.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["swell", "to_swell"],
    ["shipwake", "to_shipwake"],
    ["tsunami", "to_tsunami"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function GroupwaveModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const crest = { tex: "c", meaning: s("c"), unit: "m/s" };
  const group = { tex: "c_g", meaning: s("cg"), unit: "m/s" };
  const wave = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{\frac{g\,\lambda}{2\pi} + \frac{2\pi\,\sigma}{\rho\,\lambda}}`}
        reads={m("speed")}
        symbols={[
          crest,
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          wave,
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <Equation
        tex={String.raw`c_g = c - \lambda\,\frac{dc}{d\lambda}`}
        reads={m("rule")}
        symbols={[group, crest, wave, { tex: String.raw`\tfrac{dc}{d\lambda}`, meaning: s("slope"), unit: "1/s" }]}
      />
      <p>{m("rule_words")}</p>
      <Equation
        tex={String.raw`\begin{aligned} c_g &= \tfrac{1}{2}\,c && (\lambda \gg \lambda_m) \\ c_g &= \tfrac{3}{2}\,c && (\lambda \ll \lambda_m) \end{aligned}`}
        reads={m("limits")}
        symbols={[group, crest, wave, { tex: String.raw`\lambda_m`, meaning: s("lambdam"), unit: "m" }]}
      />
      <p>{m("numbers")}</p>
      <p>{m("energy")}</p>
      <Neighbours />
    </>
  );
}

export function GroupwaveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y(x, t) &= \sum_j a_j \cos(k_j x - \omega_j t) \\ \omega_j^2 &= g\,k_j + \tfrac{\sigma}{\rho}\,k_j^3 \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "a_j", meaning: s("a") },
          { tex: "k_j", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\omega_j`, meaning: s("omega"), unit: "1/s" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GroupwaveTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {start && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <figure className="space-y-1">
            <ThroughView setup={start} label={t("experiments.groupwave.view_pond")} />
            <figcaption className="text-center text-caption text-muted">{w("caption_pond")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ThroughView setup={{ ...start, wave_cm: RIPPLES_CM }} label={t("experiments.groupwave.view_ripples")} />
            <figcaption className="text-center text-caption text-muted">{w("caption_ripples")}</figcaption>
          </figure>
        </div>
      )}
      <p>{w("drawn")}</p>
      <p>{w("ripples")}</p>
    </>
  );
}
