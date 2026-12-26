import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagicmugRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magicmug";
import { ExhibitFrame } from "./exhibit-frame";
import { MagicmugComputed, MagicmugModel, MagicmugTrick } from "./magicmug-sections";
import { LoopChart, MugView, plain } from "./magicmug-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  branches,
  COATINGS,
  DRINK_C,
  END_S,
  figures,
  moment,
  ROOM_C,
  turningS,
  type Before,
  type CoatingName,
  type MagicmugFigures,
  type Moment,
  type Mug,
} from "./simulate/magicmug";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Three seconds after pouring the clock runs twice as fast as at first, after six three times: seconds matter first, hours later. */
const HASTE_S = 3;
/** Where the clock stands for a reader who asked for reduced motion. */
const STANDS_S = 60;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const mugOf = ({ coating, before, drink_c, room_c }: MagicmugRequest): Mug => ({ coating, before, drink_c, room_c });

/** The mug a check case asks for, over the reader's. */
function mugFrom(current: Mug, setting: CheckSetting): Mug {
  const { coating, before } = setting;
  return {
    coating: coating === "mixture" || coating === "capsules" || coating === "pen" ? coating : current.coating,
    before: before === "cold" || before === "hot" ? before : current.before,
    drink_c: settingNumber(setting, "drink_c", current.drink_c),
    room_c: settingNumber(setting, "room_c", current.room_c),
  };
}

/**
 * The mug that changes colour (`experiments.magicmug`): a coating whose colour goes as it melts and comes back as it sets, later than
 * it went, from the browser port (`simulate/magicmug.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MagicmugPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.magicmug as MagicmugRequest | undefined;
  const start = useMemo(() => (request ? mugOf(request) : null), [request]);
  return (
    <ExhibitFrame
      exhibit="magicmug"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magicmug.at.mug")}</p>
          <p>{t("experiments.magicmug.at.play")}</p>
        </>
      }
      whatHappens={<MagicmugModel />}
      computed={<MagicmugComputed />}
      sweetSpot={<MagicmugTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagicmugPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The mug filled again and again, for the overview. */
