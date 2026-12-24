import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sail";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SailComputed, SailModel, SailTrick } from "./sail-sections";
import { onward, PACE, PolarChart, SceneView } from "./sail-views";
import {
  bestBoom,
  courses,
  figures,
  STALL_DEG,
  type Boat,
  type Courses,
  type Craft,
  type SailFigures,
} from "./simulate/sail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const COURSE = { lowest: 0, highest: 180 } as const;
const BOOM = { lowest: 0, highest: 90 } as const;
const WIND = { lowest: 2, highest: 8 } as const;
const CRAFTS = ["keelboat", "iceboat"] as const satisfies readonly Craft[];
/** The preview's course and sail: the keelboat's best way to windward in the page's wind. */
const PREVIEW = { course_deg: 42, boom_deg: 0 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * Against the wind in a zigzag (`experiments.sail`): a keelboat or an ice yacht whose course and
 * sail the reader sets, its winds and forces, its way over the lake and its speed on every course, from the
 * browser port (`simulate/sail.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function SailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sail as SailRequest | undefined) ?? null;
  const [chosen, setBoat] = useState<Boat | null>(null);
  const boat = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sail.at.boat")}</p>
          <p>{t("experiments.sail.at.try")}</p>
        </>
      }
      whatHappens={<SailModel />}
      computed={<SailComputed />}
      sweetSpot={<SailTrick />}
    >
      {defaults.isPending || !boat ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SailPlay boat={boat} onBoat={setBoat} />
      )}
    </ExhibitFrame>
  );
}

/** The keelboat on its zigzag to the buoy, over and over, for the overview. */
export function SailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sail as SailRequest | undefined;
  const [done, setDone] = useState(0);
  const boat = start ? { ...start, ...PREVIEW } : null;
  const shown = boat ? figures(boat) : null;
  useFrameLoop(!paused && shown !== null, (dt) => {
    if (shown) setDone((d) => onward(d, dt, shown.speed_m_s, PREVIEW.course_deg));
  });
  if (!boat || !shown) return <PreviewPending />;
  return <SceneView boat={boat} shown={shown} done={done} />;
}

/** Which line the setting calls for. A craft that stands still is asked whether any sail would move it.
 *  The best sail in whole degrees may stand a tenth of a degree beyond the stall: only one the slider could
 *  let out by a whole degree is called too tight. */
function statusKey(boat: Boat, shown: SailFigures) {
  if (shown.state === "flutters") return "flutters";
  if (shown.speed_m_s === 0) {
    return bestBoom(boat.craft, boat.wind_m_s, boat.course_deg).speed_m_s > 0 ? "badly_set" : "no_way";
  }
  if (boat.course_deg >= 90) return "away";
  if (shown.attack_deg > STALL_DEG + 1) return "stalled";
  return shown.ratio > 1 ? "faster" : "nearer";
}

/** The craft, the course, the sail and the wind. */
function SailControls({ boat, onBoat }: { boat: Boat; onBoat: (next: Boat) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sail.play.${key}`);
  const set = (next: Partial<Boat>) => onBoat({ ...boat, ...next });
  return (
    <>
      <ToggleGroup
        label={p("craft")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={boat.craft}
        onChange={(craft: Craft) => set({ craft })}
        options={CRAFTS.map((value) => ({ value, label: p(`crafts.${value}`) }))}
      />
      <SliderField
        label={p("course")}
        unit="°"
        value={boat.course_deg}
        min={COURSE.lowest}
        max={COURSE.highest}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("course_hint")}
        onChange={(v) => set({ course_deg: clamp(v, COURSE) })}
      />
      <SliderField
        label={p("boom")}
        unit="°"
        value={boat.boom_deg}
        min={BOOM.lowest}
        max={BOOM.highest}
        step={1}
        digits={0}
        hint={p("boom_hint")}
        onChange={(v) => set({ boom_deg: clamp(v, BOOM) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={boat.wind_m_s}
        min={WIND.lowest}
        max={WIND.highest}
        step={0.5}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => set({ wind_m_s: clamp(v, WIND) })}
      />
    </>
  );
}

function SailTiles({ shown }: { shown: SailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sail.play.${key}`, o);
  const angle = formatNumber(shown.apparent_deg, 0, locale);
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: 1, unit: "m/s" },
        { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 2, unit: "×" },
        { key: "windward", label: p("windward_tile"), value: shown.windward_m_s, digits: 1, unit: "m/s" },
        { key: "time", label: p("time_tile"), value: shown.time_s, digits: 0, unit: "s" },
        { key: "way", label: p("way_tile"), value: shown.way_m, digits: 0, unit: "m" },
        { key: "felt", label: p("felt_tile", { deg: angle }), value: shown.apparent_m_s, digits: 1, unit: "m/s" },
        { key: "ahead", label: p("ahead_tile"), value: shown.drive_n, digits: 0, unit: "N" },
        { key: "side", label: p("side_tile"), value: shown.side_n, digits: 0, unit: "N" },
      ]}
    />
  );
}

function SailViews({ boat, shown, found, done }: { boat: Boat; shown: SailFigures; found: Courses; done: number }) {
  const { t } = useTranslation();
  return (
    <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
      <figure className="space-y-2">
        <SceneView boat={boat} shown={shown} done={done} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sail.play.caption", { times: PACE })}
        </figcaption>
      </figure>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PolarChart boat={boat} shown={shown} found={found} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.sail.chart.caption")}</figcaption>
      </figure>
    </div>
  );
}

function SailPlay({ boat, onBoat }: { boat: Boat; onBoat: (next: Boat) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [done, setDone] = useState(0);
  const { craft, wind_m_s, course_deg, boom_deg } = boat;
  const shown = useMemo(
    () => figures({ craft, wind_m_s, course_deg, boom_deg }),
    [craft, wind_m_s, course_deg, boom_deg],
  );
  // Some 40 ms of work: only when the craft or the wind changes, never for a frame.
  const found = useMemo(() => courses(craft, wind_m_s), [craft, wind_m_s]);

  useFrameLoop(running, (dt) => setDone((d) => onward(d, dt, shown.speed_m_s, course_deg)));

  // A check case's "Set it up": its craft, wind, course and sail.
  useCheckSetting("sail", (setting) => {
    onBoat({
      craft: setting.craft === "iceboat" ? "iceboat" : "keelboat",
      wind_m_s: settingNumber(setting, "wind_m_s", wind_m_s),
      course_deg: settingNumber(setting, "course_deg", course_deg),
      boom_deg: settingNumber(setting, "boom_deg", boom_deg),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.sail.play.${key}`, o);
  const status = p(`status.${statusKey(boat, shown)}`, {
    speed: formatNumber(shown.speed_m_s, 1, locale),
    times: formatNumber(shown.ratio, 1, locale),
    gain: formatNumber(shown.windward_m_s, 1, locale),
    time: formatNumber(shown.time_s ?? 0, 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={done > 0} />
          <RestartButton onClick={() => setDone(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onBoat({ ...boat, boom_deg: bestBoom(craft, wind_m_s, course_deg).boom_deg })}
          >
            {p("best_sail")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onBoat({ ...boat, course_deg: found.best.course_deg, boom_deg: found.best.boom_deg })}
          >
            {p("best_course")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <SailViews boat={boat} shown={shown} found={found} done={done} />
        <div className={SIDE.column}>
          <SailControls boat={boat} onBoat={onBoat} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SailTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
