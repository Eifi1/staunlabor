/**
 * The text below the sunspots' play: `SunspotsModel`, `SunspotsComputed`, `SunspotsTrick`.
 *
 * Apart from `sunspots-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `sunspots-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AboveView } from "./sunspots-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sunspots.${part}.${key}`);
}

/** How fast a latitude turns, and how long that takes for us, who move on meanwhile. */
function TurningEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\omega = A - B\,\sin^2\varphi`}
        reads={m("law")}
        symbols={[
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/d" },
          { tex: "A", meaning: s("A"), unit: "°/d" },
          { tex: "B", meaning: s("B"), unit: "°/d" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("law_numbers")}</p>
      <Equation
        tex={String.raw`T = \frac{360°}{\omega - \omega_\text{E}}`}
        reads={m("seen")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "d" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/d" },
          { tex: String.raw`\omega_\text{E}`, meaning: s("omegaE"), unit: "°/d" },
        ]}
      />
      <p>{m("seen_numbers")}</p>
      <Equation
        tex={String.raw`\Delta\lambda = B\,\sin^2\varphi\;t`}
        reads={m("lag")}
        symbols={[
          { tex: String.raw`\Delta\lambda`, meaning: s("dlambda"), unit: "°" },
          { tex: "B", meaning: s("B"), unit: "°/d" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "d" },
        ]}
      />
      <p>{m("lag_numbers")}</p>
    </>
  );
}

export function SunspotsModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TurningEquations />
      <p>{m("poles")}</p>
      <p>
        {m("magnet")}{" "}
        <TextLink href={exhibitEntry("terrella").path}>{t("experiments.exhibits.terrella.title")}</TextLink>
      </p>
      <p>
        {m("day")} <TextLink href={exhibitEntry("mercury").path}>{t("experiments.exhibits.mercury.title")}</TextLink>
      </p>
    </>
  );
}

export function SunspotsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`t_\text{lap} = \frac{360°}{B\,\sin^2\varphi}`}
        reads={c("lap")}
        symbols={[
          { tex: String.raw`t_\text{lap}`, meaning: s("tlap"), unit: "d" },
          { tex: "B", meaning: s("B"), unit: "°/d" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{c("measured")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SunspotsTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AboveView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`\begin{gathered} x = R\,\cos\varphi\,\sin\lambda \\[0.4em] y = R\,\sin\varphi \end{gathered}`}
        reads={w("place")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: "R", meaning: s("R") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
        ]}
      />
      <p>{w("galileo")}</p>
      <p>{w("uneven")}</p>
    </>
  );
}
