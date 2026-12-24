/**
 * The text below the hammer's play: `HammerModel`, `HammerComputed`, `HammerTrick`.
 *
 * Apart from `hammer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `hammer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./hammer-views";
import type { Setup } from "./simulate/hammer";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hammer.${part}.${key}`);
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

export function HammerModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const e = { tex: "e", meaning: s("e") };
  const v = { tex: "v", meaning: s("v"), unit: "m/s" };
  const r = { tex: "r", meaning: s("r") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v_\text{s} = e\,v`}
        reads={m("bounce")}
        symbols={[{ tex: String.raw`v_\text{s}`, meaning: s("vs"), unit: "m/s" }, e, v]}
      />
      <p>{m("bounce_numbers")}</p>
      <Equation
        tex={String.raw`u = e\,(1 - r)\,v - r\,v`}
        reads={m("landing")}
        symbols={[{ tex: "u", meaning: s("u"), unit: "m/s" }, e, r, v]}
      />
      <Equation
        tex={String.raw`r_0 = \frac{e}{1 + e}`}
        reads={m("quiet")}
        symbols={[{ tex: "r_0", meaning: s("r0") }, e]}
      />
      <p>{m("quiet_numbers")}</p>
      <p>{m("second")}</p>
      <Equation
        tex={String.raw`J = M\,(v + u)`}
        reads={m("impulse")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "N·s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          v,
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <p>{m("impulse_numbers")}</p>
      <p>{m("measured")}</p>
      <p>{m("space")}</p>
      <Linked text={m("ball")} exhibit="bounce" />
      <Linked text={m("grip")} exhibit="sweetspot" />
    </>
  );
}

export function HammerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const x = { tex: "x", meaning: s("x"), unit: "m" };
  const k = { tex: "k", meaning: s("k"), unit: "N/m" };
  return (
    <>
      <p>{c("face")}</p>
      <Equation
        tex={String.raw`F = \begin{cases} k\,x & \text{(1)} \\ \dfrac{k}{e^2}\,(x - x_\text{r}) & \text{(2)} \end{cases}`}
        reads={c("spring")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          k,
          x,
          { tex: "e", meaning: s("e") },
          { tex: String.raw`x_\text{r}`, meaning: s("xr"), unit: "m" },
        ]}
      />
      <p>{c("stiffness")}</p>
      <Equation
        tex={String.raw`x = \frac{v}{\omega}\,\sin\omega t, \quad \omega = \sqrt{\frac{k}{(1 - r)\,M}}`}
        reads={c("swing")}
        symbols={[
          x,
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          k,
          { tex: "r", meaning: s("r") },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`v\,t - x(t) = s`}
        reads={c("landing")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          x,
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function HammerTrick({ start }: { start: Setup | null }) {
  const p = useWords("sweet");
  return (
    <>
      <p>{p("late")}</p>
      <p>{p("cancel")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShareChart late={start} early={{ ...start, face: "rubber", gap_m: 0.002 }} />
          <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
        </figure>
      )}
      <p>{p("early")}</p>
      <p>{p("price")}</p>
    </>
  );
}
