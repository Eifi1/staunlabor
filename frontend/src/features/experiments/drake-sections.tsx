/**
 * The text below the play of how many are calling out there: `DrakeModel`, `DrakeComputed`, `DrakeTrick`.
 *
 * Apart from `drake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `drake-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpanView } from "./drake-views";
import { exhibitEntry } from "./exhibits";
import { odds } from "./simulate/drake";

/** One part of the page's words. */
function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.drake.${part}.${key}`);
}

export function DrakeModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`N = R_*\, f_\mathrm{p}\, n_\mathrm{e}\, f_\mathrm{l}\, f_\mathrm{i}\, f_\mathrm{c}\, L`}
        reads={m("product")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "R_*", meaning: s("R"), unit: "1/a" },
          { tex: String.raw`f_\mathrm{p}`, meaning: s("fp") },
          { tex: String.raw`n_\mathrm{e}`, meaning: s("ne") },
          { tex: String.raw`f_\mathrm{l}`, meaning: s("fl") },
          { tex: String.raw`f_\mathrm{i}`, meaning: s("fi") },
          { tex: String.raw`f_\mathrm{c}`, meaning: s("fc") },
          { tex: "L", meaning: s("L"), unit: "a" },
        ]}
      />
      <p>{m("known")}</p>
      <p>{m("ranges")}</p>
      <Equation
        tex={String.raw`f_\mathrm{l} = 1 - \mathrm{e}^{-r}, \quad r = 10^{\sigma z}`}
        reads={m("life")}
        symbols={[
          { tex: String.raw`f_\mathrm{l}`, meaning: s("fl") },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{m("answer")}</p>
      <p>{m("limits")}</p>
      <p>
        {m("transit_link")}{" "}
        <TextLink href={exhibitEntry("transit").path}>{t("experiments.exhibits.transit.title")}</TextLink>
      </p>
    </>
  );
}

export function DrakeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \lg N ={}& \lg R_* + \lg f_\mathrm{p} + \lg n_\mathrm{e} \\ &+ \lg f_\mathrm{l} + \lg f_\mathrm{i} \\ &+ \lg f_\mathrm{c} + \lg L \end{aligned}`}
        reads={c("sum")}
        symbols={[
          { tex: String.raw`\lg`, meaning: s("lg") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`R_*, \dots, L`, meaning: s("factors") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} P(N < 1) = \\ \int F(-\lg f_\mathrm{l}(z))\, \frac{\mathrm{e}^{-z^2/2}}{\sqrt{2\pi}}\, \mathrm{d}z \end{gathered}`}
        reads={c("chance")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "F", meaning: s("F") },
          { tex: String.raw`f_\mathrm{l}`, meaning: s("fl") },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{c("draws")}</p>
      <p>{c("difference")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: three spans of N on one scale, the draws' at the preprint's spread. */
export function DrakeTrick({ spread }: { spread: number | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const shown = useMemo(() => (spread === null ? null : odds(spread)), [spread]);
  return (
    <>
      <p>{w("trick")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SpanView odds={shown} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.drake.spans.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("mean")}</p>
    </>
  );
}
