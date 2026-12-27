import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoffeeringRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coffeering";
import { CoffeeringComputed, CoffeeringModel, CoffeeringTrick } from "./coffeering-sections";
import { AIRS, DropView, RimChart, timeParts, timeText } from "./coffeering-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ANGLE_DEG, figures, HUMIDITY, RADIUS_MM, type CoffeeringFigures, type Drop } from "./simulate/coffeering";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.coffeering.play.status",
  widest: {
    moves: { time: "000", gone: "000", ring: "000" },
  },
};

/** Every drop dries on the screen in so many seconds, whatever it takes in earnest. */
const DRIES_IN_S = 14;
/** The preview's still, a share of the drying time, and how long it shows the dry stain, s. */
const PREVIEW_FROM = 0.6;
const PREVIEW_HOLD_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The setup a check case asks for, over the reader's. */
function dropFrom(drop: Drop, setting: CheckSetting): Drop {
  return {
    radius_mm: settingNumber(setting, "radius_mm", drop.radius_mm),
    angle_deg: settingNumber(setting, "angle_deg", drop.angle_deg),
    humidity: settingNumber(setting, "humidity", drop.humidity),
    air: AIRS.find((a) => a === setting.air) ?? drop.air,
  };
}

/**
 * Why the stain has a rim (`experiments.coffeering`): a drop of coffee drying with its edge held fast, from the side and
 * from above, in three airs, from the browser port (`simulate/coffeering.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function CoffeeringPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coffeering as CoffeeringRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="coffeering"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coffeering.at.stain")}</p>
          <p>{t("experiments.coffeering.at.home")}</p>
          <p>{t("experiments.coffeering.at.play")}</p>
        </>
      }
      whatHappens={<CoffeeringModel />}
      computed={<CoffeeringComputed />}
      sweetSpot={<CoffeeringTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CoffeeringPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drop drying, again and again, for the overview. */
export function CoffeeringPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coffeering as CoffeeringRequest | undefined;
  return start ? <CoffeeringPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(drop: Drop, done: number): string {
  if (done <= 0) return "wet";
  const stays = drop.air === "hole";
  if (done >= 1) return stays ? "dry_even" : "dry_rim";
  return stays ? "stays" : "moves";
}

/** The drop's sliders and how far it has dried. */
function CoffeeringSliders({
  drop,
  onDrop,
  done,
  onDone,
}: {
  drop: Drop;
  onDrop: (part: Partial<Omit<Drop, "air">>) => void;
  done: number;
  onDone: (done: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coffeering.play.${key}`);
  const sliders = [
    { key: "radius_mm", unit: "mm", ends: RADIUS_MM, step: 0.1, digits: 1 },
    { key: "angle_deg", unit: "°", ends: ANGLE_DEG, step: 1, digits: 0 },
    { key: "humidity", unit: "%", ends: HUMIDITY, step: 1, digits: 0 },
  ] as const;
  return (
    <>
      <SliderField
        label={p("done")}
        unit="%"
        value={100 * done}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("done_hint")}
        onChange={(v) => onDone(clamp(v / 100, [0, 1]))}
      />
      {sliders.map(({ key, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={drop[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onDrop({ [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** How it stands, in words and in figures. */
function Readout({ drop, done, shown }: { drop: Drop; done: number; shown: CoffeeringFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.coffeering.play.${key}`, o);
  const values: Record<string, string> = {
    time: timeText(done * shown.dry_s, locale),
    gone: formatNumber(100 * done, 0, locale),
    ring: formatNumber(100 * shown.ring, 0, locale),
  };
  return (
    <>
      <StatusLine room={ROOM}>{p(`status.${statusKey(drop, done)}`, values)}</StatusLine>
      <Figures
        tiles={[
          { key: "ring", label: p("ring_tile"), value: 100 * shown.ring, digits: 0, unit: "%" },
          { key: "dry", label: p("dry_tile"), ...timeParts(shown.dry_s) },
          {
            key: "speed",
            label: p("speed_tile"),
            value: shown.speed_um_s,
            digits: 1,
            unit: "µm/s",
            note: p("speed_note"),
          },
          {
            key: "origin",
            label: p("origin_tile"),
            value: shown.origin_mm,
            digits: 2,
            unit: "mm",
            note: p("origin_note"),
          },
          { key: "height", label: p("height_tile"), value: shown.height_mm, digits: 2, unit: "mm" },
          { key: "volume", label: p("volume_tile"), value: shown.volume_ul, digits: 1, unit: "µl" },
          { key: "loss", label: p("loss_tile"), value: shown.loss_ug_s, digits: 1, unit: "µg/s" },
        ]}
      />
    </>
  );
}

function CoffeeringPlay({ start, preview = false, paused = false }: { start: Drop } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [drop, setDrop] = useState(start);
  /** The share of the drying time that is over; in the preview it runs on past 1 while the dry stain is shown. */
  const [clock, setClock] = useState(preview ? PREVIEW_FROM : 0);
  const done = Math.min(1, clock);
  const shown = useMemo(() => figures(drop, done), [drop, done]);

  useFrameLoop(running, (dt) => {
    const next = clock + Math.min(dt, MOST_FRAME_S) / DRIES_IN_S;
    if (preview) {
      setClock(next > 1 + PREVIEW_HOLD_S / DRIES_IN_S ? 0 : next);
      return;
    }
    setClock(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  // A check case's "Set it up": its drop, stopped at the case's time.
  useCheckSetting("coffeering", (setting) => {
    if (preview) return false;
    setDrop(dropFrom(drop, setting));
    setClock(clamp(settingNumber(setting, "done", 1), [0, 1]));
    setRunning(false);
    return true;
  });

  const scene = <DropView drop={drop} done={done} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.coffeering.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // A dry drop: a new one is let fall.
              if (on && done >= 1) setClock(0);
              setRunning(on);
            }}
            started={done > 0}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("air")}
            labelPlacement="above"
            size="sm"
            value={drop.air}
            onChange={(v: string) => setDrop({ ...drop, air: AIRS.find((a) => a === v) ?? drop.air })}
            options={AIRS.map((a) => ({ value: a, label: p(`airs.${a}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RimChart air={drop.air} done={done} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.coffeering.rim.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CoffeeringSliders
            drop={drop}
            onDrop={(part) => setDrop({ ...drop, ...part })}
            done={done}
            onDone={(next) => {
              setRunning(false);
              setClock(next);
            }}
          />
          <Readout drop={drop} done={done} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
