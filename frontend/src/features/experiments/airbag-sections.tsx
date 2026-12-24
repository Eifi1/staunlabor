/**
 * The text below the crash page's play: `AirbagModel`, `AirbagComputed`, `AirbagTrick`.
 *
 * Apart from `airbag-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `airbag-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./airbag-views";
import { figures, type Crash } from "./simulate/airbag";

const AP = "a_p";

/** The car alone: over its way, and in its time. */
function CarEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.airbag.model.${key}`);
  const s = (key: string) => t(`experiments.airbag.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a = \frac{v^2}{2\,s}`}
        reads={m("car")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{m("car_numbers")}</p>
      <p>{m("momentum")}</p>
      <Equation
        tex={String.raw`F\,T = m\,v`}
        reads={m("impulse")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** The dummy: the free way first, then the two ways it is braked. */
function DummyEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.airbag.model.${key}`);
  const s = (key: string) => t(`experiments.airbag.symbols.${key}`);
  return (
    <>
      <p>{m("slack_intro")}</p>
      <Equation
        tex={String.raw`t_1 = \frac{2\sqrt{d\,s}}{v}, \qquad u = v\,\sqrt{\frac{d}{s}} \qquad (d < s)`}
        reads={m("slack")}
        symbols={[
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("slack_numbers")}</p>
      <Equation
        tex={String.raw`a_p = \frac{v^2}{2\,\bigl(s + d + p - 2\sqrt{d\,s}\bigr)}`}
        reads={m("person")}
        symbols={[
          { tex: AP, meaning: s("ap"), unit: "m/s²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
        ]}
      />
      <p>{m("person_numbers")}</p>
      <Equation
        tex={String.raw`p \le \sqrt{d\,s} - d \quad\Rightarrow\quad a_p = a\,\Bigl(1 + \frac{d}{p}\Bigr)`}
        reads={m("early")}
        symbols={[
          { tex: AP, meaning: s("ap"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "m" },
        ]}
      />
    </>
  );
}

export function AirbagModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.airbag.model.intro")}</p>
      <CarEquations />
      <DummyEquations />
    </>
  );
}

export function AirbagComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.airbag.computed.${key}`);
  const s = (key: string) => t(`experiments.airbag.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x(t) = v\,t - \tfrac{1}{2}\,a_p\,(t - t_1)^2, \qquad t_1 \le t \le t_1 + \frac{v}{a_p}`}
        reads={c("way")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: AP, meaning: s("ap"), unit: "m/s²" },
        ]}
      />
      <p>{c("test")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AirbagTrick({ crash }: { crash: Crash | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.airbag.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {crash && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView crash={crash} shown={figures(crash)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("slack")}</p>
      <p>{w("none")}</p>
      <p>{w("bag")}</p>
    </>
  );
}
