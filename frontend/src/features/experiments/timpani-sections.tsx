/**
 * The text below the play of the drum with a note: `TimpaniModel`, `TimpaniComputed`, `TimpaniTrick`.
 *
 * `timpani-page.tsx` holds the state and the play, `timpani-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Drum } from "./simulate/timpani";
import { AirChart } from "./timpani-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.timpani.${part}.${key}`);
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TimpaniModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Linked text={m("drum")} exhibit="drum" />
      <Equation
        tex={String.raw`f_m = \frac{j_m}{2\pi a}\sqrt{\frac{T}{\sigma + \mu_m}}`}
        reads={m("tone")}
        symbols={[
          { tex: "f_m", meaning: s("f"), unit: "Hz" },
          { tex: "m", meaning: s("m") },
          { tex: "j_m", meaning: s("j") },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "N/m" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "kg/m²" },
          { tex: String.raw`\mu_m`, meaning: s("mu"), unit: "kg/m²" },
        ]}
      />
      <p>{m("bare")}</p>
      <Equation
        tex={String.raw`\mu_m = \rho\,a\,(B_{\text{o}} + B_{\text{i}})`}
        reads={m("air")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`B_{\text{o}}`, meaning: s("Bo") },
          { tex: String.raw`B_{\text{i}}`, meaning: s("Bi") },
        ]}
      />
      <p>{m("air_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("kettle")}</p>
      <p>{m("thud")}</p>
      <Linked text={m("pitch")} exhibit="missingtone" />
    </>
  );
}

export function TimpaniComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("waves")}</p>
      <Equation
        tex={String.raw`\begin{aligned} B_{\text{o}} &= 2j_m^2\int_k^\infty \frac{S(\kappa)\,\mathrm{d}\kappa}{\sqrt{\kappa^2 - k^2}} \\ S(\kappa) &= \frac{\kappa\,J_m(\kappa)^2}{(\kappa^2 - j_m^2)^2} \\ k &= \frac{2\pi f_m a}{c_L} \end{aligned}`}
        reads={c("outside")}
        symbols={[
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "S", meaning: s("S") },
          { tex: "J_m", meaning: s("J") },
          { tex: "k", meaning: s("k") },
          { tex: "c_L", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} B_{\text{i}} &= \sum_y \frac{4 j_m^2}{(j_m^2 - y^2)^2}\,\frac{\coth(qL/a)}{(1 - m^2/y^2)\,q} \\ q &= \sqrt{y^2 - k^2} \end{aligned}`}
        reads={c("inside")}
        symbols={[
          { tex: "y", meaning: s("y") },
          { tex: "q", meaning: s("q") },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_{60} &= \frac{\ln 1000}{\gamma} \\ \gamma &= \frac{\pi\rho a f_m n R}{\sigma + \mu_m} \\ R &= 2j_m^2\int_0^k \frac{S(\kappa)\,\mathrm{d}\kappa}{\sqrt{k^2 - \kappa^2}} \end{aligned}`}
        reads={c("ring")}
        symbols={[
          { tex: "t_{60}", meaning: s("t60"), unit: "s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: "n", meaning: s("n") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{c("blow")}</p>
      <p>{c("solved")}</p>
      <p>{c("against")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TimpaniTrick({ drum }: { drum: Drum | null }) {
  const { t } = useTranslation();
  const s = useWords("sweet");
  return (
    <>
      <p>{s("trick")}</p>
      {drum && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AirChart drum={drum} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.timpani.sweet.caption")}
          </figcaption>
        </figure>
      )}
      <p>{s("size")}</p>
    </>
  );
}
