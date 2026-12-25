/**
 * The text below the play of "More grain, but no more pressure below": `SiloModel`,
 * `SiloComputed`, `SiloTrick`.
 *
 * `silo-page.tsx` holds the state and the play, `silo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BoxChart, LayersView } from "./silo-views";
import type { Silo } from "./simulate/silo";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.silo.${part}.${key}`);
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

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    p: { tex: "p", meaning: s("p"), unit: "Pa" },
    x: { tex: "x", meaning: s("x"), unit: "m" },
    rho: { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    g: { tex: "g", meaning: s("g"), unit: "m/s²" },
    f: { tex: "f", meaning: s("f") },
    k: { tex: "k", meaning: s("k") },
    D: { tex: "D", meaning: s("D"), unit: "m" },
    reach: { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
    h: { tex: "h", meaning: s("h"), unit: "m" },
  };
}

/** One layer's balance and the pressure that follows from it. */
function PressureEquations() {
  const m = useWords("model");
  const { p, x, rho, g, f, k, D, reach } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}p}{\mathrm{d}x} = \rho g - \frac{4 f k}{D}\,p`}
        reads={m("layer")}
        symbols={[p, x, rho, g, f, k, D]}
      />
      <Equation
        tex={String.raw`\begin{aligned} p &= \rho g\,\lambda\left(1 - e^{-x/\lambda}\right) \\ \lambda &= \frac{D}{4 f k} \end{aligned}`}
        reads={m("solved")}
        symbols={[p, rho, g, reach, x, D, f, k]}
      />
      <p>{m("numbers")}</p>
      <p>{m("wide")}</p>
    </>
  );
}

/** What hangs on the wall, and the steel it takes. */
function WallEquations() {
  const m = useWords("model");
  const { s, rho, g, D, h, reach } = useSymbols();
  const N = { tex: "N", meaning: s("N"), unit: "N/m" };
  const R = { tex: "R", meaning: s("R"), unit: "m" };
  return (
    <>
      <p>{m("wall_intro")}</p>
      <Equation
        tex={String.raw`N = \frac{\rho g D}{4}\left(h - \lambda\left(1 - e^{-h/\lambda}\right)\right)`}
        reads={m("hangs")}
        symbols={[N, rho, g, D, h, reach]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_\text{b} &= \frac{p_\text{s}\,R}{\sigma_\text{y}} \\ t_\text{k} &= \sqrt{\frac{N\,R\,\sqrt{3\,(1 - \nu^2)}}{E}} \end{aligned}`}
        reads={m("steel")}
        symbols={[
          { tex: String.raw`t_\text{b}`, meaning: s("tb"), unit: "m" },
          { tex: String.raw`t_\text{k}`, meaning: s("tk"), unit: "m" },
          { tex: String.raw`p_\text{s}`, meaning: s("ps"), unit: "Pa" },
          R,
          { tex: String.raw`\sigma_\text{y}`, meaning: s("sigma"), unit: "Pa" },
          N,
          { tex: String.raw`\nu`, meaning: s("nu") },
          { tex: "E", meaning: s("E"), unit: "Pa" },
        ]}
      />
      <p>{m("steel_numbers")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function SiloModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PressureEquations />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BoxChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.silo.box.caption")}</figcaption>
      </figure>
      <p>{m("janssen")}</p>
      <WallEquations />
      <p>{m("flowing")}</p>
      <Linked text={m("heap")} exhibit="sandpile" />
      <Linked text={m("runs")} exhibit="hourglass" />
      <Linked text={m("water")} exhibit="dam" />
    </>
  );
}

export function SiloComputed() {
  const c = useWords("computed");
  const { s } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`P = M\left(1 - e^{-m/M}\right), \qquad M = \frac{\rho\,s^3}{4K}`}
        reads={c("box")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "K", meaning: s("K") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function SiloTrick({ silo }: { silo: Silo }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LayersView silo={silo} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.silo.layers.caption")}</figcaption>
      </figure>
      <p>{s("price")}</p>
      <p>{s("smooth")}</p>
    </>
  );
}
