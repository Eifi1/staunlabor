import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DarkadaptRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/darkadapt";
import { DarkadaptComputed, DarkadaptModel, DarkadaptTrick } from "./darkadapt-sections";
import { CatsView, ThresholdChart } from "./darkadapt-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BLEACHED,
  CATS_CD_M2,
  figures,
  LAMP_CD_M2,
  LAMP_MIN,
  LAMP_S,
  moment,
  NIGHT_MIN,
  type DarkadaptFigures,
  type Lamp,
  type Moment,
  type Night,
} from "./simulate/darkadapt";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.darkadapt.play.status",
  widest: {
    rods: { min: "00.0" },
  },
};

/** Minutes of the night to a second of the clock. */
const PACE = 2;
/** The preview's minutes: where it begins, and where it goes back to the first. */
const PREVIEW = { first: 16, last: 45 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isLamp = (value: unknown): value is Lamp => value === "white" || value === "red" || value === "none";

/** The night a check case asks for, over the reader's. */
function nightFrom(current: Night, setting: CheckSetting): Night {
  const n = (key: "bleached" | "lamp_cd_m2" | "lamp_s" | "lamp_min") => settingNumber(setting, key, current[key]);
  return {
    bleached: n("bleached"),
    lamp: isLamp(setting.lamp) ? setting.lamp : current.lamp,
    lamp_cd_m2: n("lamp_cd_m2"),
    lamp_s: n("lamp_s"),
    lamp_min: n("lamp_min"),
  };
}

/**
 * Half an hour in the dark (`experiments.darkadapt`): six cats on a wall, each a tenth as bright as the one before, the
 * eye that finds them one by one, and a lamp that sets it back, from the browser port (`simulate/darkadapt.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DarkadaptPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.darkadapt as DarkadaptRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="darkadapt"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.darkadapt.at.dark")}</p>
          <p>{t("experiments.darkadapt.at.lamp")}</p>
        </>
      }
      whatHappens={<DarkadaptModel />}
      computed={<DarkadaptComputed />}
      sweetSpot={<DarkadaptTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DarkadaptPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The last cats appearing, and the lamp that takes two of them away, for the overview. */
export function DarkadaptPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.darkadapt as DarkadaptRequest | undefined;
  return start ? <DarkadaptPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function Status({ minute, at }: { minute: number; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = at.lit ? "lit" : at.by_rods ? "rods" : "cones";
  return (
    <StatusLine room={ROOM}>
      {t(`experiments.darkadapt.play.status.${kind}`, {
        min: formatNumber(minute, 1, locale),
        seen: String(at.seen),
        all: String(CATS_CD_M2.length),
        coloured: String(at.coloured),
      })}
    </StatusLine>
  );
}

/** The lamp's colour, the button that switches it on at this minute, and the minute itself. */
function Choices({
  night,
  onNight,
  minute,
  onMinute,
}: {
  night: Night;
  onNight: (next: Partial<Night>) => void;
  minute: number;
  onMinute: (minute: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkadapt.play.${key}`);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("lamp")}
          labelPlacement="above"
          size="sm"
          value={night.lamp}
          onChange={(lamp: Lamp) => onNight({ lamp })}
          options={[
            { value: "white", label: p("lamp_white") },
            { value: "red", label: p("lamp_red") },
            { value: "none", label: p("lamp_none") },
          ]}
        />
        <Button
          variant="secondary"
          size="sm"
          disabled={night.lamp === "none" || minute > LAMP_MIN[1]}
          onClick={() => onNight({ lamp_min: clamp(minute, LAMP_MIN) })}
        >
          {p("lamp_now")}
        </Button>
      </div>
      <SliderField
        label={p("minute")}
        unit="min"
        value={minute}
        min={0}
        max={NIGHT_MIN}
        step={0.5}
        digits={1}
        hint={p("minute_hint")}
        onChange={(v) => onMinute(clamp(v, [0, NIGHT_MIN]))}
      />
    </div>
  );
}

function Sliders({ night, onNight }: { night: Night; onNight: (next: Partial<Night>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkadapt.play.${key}`);
  const dark = night.lamp === "none";
  return (
    <>
      <SliderField
        label={p("luminance")}
        unit="cd/m²"
        value={night.lamp_cd_m2}
        min={LAMP_CD_M2[0]}
        max={LAMP_CD_M2[1]}
        step={1}
        digits={0}
        log
        disabled={dark}
        marks={[100]}
        hint={p("luminance_hint")}
        onChange={(v) => onNight({ lamp_cd_m2: clamp(v, LAMP_CD_M2) })}
      />
      <SliderField
        label={p("seconds")}
        unit="s"
        value={night.lamp_s}
        min={LAMP_S[0]}
        max={LAMP_S[1]}
        step={1}
        digits={0}
        disabled={dark}
        marks={[60]}
        hint={p("seconds_hint")}
        onChange={(v) => onNight({ lamp_s: clamp(v, LAMP_S) })}
      />
      <SliderField
        label={p("lamp_min")}
        unit="min"
        value={night.lamp_min}
        min={LAMP_MIN[0]}
        max={LAMP_MIN[1]}
        step={0.5}
        digits={1}
        disabled={dark}
        marks={[30]}
        hint={p("lamp_min_hint")}
        onChange={(v) => onNight({ lamp_min: clamp(v, LAMP_MIN) })}
      />
      <SliderField
        label={p("bleached")}
        unit="%"
        value={100 * night.bleached}
        min={100 * BLEACHED[0]}
        max={100 * BLEACHED[1]}
        step={1}
        digits={0}
        marks={[98]}
        hint={p("bleached_hint")}
        onChange={(v) => onNight({ bleached: clamp(v / 100, BLEACHED) })}
      />
    </>
  );
}

function Tiles({ night, shown, at }: { night: Night; shown: DarkadaptFigures; at: Moment }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.darkadapt.play.${key}`);
  const need = 10 ** at.level;
  const lamp = night.lamp !== "none";
  return (
    <Figures
      tiles={[
        {
          key: "need",
          label: p("need"),
          value: at.lit ? null : need,
          digits: need < 100 ? 1 : 0,
          unit: "×",
          note: p(at.lit ? "need_lit" : "need_note"),
        },
        { key: "pigment", label: p("pigment"), value: 100 * (1 - at.rods), digits: 2, unit: "%" },
        { key: "takeover", label: p("takeover"), value: shown.takeover_min, digits: 1, unit: "min" },
        {
          key: "all",
          label: p("all_cats"),
          value: shown.cats_min[shown.cats_min.length - 1],
          digits: 1,
          unit: "min",
          note: p("undisturbed"),
        },
        { key: "white", label: p("white_back"), value: shown.white_back_min, digits: 1, unit: "min", note: p("back") },
        { key: "red", label: p("red_back"), value: shown.red_back_min, digits: 1, unit: "min", note: p("back") },
        { key: "rod_td", label: p("rod_td"), value: lamp ? shown.rod_td : null, digits: 1, unit: "Td" },
        {
          key: "lost",
          label: p("lost"),
          value: lamp ? 100 * shown.bleached_after : null,
          digits: 3,
          unit: "%",
          note: p("lost_note"),
        },
      ]}
    />
  );
}

function DarkadaptPlay({ start, preview = false, paused = false }: { start: Night } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [night, setNight] = useState<Night>(start);
  const [minute, setMinute] = useState<number>(preview ? PREVIEW.first : 0);
  const shown = useMemo(() => figures(night), [night]);
  const at = moment(night, minute);
  const over = minute >= NIGHT_MIN;

  useFrameLoop(running && !over, (dt) =>
    setMinute((was) => (preview && was > PREVIEW.last ? 0 : Math.min(NIGHT_MIN, was + dt * PACE))),
  );

  const change = (next: Partial<Night>) => setNight((was) => ({ ...was, ...next }));
  /** Run: on from here, or once more from the start where the hour is over. */
  const run = (on: boolean) => {
    if (on && over) setMinute(0);
    setRunning(on);
  };
  const show = (next: number) => {
    setRunning(false);
    setMinute(next);
  };

  // A check case's "Set it up": its night, at the minute the case speaks of.
  useCheckSetting("darkadapt", (setting) => {
    if (preview) return false;
    setNight(nightFrom(night, setting));
    show(clamp(settingNumber(setting, "minute", 0), [0, NIGHT_MIN]));
    return true;
  });

  const scene = <CatsView night={night} minute={minute} at={at} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.darkadapt.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} />
          <RestartButton onClick={() => setMinute(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices night={night} onNight={change} minute={minute} onMinute={show} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ThresholdChart night={night} minute={minute} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status minute={minute} at={at} />
          <Sliders night={night} onNight={change} />
          <Tiles night={night} shown={shown} at={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
