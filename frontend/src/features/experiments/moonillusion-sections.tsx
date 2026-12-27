/**
 * The text below the play of the big moon on the horizon: `MoonillusionModel`, `MoonillusionComputed`, `MoonillusionTrick`.
 *
 * Apart from `moonillusion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the measuring, `moonillusion-run.tsx` the visitor's settings, `moonillusion-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SeenView, WayView } from "./moonillusion-views";
import type { Moon } from "./simulate/moonillusion";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.moonillusion.${part}.${key}`);
}

function LinkLine({ words, exhibit }: { words: string; exhibit: "misjudge" | "mirage" }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function MoonillusionModel({ moon }: { moon: Moon }) {
  const m = useWords("model");
  const s = useWords("symbols");
  const way = useWords("way");
  return (
    <>
      <p>{m("intro")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WayView moon={moon} />
        <figcaption className="text-center text-caption text-muted">{way("caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\begin{aligned} D = {}&\sqrt{d^2 - R^2\cos^2 t} \\ &{} - R\,\sin t \end{aligned}`}
        reads={m("range")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "km" },
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: "t", meaning: s("t"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`w = 2\,\arcsin\frac{r}{D}`}
        reads={m("width")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "D", meaning: s("D"), unit: "km" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`B(a) = \cot\!\left(a + \frac{7.31}{a + 4.4}\right)`}
        reads={m("lift")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "′" },
          { tex: "a", meaning: s("a"), unit: "°" },
        ]}
      />
      <p>{m("flat")}</p>
      <Equation
        tex={String.raw`\frac{S_1}{S_2} = \frac{E_1}{E_2}`}
        reads={m("seen")}
        symbols={[
          { tex: "S_1, S_2", meaning: s("S") },
          { tex: "E_1, E_2", meaning: s("E") },
        ]}
      />
      <p>{m("limit")}</p>
      <LinkLine words={m("mirage_link")} exhibit="mirage" />
    </>
  );
}

export function MoonillusionComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t = a - \frac{B(a)}{60} \\ x_\pm - \frac{B(x_\pm)}{60} = t \pm \frac{w}{2} \\ h = x_+ - x_- \end{gathered}`}
        reads={c("edges")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "B", meaning: s("B"), unit: "′" },
          { tex: "x_+, x_-", meaning: s("x"), unit: "°" },
          { tex: "w", meaning: s("w"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "°" },
        ]}
      />
      <p>{c("own")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MoonillusionTrick({ moon }: { moon: Moon }) {
  const w = useWords("sweet");
  const seen = useWords("seen");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SeenView moon={moon} />
        <figcaption className="text-center text-caption text-muted">{seen("caption")}</figcaption>
      </figure>
      <p>{w("distance")}</p>
      <p>{w("against")}</p>
      <p>{w("neighbours")}</p>
      <LinkLine words={w("misjudge_link")} exhibit="misjudge" />
      <p>{w("proof")}</p>
    </>
  );
}
