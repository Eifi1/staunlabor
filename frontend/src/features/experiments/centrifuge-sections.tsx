/**
 * The text below the play of the page `centrifuge`: `CentrifugeModel`, `CentrifugeComputed`, `CentrifugeTrick`. The page holds the
 * state and the play, `centrifuge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HalfChart } from "./centrifuge-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/centrifuge";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.centrifuge.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["spindryer", "to_spindryer"],
    ["oxygen", "to_oxygen"],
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

export function CentrifugeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("circle")}</p>
      <Equation
        tex={String.raw`\mathrm{RCF} = \frac{\omega^2\,r}{g}`}
        reads={m("pull")}
        symbols={[
          { tex: String.raw`\mathrm{RCF}`, meaning: s("RCF") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("both")}</p>
      <p>{m("cell")}</p>
      <Equation
        tex={String.raw`v = \frac{2}{9}\,\frac{(\rho_c - \rho_p)\,a\,R^2}{\eta\,f}`}
        reads={m("stokes")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\rho_c`, meaning: s("rhoc"), unit: "kg/m³" },
          { tex: String.raw`\rho_p`, meaning: s("rhop"), unit: "kg/m³" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <p>{m("clump")}</p>
      <p>{m("crowd")}</p>
      <Equation
        tex={String.raw`w = v\,(1 - \varphi)^{n}`}
        reads={m("slowed")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("rack_test")}</p>
      <Neighbours />
    </>
  );
}

export function CentrifugeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("pile")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = v\,(1 - \varphi)^{n-1}\,\bigl((n + 1)\,\varphi - 1\bigr) \\[4pt] t = \frac{\varphi_0\,H}{n\,v\,\varphi^2\,(1 - \varphi)^{n-1}} \\[4pt] h = u\,t \end{gathered}`}
        reads={c("edge")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: "n", meaning: s("n") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0") },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{c("path")}</p>
      <p>{c("recipe")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CentrifugeTrick({ start }: { start: Setup }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HalfChart setup={start} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("exchange")}</p>
      <p>{w("speed")}</p>
    </>
  );
}
