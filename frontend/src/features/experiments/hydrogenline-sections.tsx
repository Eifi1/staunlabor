/**
 * The text below the play of hydrogen's whisper: `HydrogenlineModel`, `HydrogenlineComputed`, `HydrogenlineTrick`.
 *
 * Apart from `hydrogenline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hydrogenline-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SpeedChart } from "./hydrogenline-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hydrogenline.${part}.${key}`);
}

function useSymbols() {
  const s = useWords("symbols");
  return {
    speed: { tex: "v", meaning: s("speed"), unit: "km/s" },
    rotation: { tex: String.raw`\Theta`, meaning: s("rotation"), unit: "km/s" },
    direction: { tex: "l", meaning: s("direction"), unit: "°" },
    ring: { tex: "R", meaning: s("ring"), unit: "kpc" },
    sun: { tex: "R_0", meaning: s("sun"), unit: "kpc" },
    depth: { tex: String.raw`\tau`, meaning: s("depth") },
    s,
  };
}

export function HydrogenlineModel() {
  const m = useWords("model");
  const { speed, rotation, direction, ring, sun, s } = useSymbols();
  return (
    <>
      <p>{m("atom")}</p>
      <Equation
        tex={String.raw`f = f_0\left(1 - \frac{v}{c}\right)`}
        reads={m("shift")}
        symbols={[
          { tex: "f", meaning: s("frequency"), unit: "MHz" },
          { tex: "f_0", meaning: s("rest"), unit: "MHz" },
          speed,
          { tex: "c", meaning: s("light"), unit: "km/s" },
        ]}
      />
      <Equation
        tex={String.raw`v = \Theta \sin l \left(\frac{R_0}{R} - 1\right)`}
        reads={m("circle")}
        symbols={[speed, rotation, direction, sun, ring]}
      />
      <Equation
        tex={String.raw`\begin{aligned} d &= R_0 \cos l \\ &\quad \pm \sqrt{R^2 - R_0^2 \sin^2 l} \end{aligned}`}
        reads={m("place")}
        symbols={[{ tex: "d", meaning: s("distance"), unit: "kpc" }, sun, direction, ring]}
      />
      <p>{m("error")}</p>
      <p>{m("history")}</p>
      <p>{m("arms")}</p>
    </>
  );
}

export function HydrogenlineComputed() {
  const c = useWords("computed");
  const { depth, s } = useSymbols();
  return (
    <>
      <p>{c("gas")}</p>
      <Equation
        tex={String.raw`T = T_s\left(1 - e^{-\tau}\right)`}
        reads={c("brightness")}
        symbols={[
          { tex: "T", meaning: s("brightness"), unit: "K" },
          { tex: "T_s", meaning: s("spin"), unit: "K" },
          depth,
        ]}
      />
      <Equation
        tex={String.raw`N = C\, T_s \int \tau \, dv`}
        reads={c("column")}
        symbols={[
          { tex: "N", meaning: s("column"), unit: "1/cm²" },
          { tex: "C", meaning: s("constant"), unit: "1/(cm²·K·km/s)" },
          { tex: "T_s", meaning: s("spin"), unit: "K" },
          depth,
          { tex: "v", meaning: s("speed"), unit: "km/s" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

const LINKS: readonly { key: string; exhibit: Exhibit }[] = [
  { key: "spin_link", exhibit: "spin" },
  { key: "darkmatter_link", exhibit: "darkmatter" },
];

export function HydrogenlineTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("dust")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpeedChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hydrogenline.speeds.caption")}
        </figcaption>
      </figure>
      <p>{w("two")}</p>
      <p>{w("patience")}</p>
      {LINKS.map(({ key, exhibit }) => (
        <p key={key}>
          {w(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
