/**
 * The text below the play of the page `galaxyspiral`: `GalaxyspiralModel`, `GalaxyspiralComputed`, `GalaxyspiralTrick`. The page holds the
 * state and the play, `galaxyspiral-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { OvalsView } from "./galaxyspiral-views";
import type { Disc } from "./simulate/galaxyspiral";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.galaxyspiral.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["jam", "to_jam"],
    ["darkmatter", "to_darkmatter"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** The symbols several formulas share. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    alpha: { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
    alpha0: { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "°" },
    omega: { tex: String.raw`\Omega`, meaning: s("omega"), unit: "rad/Myr" },
    v: { tex: "v", meaning: s("v"), unit: "kpc/Myr" },
    t: { tex: "t", meaning: s("t"), unit: "Myr" },
    G: { tex: "G", meaning: s("G"), unit: "kpc" },
    e: { tex: "e", meaning: s("e") },
    phi: { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
    psi: { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
    pattern: { tex: String.raw`\Omega_\mathrm{p}`, meaning: s("pattern"), unit: "rad/Myr" },
  };
}

export function GalaxyspiralModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { alpha, alpha0, omega, v, t, G, e, phi, psi, pattern } = useSymbols();
  return (
    <>
      <p>{m("winding")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \cot\alpha = \cot\alpha_0 + \Omega\, t \\ \Omega = v/G \end{gathered}`}
        reads={m("wound")}
        symbols={[alpha, alpha0, omega, t, v, G]}
      />
      <p>{m("numbers")}</p>
      <p>{m("ovals")}</p>
      <Equation
        tex={String.raw`R = G\,\bigl(1 - e \cos 2(\varphi - \psi)\bigr)`}
        reads={m("oval")}
        symbols={[{ tex: "R", meaning: s("R"), unit: "kpc" }, G, e, phi, psi]}
      />
      <p>{m("free")}</p>
      <Equation
        tex={String.raw`\begin{gathered} W = \Omega - \kappa/2 \\ \kappa = \sqrt{2}\,\Omega \end{gathered}`}
        reads={m("slower")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "rad/Myr" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "rad/Myr" },
          omega,
        ]}
      />
      <p>{m("held")}</p>
      <Equation
        tex={String.raw`T = \frac{\pi}{|\Omega - \Omega_\mathrm{p}|}`}
        reads={m("passing")}
        symbols={[{ tex: "T", meaning: s("T"), unit: "Myr" }, omega, pattern]}
      />
      <p>{m("sun")}</p>
      <p>{m("bright")}</p>
      <p>{m("real")}</p>
      <Neighbours />
    </>
  );
}

export function GalaxyspiralComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const { alpha, alpha0, omega, t, G, e, phi, psi } = useSymbols();
  return (
    <>
      <p>{c("stars")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \varphi = \varphi_0 + \Omega\, t \\ \psi = W t - \cot\alpha_0\, \ln G \end{gathered}`}
        reads={c("angles")}
        symbols={[
          phi,
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "rad" },
          omega,
          t,
          psi,
          { tex: "W", meaning: s("W"), unit: "rad/Myr" },
          alpha0,
          G,
        ]}
      />
      <Equation
        tex={String.raw`q = 1 - e\sqrt{1 + 4\cot^2\alpha}`}
        reads={c("closest")}
        symbols={[{ tex: "q", meaning: s("q") }, e, alpha]}
      />
      <p>{c("arm")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GalaxyspiralTrick({ disc }: { disc: Disc | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {disc && (
        <div className="mx-auto w-full max-w-xl">
          <OvalsView disc={disc} />
        </div>
      )}
      <p>{w("ovals")}</p>
      <p>{w("jam")}</p>
      <p>{w("open")}</p>
    </>
  );
}
