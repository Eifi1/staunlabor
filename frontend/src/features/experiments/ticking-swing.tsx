/**
 * The second card of what makes something tick: van der Pol's equation, from a round swing
 * to a jerky one, let go from wherever the reader likes. Apart from `ticking-page.tsx`,
 * whose flasher runs frame by frame, while this one stands still until a slider moves.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { cycle, swing, type Cycle, type Swing } from "./simulate/ticking";
import { SIDE } from "./stage";
import { SwingView } from "./ticking-views";

export interface Release {
  mu: number;
  start_x: number;
}

/** The sliders' ends, and the two buttons' strengths. */
const MU = { lowest: 0, highest: 10, round: 0.2, jerky: 8 } as const;
const START = { lowest: 0.1, highest: 4 } as const;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What the run did: kept its size, arrived, or is still on its way. */
function statusOf(say: Say, release: Release, run: Swing, goal: Cycle | null, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const last = n(run.last, 2);
  if (!goal) return say("status.free", { last });
  if (run.arrived) return say("status.arrived", { start: n(release.start_x, 1), last });
  return say(run.last < goal.amplitude ? "status.growing" : "status.shrinking", { last, goal: n(goal.amplitude, 2) });
}

export function TickingSwing({ release, onRelease }: { release: Release; onRelease: (next: Release) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.ticking.swing.${key}`, o);
  const { mu, start_x } = release;
  const goal = useMemo(() => (mu > 0 ? cycle(mu) : null), [mu]);
  const run = useMemo(() => swing(mu, start_x), [mu, start_x]);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onRelease({ ...release, mu: MU.round })}>
            {p("round")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onRelease({ ...release, mu: MU.jerky })}>
            {p("jerky")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SwingView run={run} goal={goal} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("mu")}
            unit=""
            value={mu}
            min={MU.lowest}
            max={MU.highest}
            step={0.1}
            digits={1}
            hint={p("mu_hint")}
            onChange={(v) => onRelease({ ...release, mu: clamp(v, MU.lowest, MU.highest) })}
          />
          <SliderField
            label={p("start")}
            unit=""
            value={start_x}
            min={START.lowest}
            max={START.highest}
            step={0.1}
            digits={1}
            marks={[2]}
            hint={p("start_hint")}
            onChange={(v) => onRelease({ ...release, start_x: clamp(v, START.lowest, START.highest) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, release, run, goal, locale)}
          </p>
          <Figures
            tiles={[
              { key: "period", label: p("tile_period"), value: goal ? goal.period : 2 * Math.PI, digits: 2 },
              {
                key: "size",
                label: p("tile_size"),
                value: goal ? goal.amplitude : null,
                digits: 2,
                note: goal ? undefined : p("tile_own"),
              },
              {
                key: "between",
                label: p("tile_between"),
                value: goal ? 100 * goal.between : null,
                digits: 0,
                unit: "%",
                note: p("tile_between_note"),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
