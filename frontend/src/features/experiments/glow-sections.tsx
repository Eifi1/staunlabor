/**
 * The text below the play of the glowing body: `GlowModel`, `GlowComputed`, `GlowTrick`.
 *
 * Apart from `glow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `glow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LeadView } from "./glow-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.glow.${part}.${key}`);
}

/** The old account, one portion's price, and Planck's law. */
function LightEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`B_0 = \frac{2\,c\,k\,T}{\lambda^4}`}
        reads={m("old")}
        symbols={[
          { tex: "B_0", meaning: s("B_old"), unit: "W/(m²·sr·m)" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{m("catastrophe")}</p>
      <Equation
        tex={String.raw`x = \frac{h\,c}{\lambda\,k\,T}`}
        reads={m("portion")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "k\\,T", meaning: s("kT"), unit: "J" },
        ]}
      />
      <Equation
        tex={String.raw`B = B_0 \cdot \frac{x}{e^x - 1}`}
        reads={m("planck")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "W/(m²·sr·m)" },
          { tex: "B_0", meaning: s("B_old"), unit: "W/(m²·sr·m)" },
          { tex: "x", meaning: s("x") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("steel")}</p>
    </>
  );
}

/** Where the hill stands, and how much light it is in all. */
function HeatEquations() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\lambda_{\max} = \frac{b}{T}`}
        reads={m("wien")}
        symbols={[
          { tex: String.raw`\lambda_{\max}`, meaning: s("lambda_max"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m·K" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <p>
        {m("you")} <TextLink href={exhibitEntry("thermal").path}>{t("experiments.exhibits.thermal.title")}</TextLink>
      </p>
      <Equation
        tex={String.raw`M = \sigma\,T^4`}
        reads={m("stefan")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "W/m²" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
    </>
  );
}

export function GlowModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <LightEquations />
      <HeatEquations />
      <p>{m("history")}</p>
      <p>{m("measured")}</p>
      <p>{m("stars")}</p>
    </>
  );
}

export function GlowComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("sum")}</p>
      <Equation
        tex={String.raw`Y = \int B\,\bar y\;\mathrm{d}\lambda`}
        reads={c("eye")}
        symbols={[
          { tex: "Y", meaning: s("Y"), unit: "W/(m²·sr)" },
          { tex: "B", meaning: s("B"), unit: "W/(m²·sr·m)" },
          { tex: String.raw`\bar y`, meaning: s("ybar") },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{c("screen")}</p>
      <Equation
        tex={String.raw`K = 683\,\tfrac{\mathrm{lm}}{\mathrm{W}} \cdot \frac{\pi\,Y}{\sigma\,T^4}`}
        reads={c("efficacy")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "lm/W" },
          { tex: "Y", meaning: s("Y"), unit: "W/(m²·sr)" },
          { tex: String.raw`\sigma\,T^4`, meaning: s("M"), unit: "W/m²" },
        ]}
      />
      <p>{c("bulb")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GlowTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LeadView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("quanta")}</p>
    </>
  );
}
