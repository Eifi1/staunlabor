/**
 * The text below the play of the bubble that turns black: `BubblecoloursModel`, `BubblecoloursComputed`, `BubblecoloursTrick`.
 *
 * Apart from `bubblecolours-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bubblecolours-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { WavesView } from "./bubblecolours-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function BubblecoloursModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bubblecolours.model.${key}`);
  const s = (key: string) => t(`experiments.bubblecolours.symbols.${key}`);
  return (
    <>
      <p>{m("two")}</p>
      <Equation
        tex={String.raw`\begin{aligned} 2 n h \cos\theta &= \left(m - \tfrac{1}{2}\right)\lambda && \text{(1)} \\ 2 n h \cos\theta &= m\,\lambda && \text{(2)} \end{aligned}`}
        reads={m("condition")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "h", meaning: s("h"), unit: "nm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
        ]}
      />
      <p>{m("shimmer")}</p>
      <p>{m("black")}</p>
      <p>{m("slant")}</p>
      <p>{m("drain")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{z}{H} &= \frac{1}{1 + \frac{1}{4}\left(t/T\right)^{2.5}} \\ T &= 10\ \text{s} \cdot \left(\frac{1000\ \text{nm}}{h}\right)^{0.72} \end{aligned}`}
        reads={m("slides")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "h", meaning: s("h"), unit: "nm" },
        ]}
      />
      <p>{m("last")}</p>
      <Leads says={m("rings")} to="rings" />
      <Leads says={m("film")} to="film" />
      <Leads says={m("oil")} to="oilfilm" />
      <Leads says={m("noglare")} to="noglare" />
    </>
  );
}

export function BubblecoloursComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bubblecolours.computed.${key}`);
  const s = (key: string) => t(`experiments.bubblecolours.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} R = \frac{4 r^2 \sin^2\varphi}{(1 - r^2)^2 + 4 r^2 \sin^2\varphi} \\ \varphi = \frac{2\pi n h \cos\theta}{\lambda} \end{gathered}`}
        reads={c("share")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} h = 1000\ \text{nm} \cdot \left(\frac{10\ \text{s}}{t}\,u\right)^{1/0.72} \\ u = \left(4\,\frac{H - z}{z}\right)^{1/2.5} \end{gathered}`}
        reads={c("thickness")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "h", meaning: s("h"), unit: "nm" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("names")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BubblecoloursTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bubblecolours.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WavesView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("numbers")}</p>
    </>
  );
}
