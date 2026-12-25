/**
 * The text below the play of why coffee spills: `CoffeespillModel`, `CoffeespillComputed`, `CoffeespillTrick`. The page
 * holds the state and the play, `coffeespill-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./coffeespill-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Walk } from "./simulate/coffeespill";

/** Where to read on: the table that makes one rod swing, and the bridge the walkers set swaying. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["resonance", "to_resonance"],
    ["footbridge", "to_footbridge"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.coffeespill.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function CoffeespillModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.coffeespill.model.${key}`);
  const s = (key: string) => t(`experiments.coffeespill.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{g\,k}{R}\,\tanh\frac{k\,h}{R}`}
        reads={m("own")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k") },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("own_numbers")}</p>
      <p>{m("push_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          x &= X_1 \cos\Omega t + X_2 \cos 2\Omega t \\
          \Omega &= 2\pi f
        \end{aligned}`}
        reads={m("push")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "X_1", meaning: s("X1"), unit: "m" },
          { tex: "X_2", meaning: s("X2"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "f", meaning: s("f"), unit: "1/s" },
        ]}
      />
      <p>{m("push_assumed")}</p>
      <Equation
        tex={String.raw`A = \frac{\Gamma\,X\,\Omega_n^2}{\sqrt{(\omega^2 - \Omega_n^2)^2 + (2\gamma\,\Omega_n)^2}}`}
        reads={m("wave")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
          { tex: "X", meaning: s("X"), unit: "m" },
          { tex: String.raw`\Omega_n`, meaning: s("Omegan"), unit: "rad/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
        ]}
      />
      <p>{m("wave_numbers")}</p>
      <p>{m("out")}</p>
      <Neighbours />
    </>
  );
}

export function CoffeespillComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.coffeespill.computed.${key}`);
  const s = (key: string) => t(`experiments.coffeespill.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned}
          \ddot a + 2\gamma\,\dot a + \omega^2 a &= -\Gamma\,\ddot x \\
          \Gamma &= \frac{2k}{k^2 - 1}\,\tanh\frac{k\,h}{R}
        \end{aligned}`}
        reads={c("equation")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("sources")}</p>
      <p>{c("differs")}</p>
    </>
  );
}

export function CoffeespillTrick({ start }: { start: Walk | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.coffeespill.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.coffeespill.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("numbers")}</p>
      <p>{w("ways")}</p>
    </>
  );
}
