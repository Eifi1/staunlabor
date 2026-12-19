/**
 * The split picture's second card: one sheet alone, its patterns counted on
 * the picture's white and black pixels and tested by Pearson's χ², and a
 * thousand pairs of sheets tested alike.
 *
 * Apart from `shares-page.tsx`, which holds the reader's setup and the first
 * card, so neither file nears the size limits (Marcel, 2026-12-11). Nothing is
 * held back: the press "Count the patterns" shows the page's answer (the rule
 * of 2026-12-15).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CountsView } from "./shares-views";
import { figures, run, RUN_SHEETS, SCHEMES, type Picture, type Scheme, type SheetTest } from "./simulate/shares";

/** Which sheet is tested alone, and whether the reader has counted yet. */
export interface Probe {
  counted: boolean;
  sheet: "first" | "second";
}

/** What one sheet's test says: nothing to count, the picture given away, a chance flag, or noise. */
function verdictOf(test: SheetTest): "same" | "leaks" | "flagged" | "quiet" {
  if (test.dof === 0) return "same";
  if (test.p <= 0.001) return "leaks";
  return test.p <= 0.05 ? "flagged" : "quiet";
}

/** The picture, sheet 1's patterns and the pair's seed: what the sheets are made from. */
interface Made {
  picture: Picture;
  scheme: Scheme;
  seed: number;
}

export function TestCard({ made, probe, onProbe }: { made: Made; probe: Probe; onProbe: (next: Probe) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.shares.test.${key}`, o);
  const { picture, seed, scheme } = made;
  // Only the sheets count here, not where sheet 2 lies or how far the reader stands.
  const test = useMemo(() => {
    const shown = figures(picture, seed, scheme, 0, 0, 1, 1);
    return probe.sheet === "first" ? shown.first : shown.second;
  }, [picture, seed, scheme, probe.sheet]);
  const many = useMemo(
    () => (probe.counted ? run(picture, seed, scheme, RUN_SHEETS) : null),
    [probe.counted, picture, seed, scheme],
  );
  const second = probe.sheet === "second";
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const verdict = verdictOf(test);
  // Below a thousandth the verdict says "p ≤ 0.001": three digits would show 0.000.
  const pText = n(verdict === "leaks" ? 0.001 : test.p, 3);
  const flagged = many ? (second ? many.flagged_second : many.flagged_first) : null;
  const mean = many ? (second ? many.mean_second : many.mean_first) : null;
  const dof = many ? (second ? many.dof_second : many.dof_first) : test.dof;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        !probe.counted && (
          <Button size="sm" onClick={() => onProbe({ ...probe, counted: true })}>
            {p("count")}
          </Button>
        )
      }
    >
      {/* Not the play's grid of views: on a phone the first view of every such grid sticks,
          and this card's chart would stand over the sheets. */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <ToggleGroup
            label={p("sheet")}
            labelPlacement="above"
            size="sm"
            value={probe.sheet}
            onChange={(v: Probe["sheet"]) => onProbe({ ...probe, sheet: v })}
            options={[
              { value: "first", label: p("first") },
              { value: "second", label: p("second") },
            ]}
          />
        </div>
        {probe.counted ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
            {/* A chart, its labels too small beside the stuck sheets: it does not dock on a phone. */}
            <figure className="space-y-1" data-no-dock>
              <CountsView test={test} even={scheme === "one" ? null : 1 / SCHEMES[scheme].length} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
            <div className="space-y-3">
              <p className="text-sm font-medium text-primary" role="status">
                {p(`verdict.${verdict}`, { p: pText })}
              </p>
              <Figures
                tiles={[
                  { key: "chi", label: p("chi"), value: test.chi, digits: 2 },
                  { key: "dof", label: p("dof"), value: test.dof, digits: 0 },
                  { key: "p", label: p("p"), value: test.p, digits: 3 },
                  {
                    key: "flagged",
                    label: p("flagged"),
                    value: flagged === null ? null : 100 * flagged,
                    digits: 1,
                    unit: "%",
                  },
                  { key: "mean", label: p("mean"), value: mean, digits: 2, note: p("mean_note", { dof: String(dof) }) },
                ]}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{p("waiting")}</p>
        )}
      </div>
    </WidgetCard>
  );
}
