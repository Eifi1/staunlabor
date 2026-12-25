/**
 * The text below the play of "Not how far, but how much rope": `ClimbingropeModel`,
 * `ClimbingropeComputed`, `ClimbingropeTrick`.
 *
 * `climbingrope-page.tsx` holds the state and the play, `climbingrope-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MetresView, RopesChart } from "./climbingrope-views";
import type { Setup } from "./simulate/climbingrope";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.climbingrope.${part}.${key}`);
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
    F: { tex: "F", meaning: s("F"), unit: "N" },
    m: { tex: "m", meaning: s("m"), unit: "kg" },
    g: { tex: "g", meaning: s("g"), unit: "m/s²" },
    M: { tex: "M", meaning: s("M"), unit: "N" },
    L: { tex: "L", meaning: s("L"), unit: "m" },
    h: { tex: "h", meaning: s("h"), unit: "m" },
    x: { tex: "x", meaning: s("x"), unit: "m" },
    v: { tex: "v", meaning: s("v"), unit: "m/s" },
    t: { tex: "t", meaning: s("t"), unit: "s" },
  };
}

/** The energy, the greatest pull that follows from it, and the momentum the rope takes away. */
function PullEquations() {
  const e = useWords("model");
  const { s, F, m, g, M, L, h, x, v, t } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`mg\,(h + x) = \frac{1}{2}\,\frac{M}{L}\,x^2`}
        reads={e("energy")}
        symbols={[m, g, h, x, M, L]}
      />
      <Equation
        tex={String.raw`\begin{aligned} F &= mg + \sqrt{(mg)^2 + 2\,mg\,M\,f} \\ f &= \frac{h}{L} \end{aligned}`}
        reads={e("peak")}
        symbols={[F, m, g, M, { tex: "f", meaning: s("f") }, h, L]}
      />
      <p>{e("numbers")}</p>
      <p>{e("root")}</p>
      <Equation
        tex={String.raw`m\,v = \int_0^T \left(Z - mg\right)\mathrm{d}t`}
        reads={e("momentum")}
        symbols={[m, v, { tex: "T", meaning: s("T"), unit: "s" }, { tex: "Z", meaning: s("Z"), unit: "N" }, g, t]}
      />
      <p>{e("momentum_numbers")}</p>
    </>
  );
}

export function ClimbingropeModel({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const e = useWords("model");
  return (
    <>
      <p>{e("intro")}</p>
      <PullEquations />
      <p>{e("test")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RopesChart setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.climbingrope.ropes.caption")}
        </figcaption>
      </figure>
      <p>{e("static")}</p>
      <p>{e("slow")}</p>
      <p>{e("real")}</p>
      <Linked text={e("bungee")} exhibit="bungee" />
      <Linked text={e("egg")} exhibit="eggcatch" />
    </>
  );
}

export function ClimbingropeComputed() {
  const c = useWords("computed");
  const { s, g, M, L, m, v, t } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x(t) &= \frac{g}{\omega^2}\left(1 - \cos\omega t\right) \\ &\quad + \frac{v}{\omega}\,\sin\omega t \\ \omega &= \sqrt{\frac{M}{m\,L}} \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: "x(t)", meaning: s("xt"), unit: "m" },
          t,
          g,
          v,
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          M,
          m,
          L,
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ClimbingropeTrick({ setup }: { setup: Setup }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MetresView setup={setup} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.climbingrope.metres.caption")}
        </figcaption>
      </figure>
      <p>{s("stretch")}</p>
      <p>{s("deep")}</p>
    </>
  );
}
