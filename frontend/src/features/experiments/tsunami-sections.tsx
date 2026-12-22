/**
 * The text below the play of "The wave nobody notices at sea": `TsunamiModel`,
 * `TsunamiComputed`, `TsunamiTrick`.
 *
 * `tsunami-page.tsx` holds the state and the play, `tsunami-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Tsunami } from "./simulate/tsunami";
import { HeightChart } from "./tsunami-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.tsunami.model.${key}`),
    c: (key: string) => t(`experiments.tsunami.computed.${key}`),
    s: (key: string) => t(`experiments.tsunami.symbols.${key}`),
  };
}

/** How fast a wave runs, and when it is long enough for the short formula. */
function SpeedEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`c = \sqrt{g\,h}`}
        reads={m("speed")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <Equation
        tex={String.raw`\omega^2 = g\,k \tanh(k\,h), \qquad \omega = \frac{2\pi}{T}, \quad k = \frac{2\pi}{\lambda}`}
        reads={m("long")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("long_numbers")}</p>
    </>
  );
}

/** How high the wave gets: on a gentle rise, at an edge, and between the two. */
function HeightEquations() {
  const { m, s } = useWords();
  const depths = [
    { tex: "a_1, a_2", meaning: s("a12"), unit: "m" },
    { tex: "h_1, h_2", meaning: s("h12"), unit: "m" },
  ];
  return (
    <>
      <Equation
        tex={String.raw`a^2 \sqrt{g\,h} = \text{const.} \quad\Rightarrow\quad \frac{a_2}{a_1} = \left(\frac{h_1}{h_2}\right)^{1/4}`}
        reads={m("green")}
        symbols={[{ tex: "a", meaning: s("a"), unit: "m" }, ...depths, { tex: "g", meaning: s("g"), unit: "m/s²" }]}
      />
      <p>{m("green_numbers")}</p>
      <Equation
        tex={String.raw`\frac{a_2}{a_1} = \frac{2\sqrt{h_1}}{\sqrt{h_1} + \sqrt{h_2}}`}
        reads={m("edge")}
        symbols={depths}
      />
      <p>{m("edge_numbers")}</p>
    </>
  );
}

/** The water that flows under the wave, and the way across the Pacific. */
function WaterEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`u = a \sqrt{\frac{g}{h}}`}
        reads={m("current")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("current_numbers")}</p>
      <Equation
        tex={String.raw`t = \frac{D}{\sqrt{g\,h}} \quad\Longleftrightarrow\quad h = \frac{D^2}{g\,t^2}`}
        reads={m("way")}
        symbols={[
          { tex: "t", meaning: s("t_way"), unit: "s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h_mean"), unit: "m" },
        ]}
      />
      <p>{m("way_numbers")}</p>
    </>
  );
}

export function TsunamiModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <SpeedEquations />
      <HeightEquations />
      <WaterEquations />
      <p>{m("trough")}</p>
      <p>{m("lakes")}</p>
      <p>{m("more")}</p>
    </>
  );
}

export function TsunamiComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\partial \eta}{\partial t} + \frac{\partial (h\,u)}{\partial x} = 0, \qquad \frac{\partial u}{\partial t} + g\,\frac{\partial \eta}{\partial x} = 0`}
        reads={c("equations")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta x = \sqrt{g\,h(x)}\;\Delta t, \qquad \Delta t = \frac{T}{60}`}
        reads={c("grid")}
        symbols={[
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "h(x)", meaning: s("h"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{a_2}{a_1} = \sqrt{\frac{c_{g1}}{c_{g2}}}, \qquad c_g = \frac{\omega}{2k}\left(1 + \frac{2kh}{\sinh 2kh}\right)`}
        reads={c("wind")}
        symbols={[
          { tex: "a_1, a_2", meaning: s("a12"), unit: "m" },
          { tex: "c_g", meaning: s("cg"), unit: "m/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function TsunamiTrick({ trial }: { trial: Tsunami | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tsunami.sweet.trick")}</p>
      <p>{t("experiments.tsunami.sweet.numbers")}</p>
      {trial && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeightChart trial={trial} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tsunami.chart.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
