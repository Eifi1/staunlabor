/**
 * The text below the play of the hat that never repeats: `HattileModel`, `HattileComputed`, `HattileTrick`.
 *
 * Apart from `hattile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hattile-views.tsx` the drawing.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry } from "./exhibits";
import { GOOD } from "./hattile-views";
import { MOST_STEPS, fit } from "./simulate/hattile";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.hattile.${part}.${key}`);
}

export function HattileModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("tile")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A = \sqrt{3}\,\bigl(2a^2 + \sqrt{3}\,ab + b^2\bigr) \\ a = 1, \quad b = \sqrt{3}: \quad A = 8\sqrt{3} \end{gathered}`}
        reads={m("area")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
        ]}
      />
      <p>{m("grow")}</p>
      <p>{m("rules")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p_{n+1} &= p_n + s_n \\ s_{n+1} &= 5\,p_n + 6\,s_n \end{aligned}`}
        reads={m("pairs")}
        symbols={[
          { tex: "p_n", meaning: s("p") },
          { tex: "s_n", meaning: s("s") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} x^2 = 7x - 1 \\ x = \frac{7 + 3\sqrt{5}}{2} = \varphi^4 \approx 6.854 \\ \frac{p_n + s_n}{p_n} \to \varphi^4 \end{gathered}`}
        reads={m("limit")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
        ]}
      />
      <p>{m("fraction")}</p>
      <p>{m("proof")}</p>
    </>
  );
}

export function HattileComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\begin{gathered} z = x + y\,\zeta, \qquad \zeta = e^{i\pi/3} \\ \zeta z = -y + (x + y)\,\zeta \\ \bar z = (x + y) - y\,\zeta \end{gathered}`}
        reads={c("turn")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "x, y", meaning: s("xy") },
          { tex: String.raw`\zeta`, meaning: s("zeta") },
          { tex: String.raw`\bar z`, meaning: s("zbar") },
        ]}
      />
      <p>{c("parts")}</p>
      <p>{c("foil")}</p>
      <Equation
        tex={String.raw`q = \frac{T}{N}`}
        reads={c("share")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "T", meaning: s("T") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

/** How much of the foil fits at the good places, over how far they are, on the largest floor. */
function TrickChart() {
  const locale = useLocale();
  const hue = useChartHue();
  const k = useWords("trick");
  const rows = useMemo(
    () =>
      GOOD.map(([columns, r]) => {
        const found = fit({ steps: MOST_STEPS, columns, rows: r });
        return { x: found.length, share: 100 * (found.share ?? 0) };
      }),
    [],
  );
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "share", label: k("axis_share"), color: hue(4), curve: "linear" as const, points: true }]}
      axes={[{ id: "y", title: k("axis_share"), domain: [0, 110], format: (v) => formatNumber(v, 0, locale) }]}
      x={{ key: "x", title: k("axis_length"), format: (v) => formatNumber(v, 0, locale) }}
      references={[{ axis: "y", value: 100, label: k("whole") }]}
    />
  );
}

export function HattileTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("nearly")}</p>
      <figure className="mx-auto w-full max-w-2xl space-y-1" data-no-dock>
        <TrickChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hattile.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("pieces")}</p>
      <p>{w("spectre")}</p>
      <p>
        {w("penrose")}{" "}
        <TextLink href={exhibitEntry("penrose").path}>{t("experiments.exhibits.penrose.title")}</TextLink>
      </p>
    </>
  );
}
