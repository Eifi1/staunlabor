/**
 * The text below the falling capsules: `GravitytunnelModel`, `GravitytunnelComputed`, `GravitytunnelTrick`. The page
 * holds the state and the play, `gravitytunnel-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PullChart } from "./gravitytunnel-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.gravitytunnel.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The pull inside, and the swing it makes of a fall through an evenly dense Earth. */
function SwingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`g(r) = \frac{G\,m(r)}{r^2}`}
        reads={m("pull")}
        symbols={[
          { tex: "g(r)", meaning: s("gr"), unit: "m/s²" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "m(r)", meaning: s("m"), unit: "kg" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\ddot{s} = -\frac{g}{R}\,s`}
        reads={m("swing")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\ddot{s}`, meaning: s("sdd"), unit: "m/s²" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T = \pi\,\sqrt{\frac{R}{g}}`}
        reads={m("time")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
    </>
  );
}

export function GravitytunnelModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("hollow")}</p>
      <SwingEquations />
      <p>{m("satellite")}</p>
      <p>{m("layers")}</p>
      <p>{m("air")}</p>
      <Linked text={m("orbit")} exhibit="orbit" />
      <Linked text={m("core")} exhibit="core" />
    </>
  );
}

export function GravitytunnelComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("shells")}</p>
      <Equation
        tex={String.raw`v^2 = 2\int_r^R g(r')\,\mathrm{d}r'`}
        reads={c("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "g(r')", meaning: s("gr"), unit: "m/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} s = -H\cos\varphi \\ T = 2\int_0^{\pi/2} \frac{H\sin\varphi}{v}\,\mathrm{d}\varphi \end{gathered}`}
        reads={c("phase")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{c("same")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why the length does not matter in the even Earth, and what the layers change: the pull over the way to the middle. */
export function GravitytunnelTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("real")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PullChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
