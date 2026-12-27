/**
 * The text below the storm's play: `HurricaneModel`, `HurricaneComputed`, `HurricaneTrick`.
 *
 * Apart from `hurricane-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `hurricane-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./hurricane-views";
import { figures, way, type Storm } from "./simulate/hurricane";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hurricane.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hurricane.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** What the ring brings along, and what the pressure can give it. */
function SpinEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} M &= r\,v + \tfrac12 f\,r^2 = \tfrac12 f\,R^2 \\ v &= \frac{f}{2}\left(\frac{R^2}{r} - r\right), \quad f = 2\Omega\sin\varphi \end{aligned}`}
        reads={p("model.spin")}
        symbols={[
          symbol("M", "M", "m²/s"),
          symbol("r", "r", "m"),
          symbol("v", "v", "m/s"),
          symbol("f", "f", "1/s"),
          symbol("R", "R", "m"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <p>{p("model.spin_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \tfrac12 v^2 &= \frac{p(R) - p(r)}{\rho} \\ p(r) &= p_0 - \frac{\Delta p}{1 + r/a} \end{aligned}`}
        reads={p("model.given")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("p_0", "p0", "Pa"),
          symbol(String.raw`\Delta p`, "dp", "Pa"),
          symbol("a", "a", "m"),
        ]}
      />
      <p>{p("model.given_numbers")}</p>
    </>
  );
}

/** What the sea takes off the turning, and what it can keep going. */
function SeaEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}M}{\mathrm{d}t} = -\frac{C_D}{\delta}\,V\,r\,v`}
        reads={p("model.friction")}
        symbols={[
          symbol("C_D", "CD"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol("V", "V", "m/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.friction_numbers")}</p>
      <p>{p("model.sea_intro")}</p>
      <Equation
        tex={String.raw`v_p^2 = \frac{C_k}{C_D}\,\frac{T_s - T_o}{T_o}\,\Delta k`}
        reads={p("model.bound")}
        symbols={[
          symbol("v_p", "vp", "m/s"),
          symbol("C_k", "Ck"),
          symbol("T_s", "Ts", "K"),
          symbol("T_o", "To", "K"),
          symbol(String.raw`\Delta k`, "dk", "J/kg"),
        ]}
      />
      <p>{p("model.bound_numbers")}</p>
    </>
  );
}

export function HurricaneModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <SpinEquations />
      <SeaEquations />
      <p>{p("model.equator")}</p>
      <p>{p("model.more")}</p>
      <Linked text={p("model.link_lows")} exhibit="lows" />
      <Linked text={p("model.link_tornado")} exhibit="tornado" />
    </>
  );
}

export function HurricaneComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot r &= u, \qquad \dot\theta = \frac{v}{r} \\ \dot u &= \frac{v^2}{r} + f\,v - \frac{1}{\rho}\frac{\partial p}{\partial r} - K V u \\ \dot v &= -\frac{u\,v}{r} - f\,u - K V v \\ K &= \frac{C_D}{\delta}, \quad V = \sqrt{u^2 + v^2} \end{aligned}`}
        reads={p("computed.equation")}
        symbols={[
          symbol("r", "r", "m"),
          symbol("u", "u", "m/s"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol("f", "f", "1/s"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("K", "K", "1/m"),
          symbol("V", "V", "m/s"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HurricaneTrick({ storm }: { storm: Storm | null }) {
  const { p } = useWords();
  const f = useMemo(() => (storm ? figures(storm, way(storm)) : null), [storm]);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {storm && f && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView storm={storm} f={f} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
