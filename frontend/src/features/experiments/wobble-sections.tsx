/**
 * The text below the play of "The star that trembles": `WobbleModel`,
 * `WobbleComputed`, `WobbleTrick`.
 *
 * `wobble-page.tsx` holds the state and the play, `wobble-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { INSTRUMENTS, world } from "./simulate/wobble";
import { TrialChart } from "./wobble-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.wobble.model.${key}`),
    c: (key: string) => t(`experiments.wobble.computed.${key}`),
    s: (key: string) => t(`experiments.wobble.symbols.${key}`),
  };
}

/** The star of the trick's chart: 51 Pegasi, measured as in 1995. */
const PEGASI = world("pegasi", INSTRUMENTS.elodie);

/** Two bodies round one middle, and what the light tells of it. */
function PairEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} M\,r_* = m\,r_p \\ M\,v_* = m\,v_p \end{gathered}`}
        reads={m("centre")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "r_*, r_p", meaning: s("r"), unit: "km" },
          { tex: "v_*, v_p", meaning: s("speeds"), unit: "m/s" },
        ]}
      />
      <p>{m("centre_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\Delta\lambda}{\lambda} = \frac{v}{c}`}
        reads={m("doppler")}
        symbols={[
          { tex: String.raw`\Delta\lambda`, meaning: s("shift"), unit: "nm" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("doppler_numbers")}</p>
    </>
  );
}

/** How fast the star goes, how its speed runs over a year, and the least mass. */
function SpeedEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} K = \sqrt[3]{\frac{2\pi G}{P}}\;&\frac{m\,\sin i}{(M + m)^{2/3}} \\ \cdot\;&\frac{1}{\sqrt{1 - e^2}} \end{aligned}`}
        reads={m("speed")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "m/s" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <Equation
        tex={String.raw`v = K\,\bigl(\cos(\nu + \omega) + e\,\cos\omega\bigr)`}
        reads={m("curve")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "K", meaning: s("K"), unit: "m/s" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("curve_numbers")}</p>
      <Equation
        tex={String.raw`m\,\sin i \approx K\,\sqrt[3]{\frac{P\,M^2}{2\pi G}}`}
        reads={m("least")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "i", meaning: s("i"), unit: "°" },
          { tex: "K", meaning: s("K"), unit: "m/s" },
          { tex: "P", meaning: s("P"), unit: "s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
        ]}
      />
      <p>{m("least_numbers")}</p>
    </>
  );
}

export function WobbleModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <PairEquations />
      <SpeedEquations />
      <p>{m("nights")}</p>
      <p>{m("more")}</p>
      <p>
        {m("transit")}{" "}
        <TextLink href={exhibitEntry("transit").path}>{t("experiments.exhibits.transit.title")}</TextLink>
      </p>
      <p>
        {m("doppler_link")}{" "}
        <TextLink href={exhibitEntry("doppler").path}>{t("experiments.exhibits.doppler.title")}</TextLink>
      </p>
    </>
  );
}

export function WobbleComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{2\pi t}{P} = E - e\,\sin E \\ \tan\frac{\nu}{2} = \sqrt{\frac{1 + e}{1 - e}}\;\tan\frac{E}{2} \end{gathered}`}
        reads={c("kepler")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "P", meaning: s("P"), unit: "d" },
          { tex: "E", meaning: s("E") },
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`v \approx c_0 + A\,\cos\frac{2\pi t}{P'} + B\,\sin\frac{2\pi t}{P'}`}
        reads={c("wave")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c_0", meaning: s("c0"), unit: "m/s" },
          { tex: "A, B", meaning: s("AB"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "P'", meaning: s("trial"), unit: "d" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z = \tfrac{1}{2}\left(\chi_0^2 - \chi^2\right) \\ p \le n\,e^{-z} \end{gathered}`}
        reads={c("chance")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: String.raw`\chi_0^2, \chi^2`, meaning: s("chi") },
          { tex: "p", meaning: s("p") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WobbleTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.wobble.sweet.trick")}</p>
      <p>{t("experiments.wobble.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrialChart pair={PEGASI} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.wobble.sweet.caption")}</figcaption>
      </figure>
    </>
  );
}
