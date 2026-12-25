/**
 * The text below the stone dome's play: `DomeModel`, `DomeComputed`, `DomeTrick`. The page holds the state and the
 * play, `dome-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./dome-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The balance down the slope, the balance across the shell, and where the ring's push turns into a pull. */
function RingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dome.model.${key}`);
  const s = (key: string) => t(`experiments.dome.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`N = \frac{W}{2\pi\, a \sin^2\varphi}`}
        reads={m("slope")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "N/m" },
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`H = N - \varrho\, g\, t\, a \cos\varphi`}
        reads={m("ring")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "N/m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "t", meaning: s("t"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\cos^2\varphi + \cos\varphi = 1 \;\Rightarrow\; \varphi = 51.8^\circ`}
        reads={m("change")}
        symbols={[{ tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" }]}
      />
    </>
  );
}

/** How hard the foot is pulled, and what iron would have to hold. */
function PullEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dome.model.${key}`);
  const s = (key: string) => t(`experiments.dome.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\sigma = \frac{H}{t} = \varrho\, g\, a`}
        reads={m("foot")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "H", meaning: s("H"), unit: "N/m" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`R = N \cos\varphi \; a \sin\varphi`}
        reads={m("outward")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "N" },
          { tex: "N", meaning: s("N"), unit: "N/m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
    </>
  );
}

/** Where to read on: the arch, whose stones have no rings to hold them. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["arch", "to_arch"],
    ["truss", "to_truss"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.dome.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function DomeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dome.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <RingEquations />
      <p>{m("pull")}</p>
      <PullEquations />
      <p>{m("cracked")}</p>
      <p>{m("pantheon")}</p>
      <Neighbours />
    </>
  );
}

export function DomeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dome.computed.${key}`);
  const s = (key: string) => t(`experiments.dome.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} W = 2\pi \varrho\, g\, a^2 \big[& t_0 \cos\varphi_0 - t \cos\varphi \\ &+ \beta\,(\sin\varphi - \sin\varphi_0)\big] \end{aligned}`}
        reads={c("weight")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "N" },
          { tex: String.raw`t_0`, meaning: s("t0"), unit: "m" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "m/rad" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DomeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.dome.sweet.lean")}</p>
      <p>{t("experiments.dome.sweet.steep")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.dome.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.dome.sweet.thick")}</p>
    </>
  );
}
