/**
 * The text below the ride beside the wave: `SolitonModel`, `SolitonComputed`, `SolitonTrick`. The page holds the state
 * and the play, `soliton-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeightsView } from "./soliton-views";
import type { Setup } from "./simulate/soliton";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.soliton.${part}.${key}`);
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

/** The equation, and the one shape in which its two effects cancel. */
function LoneEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} &\eta_t + c_0\,\eta_x \\ &\quad + \frac{3c_0}{2h}\,\eta\,\eta_x + \frac{c_0h^2}{6}\,\eta_{xxx} = 0 \end{aligned}`}
        reads={m("kdv")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "c_0", meaning: s("c0"), unit: "m/s" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \eta = \frac{H}{\cosh^2\!\big((x - c\,t)/\Delta\big)} \\ \Delta = h\,\sqrt{\frac{4h}{3H}} \end{gathered}`}
        reads={m("shape")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta`, meaning: s("D"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`c = c_0\left(1 + \frac{H}{2h}\right)`}
        reads={m("speed")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "c_0", meaning: s("c0"), unit: "m/s" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

export function SolitonModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("two_effects")}</p>
      <LoneEquations />
      <p>{m("meeting")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \delta_1 = \Delta_1\,\ln s, \qquad \delta_2 = \Delta_2\,\ln s \\ s = \frac{\Delta_2 + \Delta_1}{\Delta_2 - \Delta_1} \end{gathered}`}
        reads={m("shift")}
        symbols={[
          { tex: String.raw`\delta_1`, meaning: s("d1"), unit: "m" },
          { tex: String.raw`\delta_2`, meaning: s("d2"), unit: "m" },
          { tex: String.raw`\Delta_1`, meaning: s("D1"), unit: "m" },
          { tex: String.raw`\Delta_2`, meaning: s("D2"), unit: "m" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("real")}</p>
      <Linked text={m("fpu")} exhibit="fpu" />
      <Linked text={m("tsunami")} exhibit="tsunami" />
    </>
  );
}

export function SolitonComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("exact")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \eta = \frac{4h^3}{3}\,\frac{\partial^2}{\partial x^2}\ln F \\ F = \cosh(\theta_1 + \theta_2) + s\,\cosh(\theta_1 - \theta_2) \end{gathered}`}
        reads={c("pair")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\theta_1,\ \theta_2`, meaning: s("theta") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{c("spread_intro")}</p>
      <Equation
        tex={String.raw`\frac{\eta}{H} = \int_0^\infty \frac{q\,\cos(q\,Y + q^3\,T)}{\sinh(\pi q/2)}\,\mathrm{d}q`}
        reads={c("spread")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "q", meaning: s("q") },
          { tex: "Y", meaning: s("Y") },
          { tex: "T", meaning: s("T") },
        ]}
      />
      <p>{c("steep")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SolitonTrick({ start }: { start: Setup | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("heights")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeightsView depthM={start.depth_m} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
