/**
 * The text below the play of the equal areas: `AreasModel`, `AreasComputed`, `AreasTrick`.
 *
 * Apart from `areas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `areas-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./areas-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence and, after it, the exhibit it points to. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The law of areas and what it says about the nearest and the farthest point. */
function AreaEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.areas.model.${key}`);
  const s = (key: string) => t(`experiments.areas.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}A}{\mathrm{d}t} = \frac{r\,v_\perp}{2} = \frac{L}{2m} = \text{const.}`}
        reads={m("law")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`v_\perp`, meaning: s("vperp"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`r_1\,v_1 = r_2\,v_2`}
        reads={m("ends")}
        symbols={[
          { tex: "r_1,\\ v_1", meaning: s("near"), unit: "m, m/s" },
          { tex: "r_2,\\ v_2", meaning: s("far"), unit: "m, m/s" },
        ]}
      />
      <p>{m("ends_numbers")}</p>
    </>
  );
}

/** The ellipse, the speed on it and the time of a lap. */
function PathEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.areas.model.${key}`);
  const s = (key: string) => t(`experiments.areas.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} r_1 = a\,(1 - e)\,, \quad r_2 = a\,(1 + e) \\[4pt] \frac{v_1}{v_2} = \frac{1 + e}{1 - e} \end{gathered}`}
        reads={m("ellipse")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("e") },
          { tex: "r_1,\\ v_1", meaning: s("near"), unit: "m, m/s" },
          { tex: "r_2,\\ v_2", meaning: s("far"), unit: "m, m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} v = \sqrt{GM\left(\frac{2}{r} - \frac{1}{a}\right)} \\[4pt] T = 2\pi\sqrt{\frac{a^3}{GM}} \end{gathered}`}
        reads={m("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{t_1}{T} = \frac{1}{2} - \frac{e}{\pi}`}
        reads={m("half")}
        symbols={[
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "e", meaning: s("e") },
        ]}
      />
    </>
  );
}

export function AreasModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.areas.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <AreaEquations />
      <p>{m("any")}</p>
      <PathEquations />
      <p>{m("comet")}</p>
      <Pointer text={m("earth")} exhibit="seasons" />
      <Pointer text={m("well")} exhibit="well" />
      <p>{m("real")}</p>
    </>
  );
}

export function AreasComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.areas.computed.${key}`);
  const s = (key: string) => t(`experiments.areas.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot{\vec r} = -\frac{GM}{r^3}\,\vec r`}
        reads={c("system")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("place"), unit: "m" },
          { tex: "GM", meaning: s("GM"), unit: "m³/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{2\pi\,t}{T} = E - e\,\sin E \\[4pt] r = a\,(1 - e\cos E) \end{gathered}`}
        reads={c("kepler")}
        symbols={[
          { tex: "t", meaning: s("since"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "E", meaning: s("E"), unit: "rad" },
          { tex: "e", meaning: s("e") },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AreasTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.areas.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("newton")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("lever")}</p>
    </>
  );
}
