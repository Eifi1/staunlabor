/**
 * The text below the play of the stars that were too faint: `ExpandingspaceModel`, `ExpandingspaceComputed`,
 * `ExpandingspaceTrick`.
 *
 * Apart from `expandingspace-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `expandingspace-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { GrowthChart } from "./expandingspace-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.expandingspace.${part}.${key}`);
}

function useSymbols() {
  const s = useWords("symbols");
  return {
    z: { tex: "z", meaning: s("z") },
    matter: { tex: String.raw`\Omega_m`, meaning: s("matter") },
    dark: { tex: String.raw`\Omega_\Lambda`, meaning: s("dark") },
    curvature: { tex: String.raw`\Omega_k`, meaning: s("curvature") },
    rate: { tex: "E", meaning: s("rate") },
    distance: { tex: "D", meaning: s("distance"), unit: "Mpc" },
    hubble: { tex: "H_0", meaning: s("hubble"), unit: "km/s/Mpc" },
    s,
  };
}

export function ExpandingspaceModel() {
  const m = useWords("model");
  const { z, matter, dark, curvature, rate, distance, hubble, s } = useSymbols();
  return (
    <>
      <p>{m("lamp")}</p>
      <Equation
        tex={String.raw`1 + z = \frac{1}{a}`}
        reads={m("redshift")}
        symbols={[z, { tex: "a", meaning: s("size") }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} E^2 &= \Omega_m (1+z)^3 \\ &\quad + \Omega_k (1+z)^2 + \Omega_\Lambda \\ \Omega_k &= 1 - \Omega_m - \Omega_\Lambda \end{aligned}`}
        reads={m("rate")}
        symbols={[rate, z, matter, curvature, dark]}
      />
      <Equation
        tex={String.raw`\begin{aligned} D &= \frac{c}{H_0}\,(1+z)\; S(w) \\ w &= \int_0^z \frac{dz'}{E(z')} \end{aligned}`}
        reads={m("distance")}
        symbols={[
          distance,
          { tex: "c", meaning: s("light_speed"), unit: "km/s" },
          hubble,
          z,
          { tex: "w", meaning: s("way") },
          { tex: "S", meaning: s("bend") },
          rate,
        ]}
      />
      <Equation
        tex={String.raw`L = \left(\frac{D_0}{D}\right)^{\!2}`}
        reads={m("light")}
        symbols={[
          { tex: "L", meaning: s("light") },
          { tex: "D_0", meaning: s("empty_distance"), unit: "Mpc" },
          distance,
        ]}
      />
      <Equation
        tex={String.raw`q_0 = \frac{\Omega_m}{2} - \Omega_\Lambda`}
        reads={m("slowing")}
        symbols={[{ tex: "q_0", meaning: s("slowing") }, matter, dark]}
      />
      <p>{m("first")}</p>
      <p>{m("doubt")}</p>
      <p>{m("unknown")}</p>
    </>
  );
}

export function ExpandingspaceComputed() {
  const c = useWords("computed");
  const { z, rate, hubble, s } = useSymbols();
  return (
    <>
      <p>{c("points")}</p>
      <Equation
        tex={String.raw`\chi^2 = \min_h \sum_{i,j} r_i\,(C^{-1})_{ij}\,r_j`}
        reads={c("misfit")}
        symbols={[
          { tex: String.raw`\chi^2`, meaning: s("misfit") },
          { tex: "r_i,\\ r_j", meaning: s("misses") },
          { tex: "C", meaning: s("errors") },
          { tex: "h", meaning: s("height") },
        ]}
      />
      <p>{c("allowed")}</p>
      <Equation
        tex={String.raw`t = \frac{1}{H_0} \int_0^z \frac{dz'}{(1+z')\,E(z')}`}
        reads={c("time")}
        symbols={[{ tex: "t", meaning: s("time"), unit: s("gyr") }, hubble, z, rate]}
      />
      <p>{c("integrals")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ExpandingspaceTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("time")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrowthChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.expandingspace.growth.caption")}
        </figcaption>
      </figure>
      <p>{w("far")}</p>
      <p>
        {w("hubble_link")}{" "}
        <TextLink href={exhibitEntry("hubble").path}>{t("experiments.exhibits.hubble.title")}</TextLink>
      </p>
      <p>
        {w("cepheid_link")}{" "}
        <TextLink href={exhibitEntry("cepheid").path}>{t("experiments.exhibits.cepheid.title")}</TextLink>
      </p>
    </>
  );
}
