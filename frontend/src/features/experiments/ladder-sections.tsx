/**
 * The text below the ladder's play: `LadderModel`, `LadderComputed`, `LadderTrick`. The page holds the state and the
 * play, `ladder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./ladder-views";

/** The two balances: the forces, and the turning about the feet. */
function BalanceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ladder.model.${key}`);
  const s = (key: string) => t(`experiments.ladder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N = (m + M)\,g, \qquad R = P`}
        reads={m("forces")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N" },
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "P", meaning: s("P"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`P\,L\sin\alpha = \left(m\,x + \tfrac12 M\right) g\,L\cos\alpha`}
        reads={m("turning")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "x", meaning: s("x") },
        ]}
      />
    </>
  );
}

/** What follows: the friction needed, how far up it lets the climber, and the angle for the top. */
function LimitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ladder.model.${key}`);
  const s = (key: string) => t(`experiments.ladder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\mu_{\text{n}} = \frac{R}{N} = \frac{s}{\tan\alpha}, \qquad s = \frac{m\,x + \tfrac12 M}{m + M}`}
        reads={m("need")}
        symbols={[
          { tex: String.raw`\mu_{\text{n}}`, meaning: s("need") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\tan\alpha`, meaning: s("tan") },
        ]}
      />
      <Equation
        tex={String.raw`x_{\max} = \frac{(m + M)\,\mu\tan\alpha - \tfrac12 M}{m}`}
        reads={m("furthest")}
        symbols={[
          { tex: String.raw`x_{\max}`, meaning: s("xmax") },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
      <Equation
        tex={String.raw`\tan\alpha \ge \frac{1}{\mu}\cdot\frac{m + \tfrac12 M}{m + M}`}
        reads={m("top")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
        ]}
      />
    </>
  );
}

/** Where to read on: another edge at which a balance ends, and friction that lets go in jerks. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["overhang", "to_overhang"],
    ["tablecloth", "to_tablecloth"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.ladder.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function LadderModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.ladder.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <BalanceEquations />
      <LimitEquations />
      <p>{m("measured")}</p>
      <Neighbours />
    </>
  );
}

export function LadderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.ladder.computed.${key}`);
  const s = (key: string) => t(`experiments.ladder.symbols.${key}`);
  return (
    <>
      <p>{c("smooth")}</p>
      <Equation
        tex={String.raw`\mu_{\text{n}} = \frac{s}{\tan\alpha + \mu_{\text{w}}\,(1 - s)}`}
        reads={c("rough")}
        symbols={[
          { tex: String.raw`\mu_{\text{n}}`, meaning: s("need") },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mu_{\text{w}}`, meaning: s("muw") },
        ]}
      />
      <p>{c("helps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function LadderTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ladder.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.ladder.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.ladder.sweet.once")}</p>
      <p>{t("experiments.ladder.sweet.rule")}</p>
    </>
  );
}
