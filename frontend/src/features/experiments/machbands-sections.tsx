/**
 * The text below the play of "Stripes nobody drew": `MachbandsModel`, `MachbandsComputed`,
 * `MachbandsTrick`.
 *
 * Apart from `machbands-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `machbands-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BandChart } from "./machbands-views";
import type { Picture } from "./simulate/machbands";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.machbands.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** One subtraction: what a cell reports, and how far it overshoots at a hard edge and at a ramp's end. */
function SubtractionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`R = \frac{L - w\,M}{1 - w}`}
        reads={m("reading")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "L", meaning: s("L") },
          { tex: "w", meaning: s("w") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} B_{\text{I}} &= \frac{w}{2\,(1 - w)} \\ B_{\text{II}} &\approx \frac{w}{1 - w} \cdot \frac{s}{\sqrt{2\pi}\,W} \end{aligned}`}
        reads={m("overshoot")}
        symbols={[
          { tex: String.raw`B_{\text{I}},\ B_{\text{II}}`, meaning: s("B") },
          { tex: "s", meaning: s("s"), unit: s("widths") },
          { tex: "W", meaning: s("W"), unit: s("widths") },
        ]}
      />
    </>
  );
}

/** Kingdom's nine filters: what one answers, and how they are evened out. */
function FilterEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`A_\sigma = \frac{\sigma}{W}\left(e^{-u^2/2\sigma^2} - e^{-v^2/2\sigma^2}\right)`}
        reads={m("filter")}
        symbols={[
          { tex: String.raw`A_\sigma`, meaning: s("A") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: s("widths") },
          { tex: "W", meaning: s("W"), unit: s("widths") },
          { tex: "u,\\ v", meaning: s("uv"), unit: s("widths") },
        ]}
      />
      <Equation
        tex={String.raw`g_\sigma = \frac{1 + k}{1 + k\,a_\sigma/\bar a}`}
        reads={m("evening")}
        symbols={[
          { tex: String.raw`g_\sigma`, meaning: s("g") },
          { tex: String.raw`a_\sigma`, meaning: s("a") },
          { tex: String.raw`\bar a`, meaning: s("mean") },
          { tex: "k", meaning: s("k") },
        ]}
      />
    </>
  );
}

export function MachbandsModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <SubtractionEquations />
      <p>{m("fails")}</p>
      <FilterEquations />
      <p>{m("result")}</p>
      <p>{m("others")}</p>
      <Linked text={m("hermann_link")} exhibit="hermann" />
      <Linked text={m("samegrey_link")} exhibit="samegrey" />
    </>
  );
}

export function MachbandsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M &= L_0 + \frac{\Delta L}{W}\,\big(J(x + \tfrac{W}{2}) \\ &\qquad - J(x - \tfrac{W}{2})\big) \\ J(x) &= x\,\Phi\!\left(\tfrac{x}{s}\right) + s\,\varphi\!\left(\tfrac{x}{s}\right) \end{aligned}`}
        reads={c("mean")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: String.raw`L_0,\ \Delta L`, meaning: s("L0") },
          { tex: "x", meaning: s("x"), unit: s("widths") },
          { tex: "J", meaning: s("J") },
          { tex: String.raw`\varphi,\ \Phi`, meaning: s("phi") },
          { tex: "s", meaning: s("s"), unit: s("widths") },
          { tex: "W", meaning: s("W"), unit: s("widths") },
        ]}
      />
      <p>{c("nine")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MachbandsTrick({ picture }: { picture: Picture | null }) {
  const w = useWords("sweet");
  const c = useWords("chart");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("edge")}</p>
      {picture && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BandChart picture={picture} />
          <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
