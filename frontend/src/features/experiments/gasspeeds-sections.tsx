/**
 * The text below the play of how fast air is: `GasspeedsModel`, `GasspeedsComputed`, `GasspeedsTrick`. The page holds the state
 * and the play, `gasspeeds-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GasesChart } from "./gasspeeds-views";

/** The energy and the temperature, the mean speed, the spread, and the way between two collisions. */
function Equations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gasspeeds.model.${key}`);
  const s = (key: string) => t(`experiments.gasspeeds.symbols.${key}`);
  const k = { tex: "k", meaning: s("k"), unit: "J/K" };
  const T = { tex: "T", meaning: s("T"), unit: "K" };
  const mass = { tex: "m", meaning: s("m"), unit: "kg" };
  return (
    <>
      <Equation
        tex={String.raw`\tfrac{1}{2}\,m\,v_{\mathrm q}^2 = \tfrac{3}{2}\,k\,T`}
        reads={m("energy")}
        symbols={[mass, { tex: String.raw`v_{\mathrm q}`, meaning: s("vq"), unit: "m/s" }, k, T]}
      />
      <Equation
        tex={String.raw`\bar v = \sqrt{\frac{8\,k\,T}{\pi\,m}}`}
        reads={m("mean")}
        symbols={[{ tex: String.raw`\bar v`, meaning: s("vbar"), unit: "m/s" }, k, T, mass]}
      />
      <Equation
        tex={String.raw`\begin{gathered} f(v) = \frac{4}{\sqrt{\pi}}\,\frac{v^2}{v_{\mathrm p}^3}\; e^{-v^2/v_{\mathrm p}^2} \\[4pt] v_{\mathrm p} = \sqrt{\frac{2\,k\,T}{m}} \end{gathered}`}
        reads={m("spread")}
        symbols={[
          { tex: "f(v)", meaning: s("f"), unit: "s/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`v_{\mathrm p}`, meaning: s("vp"), unit: "m/s" },
          k,
          T,
          mass,
        ]}
      />
      <Equation
        tex={String.raw`\ell = \frac{k\,T}{\sqrt 2\,\pi\,d^2\,p}`}
        reads={m("path")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          k,
          T,
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
    </>
  );
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["brownian", "to_brownian"],
    ["airless", "to_airless"],
    ["maxwelldemon", "to_maxwelldemon"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.gasspeeds.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function GasspeedsModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.gasspeeds.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equations />
      <p>{m("sound")}</p>
      <p>{m("measured")}</p>
      <Neighbours />
    </>
  );
}

export function GasspeedsComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.gasspeeds.computed.${key}`);
  return (
    <>
      <p>{c("balls")}</p>
      <p>{c("steps")}</p>
      <p>{c("units")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GasspeedsTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.gasspeeds.sweet.${key}`);
  return (
    <>
      <p>{w("mix")}</p>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GasesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("light")}</p>
    </>
  );
}
