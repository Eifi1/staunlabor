/**
 * The text below why winter is cold's play: `SeasonsModel`, `SeasonsComputed`, `SeasonsTrick`.
 *
 * Apart from `seasons-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `seasons-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { figures, year, type Place } from "./simulate/seasons";
import { BeamView, DECEMBER_DAY, JUNE_DAY, NEAREST_DAY, UprightChart } from "./seasons-views";

const PHI = { tex: String.raw`\varphi`, unit: "°" };
const DELTA = { tex: String.raw`\delta`, unit: "°" };

/** Where the sun stands: the almanac's longitude and distance, the declination. */
function SunEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.seasons.model.${key}`);
  const s = (key: string) => t(`experiments.seasons.symbols.${key}`);
  return (
    <>
      <p>{m("sun")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= 280.460^\circ + 0.9856474^\circ\,n, \quad g = 357.528^\circ + 0.9856003^\circ\,n, \\ \lambda &= L + 1.915^\circ \sin g + 0.020^\circ \sin 2g, \quad R = 1.00014 - 0.01671\cos g - 0.00014\cos 2g \end{aligned}`}
        reads={m("sun_reads")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "d" },
          { tex: "L", meaning: s("L"), unit: "°" },
          { tex: "g", meaning: s("g"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
          { tex: "R", meaning: s("R"), unit: "au" },
        ]}
      />
      <p>{m("sun_numbers")}</p>
      <p>{m("tilt")}</p>
      <Equation
        tex={String.raw`\sin\delta = \sin\varepsilon\,\sin\lambda`}
        reads={m("tilt_reads")}
        symbols={[
          { ...DELTA, meaning: s("delta") },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
    </>
  );
}

/** The sun over the day: its noon, its path, its rising and setting. */
function DayEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.seasons.model.${key}`);
  const s = (key: string) => t(`experiments.seasons.symbols.${key}`);
  return (
    <>
      <p>{m("noon")}</p>
      <Equation
        tex={String.raw`a_{\max} = 90^\circ - |\varphi - \delta|, \qquad a_{\min} = |\varphi + \delta| - 90^\circ`}
        reads={m("noon_reads")}
        symbols={[
          { tex: String.raw`a_{\max}`, meaning: s("a_max"), unit: "°" },
          { tex: String.raw`a_{\min}`, meaning: s("a_min"), unit: "°" },
          { ...PHI, meaning: s("phi") },
        ]}
      />
      <p>{m("noon_numbers")}</p>
      <p>{m("path")}</p>
      <Equation
        tex={String.raw`\sin a = \sin\varphi\sin\delta + \cos\varphi\cos\delta\cos H, \qquad \tan A_S = \frac{\sin H}{\cos H\,\sin\varphi - \tan\delta\,\cos\varphi}`}
        reads={m("path_reads")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "H", meaning: s("H"), unit: "°" },
          { tex: "A_S", meaning: s("A"), unit: "°" },
        ]}
      />
      <p>{m("day")}</p>
      <Equation
        tex={String.raw`\cos H_0 = \frac{\sin h_0 - \sin\varphi\sin\delta}{\cos\varphi\cos\delta}, \quad h_0 = -0.833^\circ, \qquad T = \frac{2H_0}{15^\circ}\ \text{h}`}
        reads={m("day_reads")}
        symbols={[
          { tex: "H_0", meaning: s("H0"), unit: "°" },
          { tex: "h_0", meaning: s("h0"), unit: "°" },
          { tex: "T", meaning: s("T"), unit: "h" },
        ]}
      />
      <p>{m("day_numbers")}</p>
    </>
  );
}

/** The light: a beam's spread, the noon light, the day's mean. */
function LightEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.seasons.model.${key}`);
  const s = (key: string) => t(`experiments.seasons.symbols.${key}`);
  return (
    <>
      <p>{m("spread")}</p>
      <Equation
        tex={String.raw`F = \frac{1\ \text{m}^2}{\sin a}, \qquad E = S\left(\frac{1\ \text{au}}{R}\right)^{2}\sin a, \quad S = 1361\ \text{W/m}^2`}
        reads={m("spread_reads")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "m²" },
          { tex: "E", meaning: s("E"), unit: "W/m²" },
          { tex: "S", meaning: s("S"), unit: "W/m²" },
        ]}
      />
      <p>{m("light")}</p>
      <Equation
        tex={String.raw`\bar{Q} = \frac{S}{\pi}\left(\frac{1\ \text{au}}{R}\right)^{2}\left[H_c\sin\varphi\sin\delta + \cos\varphi\cos\delta\sin H_c\right], \qquad \cos H_c = -\tan\varphi\,\tan\delta`}
        reads={m("light_reads")}
        symbols={[
          { tex: String.raw`\bar{Q}`, meaning: s("Q"), unit: "W/m²" },
          { tex: "H_c", meaning: s("Hc"), unit: "rad" },
        ]}
      />
      <p>{m("light_numbers")}</p>
    </>
  );
}

export function SeasonsModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.seasons.model.intro")}</p>
      <SunEquations />
      <DayEquations />
      <LightEquations />
    </>
  );
}

export function SeasonsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.seasons.computed.${key}`);
  const s = (key: string) => t(`experiments.seasons.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\lambda(n^*) = k\cdot 90^\circ, \qquad n_m = \frac{n_a + n_b}{2}, \qquad \frac{372\ \text{d}}{2^{60}}`}
        reads={c("bisection")}
        symbols={[
          { tex: "n^*", meaning: s("nstar"), unit: "d" },
          { tex: "n_a, n_b, n_m", meaning: s("nab"), unit: "d" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SeasonsTrick({ place }: { place: Place | null }) {
  const { t } = useTranslation();
  const noon = (day: number) => (place ? figures({ ...place, day }).noon_altitude_deg : null);
  return (
    <>
      <p>{t("experiments.seasons.sweet.trick")}</p>
      <p>{t("experiments.seasons.sweet.numbers")}</p>
      {place && (
        <>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BeamView june={noon(JUNE_DAY)} december={noon(DECEMBER_DAY)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seasons.trick.beam_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <UprightChart
              tilted={year(place.latitude_deg, place.tilt_deg)}
              upright={year(place.latitude_deg, 0)}
              nearest={NEAREST_DAY}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seasons.trick.upright_caption")}
            </figcaption>
          </figure>
        </>
      )}
    </>
  );
}
