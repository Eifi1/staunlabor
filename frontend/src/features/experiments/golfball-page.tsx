import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GolfballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/golfball";
import { ExhibitFrame } from "./exhibit-frame";
import { GolfballComputed, GolfballModel, GolfballTrick } from "./golfball-sections";
import { DragChart, FlightView } from "./golfball-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  fly,
  LAUNCH_DEG,
  SPEED_M_S,
  SPIN_RPM,
  type GolfballFigures,
  type Shot,
  type SmoothLift,
} from "./simulate/golfball";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the landed balls are shown before the same stroke starts again, seconds. */
const REST_S = 2;
/** The slider's speed is in km/h, the engine's in m/s. */
const KMH = 3.6;
/** The mean drive on the women's US tour (TrackMan): 140 mph, 13.2°, 2611 turns a minute. */
const WOMEN = { speed_m_s: 62.59, launch_deg: 13.2, spin_rpm: 2611 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The golf ball with dents (`experiments.golfball`): one stroke, a smooth ball and a dimpled one, in
 * real time, with the air round them and their drag over the speed, from the browser port
 * (`simulate/golfball.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function GolfballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.golfball as GolfballRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="golfball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.golfball.at.ball")}</p>
          <p>{t("experiments.golfball.at.origin")}</p>
          <p>{t("experiments.golfball.at.you")}</p>
        </>
      }
      whatHappens={<GolfballModel />}
      computed={<GolfballComputed />}
      sweetSpot={<GolfballTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GolfballPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's stroke again and again, for the overview. */
export function GolfballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.golfball as GolfballRequest | undefined;
  return start ? <GolfballPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Whose stroke it is, and whether the smooth ball is given the dimpled one's lift. */
function GolfballChoices({
  start,
  shot,
  onChange,
}: {
  start: Shot;
  shot: Shot;
  onChange: (next: Partial<Shot>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.golfball.play.${key}`);
  const { speed_m_s, launch_deg, spin_rpm } = start;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange({ speed_m_s, launch_deg, spin_rpm })}>
          {p("men")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange(WOMEN)}>
          {p("women")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ spin_rpm: 0 })}>
          {p("no_spin")}
        </Button>
      </div>
      <ToggleGroup
        label={p("smooth_lift")}
        labelPlacement="above"
        size="sm"
        value={shot.smooth_lift}
        onChange={(v: SmoothLift) => onChange({ smooth_lift: v })}
        options={[
          { value: "none", label: p("lift_none") },
          { value: "same", label: p("lift_same") },
        ]}
      />
    </div>
  );
}

function GolfballSliders({ shot, onChange }: { shot: Shot; onChange: (next: Partial<Shot>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.golfball.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={shot.speed_m_s * KMH}
        min={SPEED_M_S[0] * KMH}
        max={SPEED_M_S[1] * KMH}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v / KMH, SPEED_M_S) })}
      />
      <SliderField
        label={p("spin")}
        unit="1/min"
        value={shot.spin_rpm}
        min={SPIN_RPM[0]}
        max={SPIN_RPM[1]}
        step={50}
        digits={0}
        hint={p("spin_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ spin_rpm: clamp(v, SPIN_RPM) })}
      />
      <SliderField
        label={p("launch")}
        unit="°"
        value={shot.launch_deg}
        min={LAUNCH_DEG[0]}
        max={LAUNCH_DEG[1]}
        step={0.1}
        digits={1}
        hint={p("launch_hint")}
        onChange={(v) => onChange({ launch_deg: clamp(v, LAUNCH_DEG) })}
      />
    </>
  );
}

/** What the reader is told: how far each ball flies, and what the smooth one was given. */
function useStatus(shot: Shot, shown: GolfballFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  const kind = shot.spin_rpm === 0 ? "still" : shot.smooth_lift;
  return t(`experiments.golfball.play.status.${kind}`, {
    dimpled: n(shown.dimpled_carry_m),
    smooth: n(shown.smooth_carry_m),
    share: n(100 * shown.share),
  });
}

function GolfballTiles({ shown, top }: { shown: GolfballFigures; top: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.golfball.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "dimpled", label: p("dimpled_tile"), value: shown.dimpled_carry_m, digits: 0, unit: "m" },
        { key: "smooth", label: p("smooth_tile"), value: shown.smooth_carry_m, digits: 0, unit: "m" },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%", note: p("share_note") },
        { key: "drag", label: p("drag_tile"), value: shown.dimpled_drag, digits: 2, note: p("drag_note") },
        { key: "smooth_drag", label: p("smooth_drag_tile"), value: shown.smooth_drag, digits: 2, note: p("drag_note") },
        { key: "top", label: p("top_tile"), value: top, digits: 0, unit: "m" },
      ]}
    />
  );
}

function GolfballPlay({ start, preview = false, paused = false }: { start: GolfballRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [shot, setShot] = useState<Shot>(start);
  const pair = useMemo(() => ({ smooth: fly(shot, "smooth"), dimpled: fly(shot, "dimpled") }), [shot]);
  const shown = useMemo(() => figures(shot, pair.smooth, pair.dimpled), [shot, pair]);
  const status = useStatus(shot, shown);
  const { moments } = pair.dimpled;
  const lasts = Math.max(moments[moments.length - 1].t_s, pair.smooth.moments[pair.smooth.moments.length - 1].t_s);
  // Past the end both ways stand complete: so it starts as a still preview, and for a reader who
  // asked for reduced motion.
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? Infinity : 0));
  const now = Math.min(clock, lasts);

  useFrameLoop(running, (dt) => setClock((was) => (was >= lasts + REST_S ? 0 : was + dt)));

  /** A new stroke is seen from the club on; while nothing runs, it stands complete. */
  const change = (next: Partial<Shot>) => {
    setShot({ ...shot, ...next });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its stroke.
  useCheckSetting("golfball", (setting) => {
    if (preview) return false;
    change({
      speed_m_s: settingNumber(setting, "speed_m_s", shot.speed_m_s),
      launch_deg: settingNumber(setting, "launch_deg", shot.launch_deg),
      spin_rpm: settingNumber(setting, "spin_rpm", shot.spin_rpm),
      smooth_lift: setting.smooth_lift === "same" ? "same" : "none",
    });
    return true;
  });

  const scene = <FlightView pair={pair} lift={shot.smooth_lift} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.golfball.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <GolfballChoices start={start} shot={shot} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DragChart pair={pair} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.golfball.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GolfballSliders shot={shot} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GolfballTiles shown={shown} top={pair.dimpled.top_m} />
        </div>
      </div>
    </WidgetCard>
  );
}
