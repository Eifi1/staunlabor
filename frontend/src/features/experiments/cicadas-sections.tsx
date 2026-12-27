/**
 * The text below the cicadas' play: `CicadasModel`, `CicadasComputed`, `CicadasTrick`.
 *
 * Apart from `cicadas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cicadas-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.cicadas.${part}.${key}`);
}

const LCM = String.raw`\operatorname{lcm}`;

export function CicadasModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`T = \operatorname{lcm}(n, m) = \frac{n\,m}{g}`}
        reads={m("meet")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "a" },
          { tex: LCM, meaning: s("lcm") },
          { tex: "n", meaning: s("n"), unit: "a" },
          { tex: "m", meaning: s("m"), unit: "a" },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("broods")}</p>
      <Equation
        tex={String.raw`p = \begin{cases} \dfrac{g}{m} & s \bmod g = 0 \\ 0 & s \bmod g \neq 0 \end{cases}`}
        reads={m("share")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "g", meaning: s("g") },
          { tex: "m", meaning: s("m"), unit: "a" },
          { tex: "s", meaning: s("s"), unit: "a" },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <p>{m("start")}</p>
      <p>{m("average")}</p>
      <p>{m("many")}</p>
      <Equation
        tex={String.raw`f = \frac{E}{N}`}
        reads={m("satiated")}
        symbols={[
          { tex: "f", meaning: s("f") },
          { tex: "E", meaning: s("E") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("guesses")}</p>
      <p>{m("doubts")}</p>
      <p>
        {m("primes")} <TextLink href={exhibitEntry("primes").path}>{t("experiments.exhibits.primes.title")}</TextLink>
      </p>
    </>
  );
}

export function CicadasComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\bar p = \frac{1}{g} \cdot \frac{g}{m} = \frac{1}{m}`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\bar p`, meaning: s("mean") },
          { tex: "g", meaning: s("g") },
          { tex: "m", meaning: s("m"), unit: "a" },
        ]}
      />
      <p>{c("lineup")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CicadasTrick() {
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("why")}</p>
      <Equation
        tex={String.raw`g = 1 \;\Rightarrow\; T = n\,m`}
        reads={w("product")}
        symbols={[
          { tex: "g", meaning: s("g") },
          { tex: "T", meaning: s("T"), unit: "a" },
          { tex: "n", meaning: s("n"), unit: "a" },
          { tex: "m", meaning: s("m"), unit: "a" },
        ]}
      />
      <p>{w("which")}</p>
      <p>{w("answer")}</p>
    </>
  );
}