export function MagicmugPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magicmug as MagicmugRequest | undefined;
  return start ? <MagicmugPlay start={mugOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** Which line fits a mug with a drink warmer than the room: all coloured, none, or some, going, returning or staying. */
function warmStatus(mug: Mug, now: Moment, seconds: number): string {
  const loop = COATINGS[mug.coating];
  const percent = plain(100 * now.share, 0);
  if (percent === 100) return "dark";
  // Only a wall on its way down is "down to" a temperature: one that was hot before starts cool and clear, too.
  if (percent === 0) return seconds > turningS() && now.wall_c < loop.fade_c ? "kept" : "clear";
  const [fromCold, fromHot] = branches(loop, now.wall_c);
  const on = (branch: number) => Math.abs(now.share - branch) < 1e-9;
  if (seconds < turningS()) return on(fromCold) ? "fading" : "holds";
  return on(fromHot) ? "returning" : "holds";
}

/** What the reader is told about the mug of the moment. */
function useStatus(mug: Mug, now: Moment, seconds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  let key = warmStatus(mug, now, seconds);
  if (mug.drink_c === mug.room_c) key = "same";
  else if (seconds === 0) key = "start";
  else if (mug.drink_c < mug.room_c) key = "iced";
  const values: Record<string, string> = {
    share: formatNumber(plain(100 * now.share, 0), 0, locale),
    wall: formatNumber(plain(now.wall_c, 1), 1, locale),
  };
  return t(`experiments.magicmug.play.status.${key}`, values);
}

function tilesOf(p: (key: string) => string, mug: Mug, found: MagicmugFigures): Tile[] {
  const none = (v: number | null) => (v === null ? p("never") : undefined);
  return [
    {
      key: "extreme",
      label: p(mug.drink_c < mug.room_c ? "coldest_tile" : "warmest_tile"),
      value: found.extreme_c,
      digits: 1,
      unit: "°C",
    },
    { key: "clear", label: p("clear_tile"), value: found.clear_s, digits: 1, unit: "s", note: none(found.clear_s) },
    {
      key: "back",
      label: p("back_tile"),
      value: found.back_s === null ? null : found.back_s / 60,
      digits: 0,
      unit: "min",
      note: none(found.back_s),
    },
    { key: "final", label: p("final_tile"), value: 100 * found.final, digits: 0, unit: "%" },
    { key: "width", label: p("width_tile"), value: found.width_c, digits: 0, unit: "°C" },
  ];
}

/** The coating, and where the mug was before. */
function MagicmugChoices({ mug, onMug }: { mug: Mug; onMug: (next: Mug) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magicmug.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("coating")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={mug.coating}
        onChange={(coating: CoatingName) => onMug({ ...mug, coating })}
        options={[
          { value: "mixture", label: p("mixture") },
          { value: "capsules", label: p("capsules") },
          { value: "pen", label: p("pen") },
        ]}
      />
      <ToggleGroup
        label={p("before")}
        labelPlacement="above"
        size="sm"
        value={mug.before}
        onChange={(before: Before) => onMug({ ...mug, before })}
        options={[
          { value: "cold", label: p("cold") },
          { value: "hot", label: p("hot") },
        ]}
      />
    </>
  );
}

/** The drink and the room, what comes of them in words, and the figures. */
function MagicmugControls({
  mug,
  status,
  found,
  onMug,
}: {
  mug: Mug;
  status: string;
  found: MagicmugFigures;
  onMug: (next: Mug) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magicmug.play.${key}`);
  return (
    <>
      <SliderField
        label={p("drink")}
        unit="°C"
        value={mug.drink_c}
        min={DRINK_C[0]}
        max={DRINK_C[1]}
        step={1}
        digits={0}
        hint={p("drink_hint")}
        onChange={(v) => onMug({ ...mug, drink_c: within(...DRINK_C, v) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={mug.room_c}
        min={ROOM_C[0]}
        max={ROOM_C[1]}
        step={1}
        digits={0}
        hint={p("room_hint")}
        onChange={(v) => onMug({ ...mug, room_c: within(...ROOM_C, v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, mug, found)} />
    </>
  );
}

function MagicmugPlay({ start, preview = false, paused = false }: { start: Mug } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [mug, setMug] = useState(start);
  const [seconds, setSeconds] = useState(() => (preview || startsRunning() ? 0 : STANDS_S));
  const found = useMemo(() => figures(mug), [mug]);
  const now = moment(mug, seconds);
  const status = useStatus(mug, now, seconds);

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * (1 + seconds / HASTE_S);
    if (preview) {
      setSeconds(next < END_S ? next : 0);
      return;
    }
    setSeconds(Math.min(next, END_S));
    if (next >= END_S) setRunning(false);
  });

  // A check case's "Set it up": its mug, at the moment the case is about.
  useCheckSetting("magicmug", (setting) => {
    if (preview) return false;
    setMug(mugFrom(mug, setting));
    setSeconds(within(0, END_S, settingNumber(setting, "clock_s", 0)));
    setRunning(false);
    return true;
  });

  const scene = <MugView mug={mug} now={now} seconds={seconds} />;
  if (preview) return scene;

  // Another mug is filled from the start.
  const change = (next: Mug) => {
    const moves = startsRunning();
    setMug(next);
    setSeconds(moves ? 0 : STANDS_S);
    setRunning(moves);
  };
  const p = (key: string) => t(`experiments.magicmug.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The four hours are over: poured anew.
              if (on && seconds >= END_S) setSeconds(0);
              setRunning(on);
            }}
            started={seconds > 0}
          />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MagicmugChoices mug={mug} onMug={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LoopChart mug={mug} now={now} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.magicmug.chart.loop_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MagicmugControls mug={mug} status={status} found={found} onMug={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
