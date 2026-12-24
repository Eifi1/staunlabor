/**
 * The text below the play of "The wall that feels only the depth": `DamModel`,
 * `DamComputed`, `DamTrick`.
 *
 * `dam-page.tsx` holds the state and the play, `dam-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TwoLakes } from "./dam-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.dam.${part}.${key}`);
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
    F: { tex: "F", meaning: s("F"), unit: "N/m" },
    W: { tex: "W", meaning: s("W"), unit: "N/m" },
    U: { tex: "U", meaning: s("U"), unit: "N/m" },
    H: { tex: "H", meaning: s("H"), unit: "m" },
    h: { tex: "h", meaning: s("h"), unit: "m" },
    b: { tex: "b", meaning: s("b"), unit: "m" },
    c: { tex: "c", meaning: s("c"), unit: "m" },
    u: { tex: "u", meaning: s("u") },
    mu: { tex: String.raw`\mu`, meaning: s("mu") },
    s_: { tex: "s", meaning: s("s") },
    rho: { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
    g: { tex: "g", meaning: s("g"), unit: "m/s²" },
  };
}

/** What pushes, and what holds against it. */
function ForceEquations() {
  const m = useWords("model");
  const { s, F, W, U, H, h, b, c, u, rho, g } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`p = \rho g\,y, \qquad F = \tfrac{1}{2}\,\rho g\,h^2`}
        reads={m("push")}
        symbols={[{ tex: "p", meaning: s("p"), unit: "Pa" }, rho, g, { tex: "y", meaning: s("y"), unit: "m" }, F, h]}
      />
      <Linked text={m("push_numbers")} exhibit="vessel" />
      <Equation
        tex={String.raw`\begin{aligned} W &= \rho_\text{B}\,g\,H\,\tfrac{b + c}{2} \\ U &= \tfrac{1}{2}\,u\,\rho g\,h\,b \end{aligned}`}
        reads={m("weight")}
        symbols={[W, { tex: String.raw`\rho_\text{B}`, meaning: s("rhoB"), unit: "kg/m³" }, H, b, c, U, u, rho, g, h]}
      />
      <p>{m("weight_numbers")}</p>
    </>
  );
}

/** Sliding, tipping, and the foot it takes. */
function HoldEquations() {
  const m = useWords("model");
  const { s, F, W, U, h, b, u, mu, s_ } = useSymbols();
  return (
    <>
      <Equation tex={String.raw`F \le \mu\,(W - U)`} reads={m("slide")} symbols={[F, mu, W, U]} />
      <Equation
        tex={String.raw`x = \frac{W\,x_W + \tfrac{1}{3}F\,h - \tfrac{1}{3}U\,b}{W - U} \le \tfrac{2}{3}\,b`}
        reads={m("tip")}
        symbols={[{ tex: "x", meaning: s("x"), unit: "m" }, { tex: "x_W", meaning: s("xW"), unit: "m" }, W, F, h, U, b]}
      />
      <Equation
        tex={String.raw`\frac{b}{h} \ge \frac{1}{\sqrt{s - u}}, \qquad \frac{b}{h} \ge \frac{1}{\mu\,(s - u)}`}
        reads={m("foot")}
        symbols={[b, h, s_, u, mu]}
      />
      <p>{m("foot_numbers")}</p>
      <p>{m("manual")}</p>
    </>
  );
}

export function DamModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ForceEquations />
      <HoldEquations />
      <p>{m("dixence")}</p>
      <Linked text={m("arch")} exhibit="arch" />
      <Linked text={m("use")} exhibit="reservoir" />
    </>
  );
}

export function DamComputed() {
  const c = useWords("computed");
  const { H, h, b, c: crest, u, mu, s_ } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} (sH - uh)\,b^2 + sHc\,b & \\ \ge sHc^2 + h^3 & \\[0.4em] (sH - uh)\,b &\ge \frac{h^2}{\mu} - sHc \end{aligned}`}
        reads={c("needed")}
        symbols={[s_, H, u, h, b, crest, mu]}
      />
      <Equation
        tex={String.raw`\begin{aligned} h^2 + \mu u b\,h &= \mu sH\,(b + c) \\ h^3 + 2ub^2\,h &= sH\,(2b^2 + 2bc - c^2) \end{aligned}`}
        reads={c("gives")}
        symbols={[h, mu, u, b, s_, H, crest]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function DamTrick({ push_n }: { push_n: number }) {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TwoLakes push_n={push_n} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.dam.trick.caption")}</figcaption>
      </figure>
      <p>{s("under")}</p>
      <p>{s("bouzey")}</p>
    </>
  );
}
