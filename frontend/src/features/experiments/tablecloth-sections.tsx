/**
 * The text below the tablecloth trick's play: `TableclothModel`, `TableclothComputed`, `TableclothTrick`.
 *
 * Apart from `tablecloth-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tablecloth-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, type Tablecloth } from "./simulate/tablecloth";
import { SlideChart } from "./tablecloth-views";

/** The words of the model's part and its symbols. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.tablecloth.model.${key}`),
    s: (key: string) => t(`experiments.tablecloth.symbols.${key}`),
  };
}

/** The friction's push, and when the cloth's edge passes under the dish. */
function PushEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`F = \mu_D\,m\,g \quad\Rightarrow\quad a = \frac{F}{m} = \mu_D\,g`}
        reads={m("friction")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: String.raw`\mu_D`, meaning: s("muD") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
        ]}
      />
      <p>{m("leave_intro")}</p>
      <Equation
        tex={String.raw`v\,t_1 - \tfrac{1}{2}\mu_D\,g\,t_1^2 = L \quad\Rightarrow\quad t_1 = \frac{2L}{v + \sqrt{v^2 - 2\mu_D\,g\,L}}, \qquad v \ge \sqrt{2\mu_D\,g\,L}`}
        reads={m("leave")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("leave_numbers")}</p>
      <Equation
        tex={String.raw`J = F\,t_1 = \mu_D\,m\,g\,t_1 = m\,u, \qquad u = \mu_D\,g\,t_1`}
        reads={m("impulse")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "N·s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{m("impulse_numbers")}</p>
    </>
  );
}

/** The slide, the least speed for a slide and the fast pull's limit. */
function SlideEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`s = \tfrac{1}{2}\mu_D\,g\,t_1^2 + \frac{u^2}{2\mu_T\,g} = \frac{u^2}{2g}\left(\frac{1}{\mu_D} + \frac{1}{\mu_T}\right)`}
        reads={m("slide")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\mu_T`, meaning: s("muT") },
        ]}
      />
      <p>{m("slide_numbers")}</p>
      <Equation
        tex={String.raw`v_s = \frac{L}{t^*} + \frac{\mu_D\,g\,t^*}{2}, \qquad t^* = \sqrt{\frac{2s}{\mu_D\,g\,(1 + \mu_D/\mu_T)}}`}
        reads={m("least")}
        symbols={[
          { tex: "v_s", meaning: s("vs"), unit: "m/s" },
          { tex: "t^*", meaning: s("tstar"), unit: "s" },
        ]}
      />
      <p>{m("least_numbers")}</p>
      <Equation
        tex={String.raw`t_1 \to \frac{L}{v} \quad\Rightarrow\quad s \to \frac{\mu_D\,g\,L^2}{2v^2}\left(1 + \frac{\mu_D}{\mu_T}\right)`}
        reads={m("fast")}
        symbols={[
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("fast_numbers")}</p>
    </>
  );
}

/** Whether the dish's edge lifts. */
function TipEquation() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("tip_intro")}</p>
      <Equation
        tex={String.raw`\mu\,h > r`}
        reads={m("tip")}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("tip_numbers")}</p>
    </>
  );
}

export function TableclothModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tablecloth.model.intro")}</p>
      <PushEquations />
      <SlideEquations />
      <TipEquation />
    </>
  );
}

export function TableclothComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.tablecloth.computed.${key}`);
  const s = (key: string) => t(`experiments.tablecloth.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\ddot x = \begin{cases} \mu_D\,g & x > v\,t - L,\ \dot x < v \\ 0 & \dot x = v \\ -\mu_T\,g & x \le v\,t - L,\ \dot x > 0 \end{cases}`}
        reads={c("phases")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\mu_D, \mu_T`, meaning: s("mus") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TableclothTrick({ tc }: { tc: Tablecloth | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.tablecloth.sweet.trick")}</p>
      <p>{t("experiments.tablecloth.sweet.numbers")}</p>
      {tc && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SlideChart tc={tc} shown={figures(tc)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tablecloth.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
