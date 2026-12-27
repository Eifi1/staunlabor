/**
 * The text below the play of the oldest light: `CosmicglowModel`, `CosmicglowComputed`, `CosmicglowTrick`.
 *
 * Apart from `cosmicglow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cosmicglow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.cosmicglow.${part}.${key}`);
}

/** A sentence that leads to a neighbour, and the way there. */
function Neighbour({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function CosmicglowModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\lambda = s\,\lambda_1`}
        reads={m("waves")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: String.raw`\lambda_1`, meaning: s("lambda1"), unit: "m" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <Equation
        tex={String.raw`B = \frac{2hc^2}{\lambda^5}\,\frac{1}{e^{hc/(\lambda k T)} - 1}`}
        reads={m("planck")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "W/(m²·sr·m)" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
        ]}
      />
      <Neighbour says={m("glow_link")} to="glow" />
      <Equation
        tex={String.raw`T = \frac{T_1}{s}`}
        reads={m("cooling")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "T_1", meaning: s("T1"), unit: "K" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("peak")}</p>
      <Equation
        tex={String.raw`n = 16\pi\,\zeta(3)\left(\frac{kT}{hc}\right)^3`}
        reads={m("photons")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/m³" },
          { tex: String.raw`\zeta(3)`, meaning: s("zeta") },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("cloud")}</p>
      <p>{m("found")}</p>
      <Neighbour says={m("hubble_link")} to="hubble" />
    </>
  );
}

export function CosmicglowComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("age")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t = \int_0^a \frac{da'}{a'\,H(a')} \\ H = H_0\sqrt{\frac{\Omega_\mathrm{r}}{a^4} + \frac{\Omega_\mathrm{m}}{a^3} + \Omega_\Lambda} \end{gathered}`}
        reads={c("integral")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a", meaning: s("a") },
          { tex: "H", meaning: s("H"), unit: "1/s" },
          { tex: "H_0", meaning: s("H0"), unit: "1/s" },
          { tex: String.raw`\Omega_\mathrm{r}`, meaning: s("Or") },
          { tex: String.raw`\Omega_\mathrm{m}`, meaning: s("Om") },
          { tex: String.raw`\Omega_\Lambda`, meaning: s("OL") },
        ]}
      />
      <p>{c("shares")}</p>
      <p>{c("drawing")}</p>
      <p>{c("points")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CosmicglowTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("everywhere")}</p>
      <p>{w("dark")}</p>
      <p>{w("room")}</p>
      <p>{w("snow")}</p>
      <Neighbour says={w("night_link")} to="nightdark" />
    </>
  );
}
