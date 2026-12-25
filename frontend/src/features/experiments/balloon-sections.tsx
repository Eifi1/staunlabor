/**
 * The text below the hot-air balloon's play: `BalloonModel`, `BalloonComputed`, `BalloonTrick`. The page
 * (`balloon-page.tsx`) holds the state and the play, `balloon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./balloon-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Balloon } from "./simulate/balloon";

/** The bag the trick is drawn for: the page's balloon, warm enough to carry its five people. */
const TRICK_C = 99;

/** The density, the lift and the temperature the load takes. */
function LiftEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.balloon.model.${key}`);
  const s = (key: string) => t(`experiments.balloon.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varrho = \frac{p\,M}{R\,T}`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "M", meaning: s("M"), unit: "kg/kmol" },
          { tex: "R", meaning: s("R"), unit: "J/(kmol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} m &= V\,(\varrho_\mathrm{o} - \varrho_\mathrm{i}) \\ &= V\varrho_\mathrm{o}\left(1 - \frac{T_\mathrm{o}}{T_\mathrm{i}}\right) \end{aligned}`}
        reads={m("lift")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: String.raw`\varrho_\mathrm{o},\ \varrho_\mathrm{i}`, meaning: s("rho_oi"), unit: "kg/m³" },
          { tex: String.raw`T_\mathrm{o},\ T_\mathrm{i}`, meaning: s("T_oi"), unit: "K" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`T_\mathrm{i} = \frac{T_\mathrm{o}}{1 - \dfrac{m_\mathrm{L}}{\varrho_\mathrm{o} V}}`}
        reads={m("needed")}
        symbols={[{ tex: String.raw`m_\mathrm{L}`, meaning: s("mL"), unit: "kg" }]}
      />
      <p>{m("weather")}</p>
    </>
  );
}

/** The air higher up. */
function HeightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.balloon.model.${key}`);
  const s = (key: string) => t(`experiments.balloon.symbols.${key}`);
  return (
    <>
      <p>{m("height_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T_\mathrm{o}(h) &= T_0 - L\,h \\ p(h) &= p_0\left(1 - \frac{L\,h}{T_0}\right)^{\frac{g M}{R L}} \end{aligned}`}
        reads={m("air")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "T_0", meaning: s("T0"), unit: "K" },
          { tex: "L", meaning: s("L"), unit: "K/m" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("height_numbers")}</p>
    </>
  );
}

/** Where to read on: a floating thing that finds no height, and the air's cooling with height. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["diver", "to_diver"],
    ["mountain", "to_mountain"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.balloon.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function BalloonModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.balloon.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LiftEquations />
      <HeightEquations />
      <p>{m("helium")}</p>
      <Neighbours />
    </>
  );
}

export function BalloonComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.balloon.computed.${key}`);
  const s = (key: string) => t(`experiments.balloon.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`V\big(\varrho_\mathrm{o}(h^*) - \varrho_\mathrm{i}(h^*)\big) = m_\mathrm{L}`}
        reads={c("ceiling")}
        symbols={[
          { tex: "h^*", meaning: s("hstar"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: String.raw`\varrho_\mathrm{o},\ \varrho_\mathrm{i}`, meaning: s("rho_oi"), unit: "kg/m³" },
          { tex: String.raw`m_\mathrm{L}`, meaning: s("mL"), unit: "kg" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BalloonTrick({ start }: { start: Balloon | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.balloon.sweet.${key}`);
  const s = (key: string) => t(`experiments.balloon.symbols.${key}`);
  return (
    <>
      <p>{w("weight")}</p>
      <p>{w("skin")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures({ ...start, inside_c: TRICK_C })} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.balloon.trick.caption")}
          </figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\Delta p = (\varrho_\mathrm{o} - \varrho_\mathrm{i})\,g\,z`}
        reads={w("push")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\varrho_\mathrm{o},\ \varrho_\mathrm{i}`, meaning: s("rho_oi"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
    </>
  );
}
