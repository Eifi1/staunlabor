/**
 * The text below the ball on a fingertip's play: `FingerballModel`, `FingerballComputed`, `FingerballTrick`. The page
 * holds the state and the play, `fingerball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LeastChart } from "./fingerball-views";
import type { Setup } from "./simulate/fingerball";

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The ball rolling on the tip, and what turns it. */
function MotionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fingerball.model.${key}`);
  const s = (key: string) => t(`experiments.fingerball.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`(r + b)\,\dot{\mathbf n} = r\,\boldsymbol\omega \times \mathbf n`}
        reads={m("rolling")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\mathbf n`, meaning: s("n") },
          { tex: String.raw`\boldsymbol\omega`, meaning: s("omega"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \dot{\boldsymbol\omega} &= \frac{\sigma\,\dot{\mathbf n} + \frac{g}{r}\,\hat{\mathbf z}\times\mathbf n}{1 + k} - \alpha\,\mathbf n \\ \sigma &= \boldsymbol\omega\cdot\mathbf n \end{aligned}`}
        reads={m("turning")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "rad/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\hat{\mathbf z}`, meaning: s("z") },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad/s²" },
        ]}
      />
    </>
  );
}

/** A small lean, and the least spin that keeps it small. */
function LeastEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fingerball.model.${key}`);
  const s = (key: string) => t(`experiments.fingerball.symbols.${key}`);
  return (
    <>
      <p>{m("small_intro")}</p>
      <Equation
        tex={String.raw`\ddot u = \frac{\beta}{1 + k}\left(\mathrm i\,k\,\sigma\,\dot u + \frac{g}{r}\,u\right)`}
        reads={m("small")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: String.raw`\mathrm i`, meaning: s("i") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \sigma_{\min} &= \frac{\sqrt{c\,g\,(r + b)}}{r} \\ c &= \frac{4\,(1 + k)}{k^2} \end{aligned}`}
        reads={m("least")}
        symbols={[
          { tex: String.raw`\sigma_{\min}`, meaning: s("least"), unit: "rad/s" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <p>{m("least_numbers")}</p>
    </>
  );
}

/** What the rubbing takes, and when the ball slips off. */
function EndEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.fingerball.model.${key}`);
  const s = (key: string) => t(`experiments.fingerball.symbols.${key}`);
  return (
    <>
      <p>{m("rub_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M &= \tfrac23\,\mu\,m\,g\,a \\ \alpha &= \frac{M}{k\,m\,r^2} = \frac{2\,\mu\,g\,a}{3\,k\,r^2} \end{aligned}`}
        reads={m("rub")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("rub_numbers")}</p>
      <Equation
        tex={String.raw`F_\parallel > \mu\,F_n`}
        reads={m("slip")}
        symbols={[
          { tex: String.raw`F_\parallel`, meaning: s("across"), unit: "N" },
          { tex: "F_n", meaning: s("along"), unit: "N" },
        ]}
      />
      <p>{m("end_numbers")}</p>
    </>
  );
}

export function FingerballModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.fingerball.model.intro")}</p>
      <MotionEquations />
      <LeastEquations />
      <EndEquations />
      <Linked text={t("experiments.fingerball.model.to_gyroscope")} exhibit="gyroscope" />
      <Linked text={t("experiments.fingerball.model.to_tippe")} exhibit="tippe" />
    </>
  );
}

export function FingerballComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.fingerball.computed.${key}`);
  const s = (key: string) => t(`experiments.fingerball.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \mathbf y &= (\mathbf n, \boldsymbol\omega), \quad \dot{\mathbf y} = \mathbf f(\mathbf y) \\ \mathbf y_{j+1} &= \mathbf y_j + \tfrac h6\,(\mathbf k_1 + 2\mathbf k_2 \\ &\quad + 2\mathbf k_3 + \mathbf k_4) \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\mathbf y`, meaning: s("y") },
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`\mathbf k_1 \ldots \mathbf k_4`, meaning: s("stages") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function FingerballTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.fingerball.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("size")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LeastChart tip={start.tip_m} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.fingerball.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
