/**
 * The text below the play of the telescope that looks into the past: `LookbackModel`, `LookbackComputed`, `LookbackTrick`.
 *
 * Apart from `lookback-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `lookback-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { HorizonChart } from "./lookback-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.lookback.${part}.${key}`);
}

function useSymbols() {
  const s = useWords("symbols");
  const years = s("years");
  const lightYears = s("light_years");
  return {
    time: { tex: "t", meaning: s("time"), unit: years },
    distance: { tex: "D", meaning: s("distance"), unit: lightYears },
    speed: { tex: "c", meaning: s("speed"), unit: s("speed_unit") },
    size: { tex: "a", meaning: s("size") },
    redshift: { tex: "z", meaning: s("redshift") },
    hubble: { tex: "H_0", meaning: s("hubble"), unit: "km/s/Mpc" },
    growth: { tex: "E", meaning: s("growth") },
    light: { tex: String.raw`\ell`, meaning: s("light"), unit: lightYears },
    rate: { tex: "H", meaning: s("rate"), unit: "km/s/Mpc" },
    s,
  };
}

export function LookbackModel() {
  const m = useWords("model");
  const { time, distance, speed, size, redshift, hubble, growth, light, rate, s } = useSymbols();
  return (
    <>
      <p>{m("near")}</p>
      <Equation
        tex={String.raw`t = \frac{d}{c}`}
        reads={m("division")}
        symbols={[time, { tex: "d", meaning: s("near"), unit: s("light_years") }, speed]}
      />
      <p>{m("space")}</p>
      <Equation
        tex={String.raw`1 + z = \frac{1}{a_1}`}
        reads={m("stretch")}
        symbols={[redshift, { tex: "a_1", meaning: s("start") }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t &= \frac{1}{H_0} \int_{a_1}^{1} \frac{\mathrm{d}a}{a\,E} \\ D &= \frac{c}{H_0} \int_{a_1}^{1} \frac{\mathrm{d}a}{a^2\,E} \end{aligned}`}
        reads={m("both")}
        symbols={[time, distance, speed, hubble, size, { tex: "a_1", meaning: s("start") }, growth]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}\ell}{\mathrm{d}t} = H\,\ell - c`}
        reads={m("way")}
        symbols={[light, time, rate, speed]}
      />
      <p>{m("earth")}</p>
      <p>{m("now")}</p>
    </>
  );
}

export function LookbackComputed() {
  const c = useWords("computed");
  const { size, growth, s } = useSymbols();
  return (
    <>
      <p>{c("distances")}</p>
      <Equation
        tex={String.raw`E = \sqrt{\frac{\Omega_r}{a^4} + \frac{\Omega_m}{a^3} + \Omega_\Lambda}`}
        reads={c("growth")}
        symbols={[
          growth,
          size,
          { tex: String.raw`\Omega_r`, meaning: s("radiation") },
          { tex: String.raw`\Omega_m`, meaning: s("matter") },
          { tex: String.raw`\Omega_\Lambda`, meaning: s("dark") },
        ]}
      />
      <p>{c("integrals")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The standing exhibits this one leans on. */
const LINKS = ["romer", "cosmicglow", "hubble"] as const;

export function LookbackTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("farther")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HorizonChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.lookback.far.caption")}</figcaption>
      </figure>
      <p>{w("upstream")}</p>
      <p>{w("mirror")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {w(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
