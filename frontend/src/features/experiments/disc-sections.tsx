/**
 * The text below the play of the cloud that becomes a disc: `DiscModel`, `DiscComputed`, `DiscTrick`.
 *
 * Apart from `disc-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `disc-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MeetingView, PlanetsView } from "./disc-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { solar } from "./simulate/disc";

/** A sentence that leads on to another exhibit, whose name is the link. */
function Pointer({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** A clump's fall round the star, and what a bump does. */
function MotionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.disc.model.${key}`);
  const s = (key: string) => t(`experiments.disc.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\vec a = -\frac{G M}{r^2}\,\frac{\vec r}{r}`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`\vec a`, meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\vec r`, meaning: s("r"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`w' = -k\,w, \qquad \Delta E = -\frac{1 - k^2}{4}\,m\,w^2`}
        reads={m("bump")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "w'", meaning: s("w2"), unit: "m/s" },
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
    </>
  );
}

/** What stays, for the cloud and for a planet. */
function SpinEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.disc.model.${key}`);
  const s = (key: string) => t(`experiments.disc.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\vec L = \sum_j m\,\vec r_j \times \vec v_j = \text{const.}`}
        reads={m("spin")}
        symbols={[
          { tex: String.raw`\vec L`, meaning: s("L"), unit: "kg·m²/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec r_j,\ \vec v_j`, meaning: s("rv"), unit: "m, m/s" },
        ]}
      />
      <p>{m("brahic")}</p>
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`L_P = m_P\sqrt{G M\,a\,(1 - e^2)}`}
        reads={m("planet")}
        symbols={[
          { tex: "L_P", meaning: s("LP"), unit: "kg·m²/s" },
          { tex: "m_P", meaning: s("mP"), unit: "kg" },
          { tex: "a", meaning: s("half"), unit: "m" },
          { tex: "e", meaning: s("e") },
        ]}
      />
    </>
  );
}

export function DiscModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.disc.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <MotionEquations />
      <SpinEquations />
      <p>{m("history")}</p>
      <Pointer text={m("areas")} exhibit="areas" />
      <Pointer text={m("roche")} exhibit="roche" />
      <Pointer text={m("darkmatter")} exhibit="darkmatter" />
    </>
  );
}

export function DiscComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.disc.computed.${key}`);
  const s = (key: string) => t(`experiments.disc.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \vec v_{1/2} &= \vec v + \tfrac{h}{2}\,\vec a(\vec r) \\ \vec r_1 &= \vec r + h\,\vec v_{1/2} \\ \vec v_1 &= \vec v_{1/2} + \tfrac{h}{2}\,\vec a(\vec r_1) \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "s" },
          { tex: String.raw`\vec v,\ \vec v_{1/2},\ \vec v_1`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\vec r,\ \vec r_1`, meaning: s("r01"), unit: "m" },
          { tex: String.raw`\vec a`, meaning: s("a"), unit: "m/s²" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DiscTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.disc.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <Equation
        tex={String.raw`v' = v\cos i, \qquad r' = r\cos^2 i`}
        reads={s("meeting")}
        symbols={[
          { tex: "i", meaning: t("experiments.disc.symbols.i"), unit: "°" },
          { tex: "v,\\ v'", meaning: t("experiments.disc.symbols.vv"), unit: "m/s" },
          { tex: "r,\\ r'", meaning: t("experiments.disc.symbols.rr"), unit: "m" },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeetingView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.disc.trick.caption")}</figcaption>
      </figure>
      <p>{s("sun")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PlanetsView system={solar()} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.disc.planets.caption")}</figcaption>
      </figure>
      <p>{s("caveat")}</p>
    </>
  );
}
