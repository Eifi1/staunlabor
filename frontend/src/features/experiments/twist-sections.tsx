/**
 * The text below the twisting somersault's play: `TwistModel`, `TwistComputed`, `TwistTrick`.
 *
 * The page holds the state and the play, `twist-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { TwistRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BackChart } from "./twist-views";

/** A sentence that ends in another exhibit's name. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TwistModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.twist.model.${key}`);
  const s = (key: string) => t(`experiments.twist.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\theta \approx \frac{I_\text{A}}{I_1}\,\alpha`}
        reads={m("lean")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`I_\text{A}`, meaning: s("IA"), unit: "kg·m²" },
          { tex: "I_1", meaning: s("I1"), unit: "kg·m²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <p>{m("quick")}</p>
      <Equation
        tex={String.raw`n = \left(\frac{I_1}{I_3} - 1\right) \sin\theta = 19\,\sin\theta`}
        reads={m("twist")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "I_1", meaning: s("I1"), unit: "kg·m²" },
          { tex: "I_3", meaning: s("I3"), unit: "kg·m²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`E = \frac{L^2}{2\,I_1}\,\left(1 + 19\,\sin^2\theta\right)`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "I_1", meaning: s("I1"), unit: "kg·m²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("arms")}</p>
      <Linked text={m("platform")} exhibit="platform" />
      <p>{m("divers")}</p>
      <Linked text={m("cat")} exhibit="cat" />
    </>
  );
}

export function TwistComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.twist.computed.${key}`);
  const s = (key: string) => t(`experiments.twist.symbols.${key}`);
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot\varphi &= \Omega\,\left(1 + \varrho\,\frac{\sin\psi}{\cos\theta}\right) \\ \dot\theta &= -\Omega\,\varrho\,\cos\psi \\ \dot\psi &= \Omega\,\left(19\,\sin\theta - \varrho\,\tan\theta\,\sin\psi\right) \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("back")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TwistTrick({ start }: { start: TwistRequest | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.twist.sweet.answer")}</p>
      <p>{t("experiments.twist.sweet.stop")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BackChart diver={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.twist.sweet.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
