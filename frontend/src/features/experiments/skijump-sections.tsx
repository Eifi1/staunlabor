/**
 * The text below the play on the ski jump: `SkijumpModel`, `SkijumpComputed`, `SkijumpTrick`. The page holds the state and the play,
 * `skijump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./skijump-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.skijump.${part}.${key}`);
}

export function SkijumpModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v_\perp = v\,\sin(\varphi - \beta)`}
        reads={m("meet")}
        symbols={[
          { tex: String.raw`v_\perp`, meaning: s("vn"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`h = \frac{v_\perp^2}{2\,g}`}
        reads={m("fall")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`v_\perp`, meaning: s("vn"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("air")}</p>
      <p>{m("rules")}</p>
      <p>{m("source")}</p>
    </>
  );
}

export function SkijumpComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \dot v &= g\,\sin\varphi - k_W\,v^2 \\[4pt] \dot\varphi &= \frac{g\,\cos\varphi - k_A\,v^2}{v} \end{aligned}`}
        reads={c("flight")}
        symbols={[
          { tex: String.raw`\dot v`, meaning: s("vdot"), unit: "m/s²" },
          { tex: String.raw`\dot\varphi`, meaning: s("phidot"), unit: "rad/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "k_W", meaning: s("kW"), unit: "1/m" },
          { tex: "k_A", meaning: s("kA"), unit: "1/m" },
        ]}
      />
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`w = 1.005\,\sqrt{x^2 + z^2}`}
        reads={c("length")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <p>{c("hill")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["longjump", "parachute", "motojump"];

export function SkijumpTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("curve")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.skijump.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("legs")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
