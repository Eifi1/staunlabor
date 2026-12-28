/**
 * The text below the play of the Moon's one face: `MoonfaceModel`, `MoonfaceComputed`, `MoonfaceTrick`.
 *
 * Apart from `moonface-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `moonface-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RoundsView } from "./moonface-views";

/** A sentence that leads to another exhibit, and its name. */
function Leads({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function MoonfaceModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.moonface.model.${key}`);
  const s = (key: string) => t(`experiments.moonface.symbols.${key}`);
  return (
    <>
      <p>{m("bulges")}</p>
      <p>{m("lag")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot\omega &= -\frac{3}{2}\,\frac{k_2}{Q}\,\frac{1}{0.4}\,\frac{M}{m} \\ &\quad \cdot \left(\frac{R}{a}\right)^{3}\frac{G M}{a^3} \end{aligned}`}
        reads={m("brake")}
        symbols={[
          { tex: String.raw`\dot\omega`, meaning: s("omegadot"), unit: "rad/s²" },
          { tex: "k_2", meaning: s("k2") },
          { tex: "Q", meaning: s("Q") },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
        ]}
      />
      <p>{m("sixth")}</p>
      <Equation
        tex={String.raw`n = \sqrt{\frac{G(M + m)}{a^3}}`}
        reads={m("kepler")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("early")}</p>
      <p>{m("others")}</p>
      <p>{m("sure")}</p>
      <Leads says={m("to_moonbrake")} to="moonbrake" />
      <Leads says={m("to_libration")} to="libration" />
      <Leads says={m("to_mercury")} to="mercury" />
    </>
  );
}

export function MoonfaceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.moonface.computed.${key}`);
  const s = (key: string) => t(`experiments.moonface.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \omega(t) &= \omega_0 - |\dot\omega|\,t \\ t_\text{lock} &= \frac{\omega_0 - n}{|\dot\omega|} \end{aligned}`}
        reads={c("time")}
        symbols={[
          { tex: String.raw`\omega(t)`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\omega_0`, meaning: s("omega0"), unit: "rad/s" },
          { tex: String.raw`\dot\omega`, meaning: s("omegadot"), unit: "rad/s²" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`t_\text{lock}`, meaning: s("tlock"), unit: "s" },
          { tex: "n", meaning: s("n"), unit: "rad/s" },
        ]}
      />
      <Equation
        tex={String.raw`k_2 = \frac{1.5}{1 + \dfrac{19\,\mu}{2\,\rho\,g\,R}}`}
        reads={c("give")}
        symbols={[
          { tex: "k_2", meaning: s("k2") },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "N/m²" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("lift")}</p>
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MoonfaceTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.moonface.sweet.turns")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1">
        <RoundsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.moonface.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.moonface.sweet.why")}</p>
      <p>{t("experiments.moonface.sweet.chair")}</p>
    </>
  );
}
