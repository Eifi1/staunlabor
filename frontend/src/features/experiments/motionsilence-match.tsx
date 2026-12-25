/**
 * The visitor's own measurement on the page of motion that hides a change: the ring turns for three seconds and stands for
 * three, again and again, and he sets how fast the dots change while it stands, until both seem alike to him. How many times
 * too slow he set it is his silencing factor, as in the experiment of 2011.
 *
 * Apart from `motionsilence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing moves before he
 * starts it; his result stays in the page's state: nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { RingView, type Look } from "./motionsilence-views";
import { IconAction } from "./play-controls";
import { MATCH_STEPS, TURN_S, factor, type Ring } from "./simulate/motionsilence";

/** The match so far: its clock, s, how many rounds the dots have gone, how far the ring has turned, °, and the step of the
 *  standing ring's rate. */
interface Match {
  phase: "idle" | "run" | "done";
  clock: number;
  cycle: number;
  angle: number;
  step: number;
}

const IDLE: Match = { phase: "idle", clock: 0, cycle: 0, angle: 0, step: 0 };

const turns = (clock: number) => Math.floor(clock / TURN_S) % 2 === 0;

/** The match `dt` on: turning at the dots' true rate, standing at the visitor's. */
function stepped(match: Match, dt: number, ring: Ring): Match {
  const turning = turns(match.clock);
  return {
    ...match,
    clock: match.clock + dt,
    cycle: match.cycle + dt / (ring.period_s * (turning ? 1 : factor(match.step))),
    angle: (match.angle + (turning ? ring.speed_deg_s * dt : 0)) % 360,
  };
}

/** What the visitor is told: how to begin, what to compare, and what he found. */
function useStatus(match: Match, ring: Ring): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) =>
    t(`experiments.motionsilence.match.status.${key}`, values);
  if (ring.speed_deg_s === 0) return s("zero");
  if (match.phase !== "done") return s(match.phase);
  const times = factor(Math.abs(match.step));
  const values = { times: formatNumber(times, 1, locale), speed: formatNumber(ring.speed_deg_s, 0, locale) };
  if (match.step === 0) return s("same", values);
  if (match.step < 0) return s("faster", values);
  return s(match.step === MATCH_STEPS[1] ? "end" : "slower", values);
}

export function MotionsilenceMatch({ ring, begin, look }: { ring: Ring; begin: readonly number[]; look: Look }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.motionsilence.match.${key}`);
  const [match, setMatch] = useState<Match>(IDLE);
  const running = match.phase === "run";
  useFrameLoop(running, (dt) => setMatch((m) => stepped(m, dt, ring)));
  const status = useStatus(match, ring);
  const set = (more: number) => setMatch((m) => ({ ...m, step: m.step + more }));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={running || ring.speed_deg_s === 0}
            onClick={() => setMatch({ ...IDLE, phase: "run" })}
          >
            {p(match.phase === "done" ? "again" : "start")}
          </Button>
          <IconAction
            icon={RotateCcw}
            variant="secondary"
            label={p("reset")}
            disabled={match.phase === "idle"}
            onClick={() => setMatch(IDLE)}
          />
        </>
      }
    >
      <div className="mx-auto w-full max-w-md" data-no-dock>
        <RingView begin={begin} cycle={match.cycle} angle={match.angle} look={look} label={p("view")} />
      </div>
      <div role="group" aria-label={p("standing")} className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={!running || match.step >= MATCH_STEPS[1]}
          onClick={() => set(1)}
        >
          {p("slower")}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!running || match.step <= MATCH_STEPS[0]}
          onClick={() => set(-1)}
        >
          {p("faster")}
        </Button>
        {/* Not before he has seen it turn and stand once each. */}
        <Button
          size="sm"
          disabled={!running || match.clock < 2 * TURN_S}
          onClick={() => setMatch((m) => ({ ...m, phase: "done" }))}
        >
          {p("alike")}
        </Button>
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
    </WidgetCard>
  );
}
