/**
 * The text below the mobile's play: `MobileModel`, `MobileComputed`, `MobileTrick`.
 *
 * The page holds the state and the play, `mobile-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { MobileRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { AnswerChart } from "./mobile-views";

export function MobileModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.mobile.model.${key}`);
  const s = (key: string) => t(`experiments.mobile.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ell\,p &= r\,(L - p) \\ p &= L\,\frac{r}{\ell + r} \end{aligned}`}
        reads={m("lever")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "g" },
          { tex: "r", meaning: s("r"), unit: "g" },
          { tex: "L", meaning: s("L"), unit: "cm" },
          { tex: "p", meaning: s("p"), unit: "cm" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \ell_1 &= m_\text{A} + m_\text{B} \\ r_1 &= m_\text{C} + (m_\text{D} + m_\text{E}) \end{aligned}`}
        reads={m("sums")}
        symbols={[
          { tex: String.raw`\ell_1`, meaning: s("l1"), unit: "g" },
          { tex: "r_1", meaning: s("r1"), unit: "g" },
          { tex: String.raw`m_\text{A} \ldots m_\text{E}`, meaning: s("m"), unit: "g" },
        ]}
      />
      <p>{m("tilt_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tan\theta &= \frac{x}{h} \\ x &= \frac{r\,(L - p) - \ell\,p}{\ell + r} \end{aligned}`}
        reads={m("tilt")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "x", meaning: s("x"), unit: "cm" },
          { tex: "h", meaning: s("h"), unit: "cm" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "g" },
          { tex: "r", meaning: s("r"), unit: "g" },
          { tex: "L", meaning: s("L"), unit: "cm" },
          { tex: "p", meaning: s("p"), unit: "cm" },
        ]}
      />
      <p>{m("bail")}</p>
      <p>
        {m("forks")} <TextLink href={exhibitEntry("forks").path}>{t("experiments.exhibits.forks.title")}</TextLink>
      </p>
    </>
  );
}

export function MobileComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mobile.computed.${key}`);
  const s = (key: string) => t(`experiments.mobile.symbols.${key}`);
  return (
    <>
      <p>{c("order")}</p>
      <Equation
        tex={String.raw`p = L\,\frac{r + \frac{m}{2}}{\ell + r + m}`}
        reads={c("own")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "cm" },
          { tex: "L", meaning: s("L"), unit: "cm" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "g" },
          { tex: "r", meaning: s("r"), unit: "g" },
          { tex: "m", meaning: s("own"), unit: "g" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} E = -g \sum_{i=1}^{4} M_i\,(&x_i \sin\theta_i \\ &+ h \cos\theta_i) \end{aligned}`}
        reads={c("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "M_i", meaning: s("M"), unit: "kg" },
          { tex: "x_i", meaning: s("xi"), unit: "m" },
          { tex: String.raw`\theta_i`, meaning: s("thetai"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("level")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MobileTrick({ start }: { start: MobileRequest | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mobile.sweet.answer")}</p>
      <p>{t("experiments.mobile.sweet.weight")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <AnswerChart mobile={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.mobile.sweet.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
