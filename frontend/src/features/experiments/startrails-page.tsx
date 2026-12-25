import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StartrailsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/startrails";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DECLINATION_DEG,
  direction,
  figures,
  LATITUDE_DEG,
  OPEN_H,
  picture,
  PLACES,
  SIDEREAL_DAY_H,
  type Watch,
  type WatchFigures,
} from "./simulate/startrails";
import { SIDE } from "./stage";
import { StartrailsComputed, StartrailsModel, StartrailsTrick } from "./startrails-sections";
import { DomeView, LOOKS, SkyView, START_HOUR_DEG, type Look } from "./startrails-views";
import { useExperimentsDefaults } from "./use-experiments";

type Place = keyof typeof PLACES;
const PLACE_KEYS = Object.keys(PLACES) as Place[];
const LOOK_KEYS = Object.keys(LOOKS) as Look[];
/** Which way a place's button turns the visitor: to the pole he sees, on the equator to where the stars rise. */
const PLACE_LOOK: Record<Place, Look> = { pole: "north", middle: "north", equator: "east", south: "south" };

/** The clock: so many hours of the night pass in a second, a whole turn of the sky in 24 s. */
const HOURS_A_SECOND = 1;
/** The preview's trails start this long. */
const PREVIEW_FROM_H = 5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.startrails.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Circles round the pole star (`experiments.startrails`): a camera under the night sky whose latitude, direction and
 * exposure the reader sets, from the browser port (`simulate/startrails.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function StartrailsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.startrails as StartrailsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="startrails"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.startrails.at.camera")}</p>
          <p>{t("experiments.startrails.at.travel")}</p>
        </>
      }
      whatHappens={<StartrailsModel />}
      computed={<StartrailsComputed />}
      sweetSpot={<StartrailsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StartrailsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The trails growing round the pole star, for the overview. */
export function StartrailsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.startrails as StartrailsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Watch } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [open, setOpen] = useState(PREVIEW_FROM_H);
  useFrameLoop(running, (dt) => setOpen((was) => (was + dt * HOURS_A_SECOND) % SIDEREAL_DAY_H));
  return <SkyView watch={{ ...start, open_h: open }} look="north" />;
}

/** What the reader is told: how the sky turns here, and what the marked star does in a whole turn. */
function useStatus(watch: Watch, shown: WatchFigures): string {
  const { p, n } = useWords();
  const { latitude_deg: latitude } = watch;
  const pole = { pole: n(shown.pole_deg, 1) };
  const sky =
    Math.abs(latitude) === 90
      ? p("status.pole")
      : latitude === 0
        ? p("status.equator")
        : p(latitude > 0 ? "status.north" : "status.south", pole);
  return `${sky} ${p(`status.${shown.course}`, { hours: n(shown.up_h, 1) })}`;
}

/** Where the marked star stands now, for the reader who does not find it in the picture. */
function NowLine({ watch, turned, look }: { watch: Watch; turned: number; look: Look }) {
  const { p, n } = useWords();
  const at = direction(watch.latitude_deg, watch.declination_deg, START_HOUR_DEG + turned);
  // Rounding leaves a star on the horizon a hair under it.
  const up = Math.abs(at[2]) < 1e-9 ? 0 : at[2];
  if (up < 0) return <p className="text-sm">{p("now.below")}</p>;
  const flat = picture(at, LOOKS[look]);
  const ahead = flat !== null && Math.hypot(...flat) <= 1 + 1e-9;
  const height = (Math.asin(Math.min(1, up)) * 180) / Math.PI;
  return <p className="text-sm">{p(ahead ? "now.ahead" : "now.behind", { deg: n(height, 1) })}</p>;
}

/** The latitude, the time the shutter is open and the marked star. */
function StartrailsSliders({
  watch,
  onWatch,
  onOpen,
  onHold,
}: {
  watch: Watch;
  onWatch: (change: Partial<Watch>) => void;
  onOpen: (hours: number) => void;
  onHold: () => void;
}) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("latitude")}
        unit="°"
        value={watch.latitude_deg}
        min={LATITUDE_DEG[0]}
        max={LATITUDE_DEG[1]}
        step={1}
        digits={1}
        hint={p("latitude_hint")}
        onChange={(v) => onWatch({ latitude_deg: clamp(v, LATITUDE_DEG) })}
      />
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("open")}
          unit="h"
          value={watch.open_h}
          min={0}
          max={24}
          step={0.25}
          digits={2}
          hint={p("open_hint")}
          onChange={(v) => onOpen(clamp(v, OPEN_H))}
        />
      </div>
      <SliderField
        label={p("star")}
        unit="°"
        value={watch.declination_deg}
        min={DECLINATION_DEG[0]}
        max={DECLINATION_DEG[1]}
        step={1}
        digits={1}
        hint={p("star_hint")}
        onChange={(v) => onWatch({ declination_deg: clamp(v, DECLINATION_DEG) })}
      />
    </>
  );
}

function StartrailsTiles({ watch, shown }: { watch: Watch; shown: WatchFigures }) {
  const { p } = useWords();
  const { declination_deg: declination } = watch;
  const side = declination === 0 ? undefined : p(declination > 0 ? "north_of" : "south_of");
  return (
    <Figures
      tiles={[
        { key: "pole", label: p("pole_tile"), value: shown.pole_deg, digits: 1, unit: "°" },
        { key: "turned", label: p("turned_tile"), value: shown.turned_deg, digits: 1, unit: "°" },
        { key: "trail", label: p("trail_tile"), value: shown.trail_deg, digits: 1, unit: "°" },
        { key: "highest", label: p("highest_tile"), value: shown.highest_deg, digits: 1, unit: "°" },
        { key: "lowest", label: p("lowest_tile"), value: shown.lowest_deg, digits: 1, unit: "°" },
        { key: "up", label: p("up_tile"), value: shown.up_h, digits: 1, unit: "h" },
        {
          key: "steep",
          label: p("steep_tile"),
          value: shown.steep_deg,
          digits: 1,
          unit: shown.steep_deg === null ? undefined : "°",
        },
        { key: "limit", label: p("limit_tile"), value: shown.never_sets_deg, digits: 1, unit: "°", note: side },
      ]}
    />
  );
}

/** Where on the Earth, and which way the camera looks. */
function StartrailsChoices({
  latitude,
  look,
  onPlace,
  onLook,
}: {
  latitude: number;
  look: Look;
  onPlace: (place: Place) => void;
  onLook: (look: Look) => void;
}) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={PLACE_KEYS.find((key) => PLACES[key] === latitude) ?? ""}
        onChange={(v: string) => {
          const chosen = PLACE_KEYS.find((key) => key === v);
          if (chosen) onPlace(chosen);
        }}
        options={PLACE_KEYS.map((key) => ({ value: key, label: p(`places.${key}`) }))}
      />
      <ToggleGroup
        label={p("look")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={look}
        onChange={(v: Look) => onLook(v)}
        options={LOOK_KEYS.map((key) => ({ value: key, label: p(`looks.${key}`) }))}
      />
    </div>
  );
}

function StartrailsPlay({ start }: { start: Watch }) {
  const { p } = useWords();
  const { running: wanted, setRunning } = useRunning({});
  const [watch, setWatch] = useState<Watch>(start);
  const [look, setLook] = useState<Look>("north");
  const shown = figures(watch);
  const status = useStatus(watch, shown);
  // The shutter closes by itself after a whole turn; the next run opens it anew.
  const over = watch.open_h >= SIDEREAL_DAY_H;
  const running = wanted && !over;

  const change = (part: Partial<Watch>) => setWatch((was) => ({ ...was, ...part }));
  useFrameLoop(running, (dt) =>
    setWatch((was) => ({ ...was, open_h: Math.min(SIDEREAL_DAY_H, was.open_h + dt * HOURS_A_SECOND) })),
  );

  // A check case's "Set it up": its latitude, time and star, the clock stopped at that time, the camera to the pole.
  useCheckSetting("startrails", (setting) => {
    const latitude = settingNumber(setting, "latitude_deg", watch.latitude_deg);
    setRunning(false);
    setLook(latitude < 0 ? "south" : "north");
    setWatch({
      latitude_deg: latitude,
      open_h: settingNumber(setting, "open_h", watch.open_h),
      declination_deg: settingNumber(setting, "declination_deg", watch.declination_deg),
    });
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) change({ open_h: 0 });
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={watch.open_h > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => change({ open_h: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <StartrailsChoices
            latitude={watch.latitude_deg}
            look={look}
            onPlace={(place) => {
              change({ latitude_deg: PLACES[place] });
              setLook(PLACE_LOOK[place]);
            }}
            onLook={setLook}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SkyView watch={watch} look={look} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DomeView watch={watch} look={look} />
            <figcaption className="text-center text-caption text-muted">{p("dome_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StartrailsSliders
            watch={watch}
            onWatch={change}
            onHold={() => setRunning(false)}
            onOpen={(hours) => {
              setRunning(false);
              change({ open_h: hours });
            }}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <NowLine watch={watch} turned={shown.turned_deg} look={look} />
          <StartrailsTiles watch={watch} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
