/**
 * The text below the falling bread's play: `ToastModel`, `ToastComputed`, `ToastTrick`. The page holds the state and the
 * play, `toast-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Toast } from "./simulate/toast";
import { DropsChart } from "./toast-views";

/** On the edge: when it slips, and how fast it turns by then. */
function EdgeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.toast.model.${key}`);
  const s = (key: string) => t(`experiments.toast.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\dot\alpha^2 = \frac{6\,g\,\delta\,\sin\alpha}{a^2 + 3\,\delta^2}`}
        reads={m("rate")}
        symbols={[
          { tex: String.raw`\dot\alpha`, meaning: s("rate"), unit: "rad/s" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\left(1 + \frac{9\,\delta^2}{a^2}\right)\tan\alpha = \mu_s`}
        reads={m("slip")}
        symbols={[{ tex: String.raw`\mu_s`, meaning: s("mus") }]}
      />
    </>
  );
}

/** In the air: the whole turn, and which side is underneath. */
function FallEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.toast.model.${key}`);
  const s = (key: string) => t(`experiments.toast.symbols.${key}`);
  return (
    <Equation
      tex={String.raw`\begin{gathered} \varphi = \alpha_0 + \omega\,\tau \\[4pt] 90^\circ < \varphi < 270^\circ \end{gathered}`}
      reads={m("turn")}
      symbols={[
        { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "°" },
        { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
        { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
      ]}
    />
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["cat", "to_cat"],
    ["racket", "to_racket"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.toast.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ToastModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.toast.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <EdgeEquations />
      <p>{m("slides")}</p>
      <FallEquation />
      <p>{m("measured")}</p>
      <p>{m("three")}</p>
      <p>{m("chance")}</p>
      <Neighbours />
    </>
  );
}

export function ToastComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.toast.computed.${key}`);
  const s = (key: string) => t(`experiments.toast.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot\delta + h\,\ddot\alpha &= g\sin\alpha + \delta\dot\alpha^2 - F \\ \delta\ddot\alpha + 2\dot\delta\dot\alpha &= g\cos\alpha - h\dot\alpha^2 - N \\ k^2\,\ddot\alpha &= N\delta + F h \end{aligned}`}
        reads={c("three")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "N", meaning: s("N"), unit: "m/s²" },
          { tex: "F", meaning: s("F"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ToastTrick({ board }: { board: Toast | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.toast.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("nudge")}</p>
      {board && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <DropsChart board={board} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("ways")}</p>
    </>
  );
}
