/**
 * The text below the banked curve: `BankedcurveModel`, `BankedcurveComputed`, `BankedcurveTrick`. The page holds the state and
 * the play, `bankedcurve-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./bankedcurve-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/bankedcurve";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bankedcurve.${part}.${key}`);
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

export function BankedcurveModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const tilt = { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" };
  const load = { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" };
  const radius = { tex: "r", meaning: s("r"), unit: "m" };
  const gravity = { tex: "g", meaning: s("g"), unit: "m/s²" };
  const grip = { tex: String.raw`\mu`, meaning: s("mu") };
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("load_intro")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{v^2}{r\,g}`}
        reads={m("load")}
        symbols={[load, { tex: "v", meaning: s("v"), unit: "m/s" }, radius, gravity]}
      />
      <Equation
        tex={String.raw`v_0 = \sqrt{r\,g\tan\theta}`}
        reads={m("neutral")}
        symbols={[{ tex: "v_0", meaning: s("v0"), unit: "m/s" }, radius, gravity, tilt]}
      />
      <Equation
        tex={String.raw`\mu_0 = \lvert\tan(\alpha - \theta)\rvert \le \mu`}
        reads={m("grip")}
        symbols={[{ tex: String.raw`\mu_0`, meaning: s("mu0") }, load, tilt, grip]}
      />
      <Equation
        tex={String.raw`\begin{aligned} v_\text{max} &= \sqrt{r\,g\tan(\theta + \varphi)} \\ v_\text{min} &= \sqrt{r\,g\tan(\theta - \varphi)} \end{aligned}`}
        reads={m("limits")}
        symbols={[
          { tex: String.raw`v_\text{max}`, meaning: s("vmax"), unit: "m/s" },
          { tex: String.raw`v_\text{min}`, meaning: s("vmin"), unit: "m/s" },
          radius,
          gravity,
          tilt,
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("road")}</p>
      <p>{m("rail")}</p>
      <p>{m("track")}</p>
      <p>{m("real")}</p>
      <Linked text={m("lean")} exhibit="leanoff" />
      <Linked text={m("wall")} exhibit="wallrider" />
    </>
  );
}

export function BankedcurveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a = g\,n\,\big(\lvert\sin(\alpha - \theta)\rvert \\ {} - \mu\cos(\alpha - \theta)\big) \end{gathered}`}
        reads={c("slip")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: a plumb line in the car, on a flat road and on the tilted one, at the same speed. */
export function BankedcurveTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("mass")}</p>
    </>
  );
}
