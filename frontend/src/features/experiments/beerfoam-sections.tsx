/**
 * The text below the play of foam that falls by the clock: `BeerfoamModel`, `BeerfoamComputed`, `BeerfoamTrick`.
 *
 * Apart from `beerfoam-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `beerfoam-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HalvesChart } from "./beerfoam-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.beerfoam.${part}.${key}`);
}

export function BeerfoamTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HalvesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("end")}</p>
      <p>
        {w("dice")} <TextLink href={exhibitEntry("decay").path}>{t("experiments.exhibits.decay.title")}</TextLink>
      </p>
    </>
  );
}

export function BeerfoamModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const height = { tex: "h", meaning: s("h"), unit: "cm" };
  const time = { tex: "t", meaning: s("t"), unit: "s" };
  const start = { tex: "h_0", meaning: s("h0"), unit: "cm" };
  const half = { tex: "T_{1/2}", meaning: s("half"), unit: "s" };
  const lifetime = { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" };
  return (
    <>
      <p>{m("measured")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}h}{\mathrm{d}t} = -\frac{h}{\tau}`}
        reads={m("share_reads")}
        symbols={[height, time, lifetime]}
      />
      <Equation
        tex={String.raw`\begin{gathered} h = h_0 \cdot 2^{-t/T_{1/2}} \\ T_{1/2} = \tau \ln 2 \end{gathered}`}
        reads={m("halves_reads")}
        symbols={[height, start, time, half, lifetime]}
      />
      <p>{m("line")}</p>
      <Equation
        tex={String.raw`h = h_0\left(1 - \frac{t}{2\,T_{1/2}}\right)`}
        reads={m("line_reads")}
        symbols={[height, start, time, half]}
      />
      <p>{m("causes")}</p>
      <p>{m("soda")}</p>
    </>
  );
}

export function BeerfoamComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`\chi^2 = \sum_{i=1}^{14} \left(\frac{m_i - h(t_i)}{\sigma_i}\right)^2`}
        reads={c("misfit_reads")}
        symbols={[
          { tex: String.raw`\chi^2`, meaning: s("chi") },
          { tex: "m_i", meaning: s("mi"), unit: "cm" },
          { tex: "h(t_i)", meaning: s("hi"), unit: "cm" },
          { tex: String.raw`\sigma_i`, meaning: s("sigma"), unit: "cm" },
        ]}
      />
      <p>{c("results")}</p>
      <p>{c("pattern")}</p>
      <p>{c("other")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
