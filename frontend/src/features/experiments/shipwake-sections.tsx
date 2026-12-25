/**
 * The text below the water behind the ship: `ShipwakeModel`, `ShipwakeComputed`, `ShipwakeTrick`. The page holds the
 * state and the play, `shipwake-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CirclesView } from "./shipwake-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.shipwake.${part}.${key}`);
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

/** The waves that keep up, and where they lie seen from the ship. */
function KeepUpEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`c = \sqrt{\frac{g\,\lambda}{2\pi}}, \qquad c_g = \frac{c}{2}`}
        reads={m("speeds")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "c_g", meaning: s("cg"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\lambda`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("keep_up")}</p>
      <Equation
        tex={String.raw`\begin{gathered} v\cos\theta = c \\ \lambda = \lambda_g\cos^2\theta, \quad \lambda_g = \frac{2\pi v^2}{g} \end{gathered}`}
        reads={m("one_length")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\lambda`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\lambda_g`, meaning: s("lg"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("lengths")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan\alpha = \frac{\tan\theta}{1 + 2\tan^2\theta} \\ \alpha \le \arcsin\tfrac{1}{3} = 19.47^\circ \end{gathered}`}
        reads={m("ray")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("widest")}</p>
    </>
  );
}

export function ShipwakeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <KeepUpEquations />
      <p>{m("size")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Fr} = \frac{v}{\sqrt{g\,b}} \\ \varphi \approx \frac{1}{40^{1/4}\,\sqrt{\pi}}\,\frac{1}{\mathrm{Fr}} \end{gathered}`}
        reads={m("fast")}
        symbols={[
          { tex: String.raw`\mathrm{Fr}`, meaning: s("Fr") },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("real")}</p>
      <Linked text={m("boom")} exhibit="boom" />
      <Linked text={m("swell")} exhibit="swell" />
    </>
  );
}

export function ShipwakeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("sum")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \zeta \propto \int_0^\infty q\,P\,\sin\!\big(\sqrt{q}\,k_g x\big) \\ \times\,\cos\!\big(\tau\sqrt{q}\,k_g y\big)\,\mathrm{d}\tau \\ \tau = \tan\theta, \quad q = 1 + \tau^2, \quad k_g = \frac{g}{v^2} \end{gathered}`}
        reads={c("reads")}
        symbols={[
          { tex: String.raw`\zeta`, meaning: s("zeta"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "P", meaning: s("P") },
          { tex: "k_g", meaning: s("kg"), unit: "1/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`P = \exp\!\left(-\Big(\frac{q}{2\pi\,\mathrm{Fr}^2}\Big)^{\!2}\right)`}
        reads={c("push")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\mathrm{Fr}`, meaning: s("Fr") },
        ]}
      />
      <p>{c("strongest")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ShipwakeTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("circle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CirclesView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("seen")}</p>
    </>
  );
}
