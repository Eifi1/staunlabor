/**
 * The text below the play of the particles going round: `CyclotronModel`, `CyclotronComputed`, `CyclotronTrick`.
 *
 * Apart from `cyclotron-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cyclotron-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CirclesView } from "./cyclotron-views";
import { exhibitEntry } from "./exhibits";
import type { Machine } from "./simulate/cyclotron";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.cyclotron.${part}.${key}`);
}

/** The same time once round, the push and the energy at a radius. */
function SlowEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`f_0 = \frac{q\,B}{2\pi\,m}`}
        reads={m("beat")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "1/s" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("beat_numbers")}</p>
      <Equation
        tex={String.raw`E_n = E_{n-1} + q\,U \cos\varphi_n`}
        reads={m("push")}
        symbols={[
          { tex: "E_n", meaning: s("En"), unit: "J" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: String.raw`\varphi_n`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`E = \frac{q^2 B^2 r^2}{2\,m}`}
        reads={m("edge")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <p>{m("edge_numbers")}</p>
    </>
  );
}

export function CyclotronModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <SlowEquations />
      <p>{m("fast_intro")}</p>
      <Equation
        tex={String.raw`f = \frac{f_0}{\gamma}, \quad \gamma = 1 + \frac{E}{m\,c^2}`}
        reads={m("fast")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "1/s" },
          { tex: "f_0", meaning: s("f0"), unit: "1/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("large")}</p>
      <p>{m("growing")}</p>
      <p>{m("psi")}</p>
    </>
  );
}

export function CyclotronComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\varphi_{n+1} = \varphi_n + \pi\,\big((1 + \delta)\,\gamma_n - 1\big)`}
        reads={c("slip")}
        symbols={[
          { tex: String.raw`\varphi_n`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: String.raw`\gamma_n`, meaning: s("gamma_n") },
        ]}
      />
      <p>{c("ceiling_intro")}</p>
      <Equation
        tex={String.raw`E_\text{max} = \sqrt{\frac{2\,q\,U\,m\,c^2}{\pi}}`}
        reads={c("ceiling")}
        symbols={[
          { tex: String.raw`E_\text{max}`, meaning: s("Emax"), unit: "J" },
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("tuned")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CyclotronTrick({ machine }: { machine: Machine | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("same")}</p>
      {machine && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CirclesView machine={machine} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.cyclotron.circles.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("limit")}</p>
      <p>
        {w("beam_link")} <TextLink href={exhibitEntry("beam").path}>{t("experiments.exhibits.beam.title")}</TextLink>
      </p>
    </>
  );
}
