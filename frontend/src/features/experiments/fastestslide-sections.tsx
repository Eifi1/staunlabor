/**
 * The text below the fastest slide: `FastestslideModel`, `FastestslideComputed`, `FastestslideTrick`. The page holds the state
 * and the play, `fastestslide-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StrobeView } from "./fastestslide-views";
import { figures, type Slide } from "./simulate/fastestslide";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fastestslide.${part}.${key}`);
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

/** The speed at a depth, and the time on one straight piece. */
function TimeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`v = \sqrt{2\,g\,h}`}
        reads={m("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{L}{\bar v}, \quad \bar v = \frac{v_1 + v_2}{2}`}
        reads={m("piece")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\bar v`, meaning: s("vbar"), unit: "m/s" },
          { tex: "v_1, v_2", meaning: s("v12"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** What a way across costs, and the law of light it turns into. */
function PriceEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("trade")}</p>
      <Equation
        tex={String.raw`p = \frac{\Delta x}{L\,\bar v}`}
        reads={m("price")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "s/m" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\bar v`, meaning: s("vbar"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{\sin\theta}{v} = \frac{1}{v_{\max}}`}
        reads={m("light")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`v_{\max}`, meaning: s("vmax"), unit: "m/s" },
        ]}
      />
    </>
  );
}

function CycloidEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{gathered} x = r\,(\varphi - \sin\varphi) \\ h = r\,(1 - \cos\varphi) \end{gathered}`}
      reads={m("cycloid")}
      symbols={[
        { tex: "x", meaning: s("x"), unit: "m" },
        { tex: "h", meaning: s("h"), unit: "m" },
        { tex: "r", meaning: s("r"), unit: "m" },
        { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
      ]}
    />
  );
}

export function FastestslideModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TimeEquations />
      <PriceEquations />
      <Linked text={m("light_link")} exhibit="sunsetlate" />
      <CycloidEquation />
      <p>{m("history")}</p>
      <Linked text={m("race_link")} exhibit="race" />
      <Linked text={m("pendulum_link")} exhibit="cycloidpendulum" />
    </>
  );
}

export function FastestslideComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("own")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\varphi_Z - \sin\varphi_Z}{1 - \cos\varphi_Z} = \frac{D}{H} \\ T = \varphi_Z\,\sqrt{\frac{r}{g}} \end{gathered}`}
        reads={c("best")}
        symbols={[
          { tex: String.raw`\varphi_Z`, meaning: s("phiz"), unit: "rad" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("corners")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FastestslideTrick({ start }: { start: Slide | null }) {
  const w = useWords("sweet");
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  return (
    <>
      <p>{w("answer")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StrobeView slide={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("early")}</p>
      <p>{w("dip")}</p>
    </>
  );
}
