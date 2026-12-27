import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StereoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stereo";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BASE_LEAST,
  BASE_MOST,
  LEAD_MOST,
  LEVEL_MOST,
  SEAT_MOST,
  STRAIGHT_PERCENT,
  figures,
  type Stereo,
  type StereoFigures,
} from "./simulate/stereo";
import { SIDE } from "./stage";
import { StereoComputed, StereoModel, StereoTrick } from "./stereo-sections";
import { useSinger } from "./stereo-sound";
import { SceneView, SeatChart } from "./stereo-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Below this shift, percent, the voice counts as in the middle, and as near the end as in the loudspeaker: it would be
 *  written so. */
const ROUNDED = 0.5;
/** The preview: the seat's way to either side, cm, and how long there and back takes, s. */
const PREVIEW = { cm: 30, period: 10 } as const;

const clamp = (v: number, most: number) => Math.min(most, Math.max(-most, v));

/**
 * The voice between the speakers (`experiments.stereo`): two loudspeakers from above, a seat to be moved, a difference in
 * level and in time, and where the voice then stands, from the browser port (`simulate/stereo.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until the reader asks, and nothing is
 * stored.
 */
export function StereoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stereo as StereoRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="stereo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stereo.at.voice")}</p>
          <p>{t("experiments.stereo.at.try")}</p>
        </>
      }
      whatHappens={<StereoModel start={start} />}
      computed={<StereoComputed />}
      sweetSpot={<StereoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StereoPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The listener going to and fro, the voice running ahead to the nearer loudspeaker, for the overview. */
export function StereoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stereo as StereoRequest | undefined;
  return start ? <MovingSeat start={start} paused={paused} /> : <PreviewPending />;
}

function MovingSeat({ start, paused }: { start: Stereo; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.period));
  const room = { ...start, seat_cm: PREVIEW.cm * Math.sin((2 * Math.PI * clock) / PREVIEW.period) };
  return <SceneView room={room} shown={figures(room)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: where the voice stands, and whether the first sound alone decides it. */
function statusOf(p: Say, shown: StereoFigures, locale: string): string {
  const side = shown.shift > 0 ? "right" : "left";
  const size = Math.abs(shown.shift);
  if (shown.first) return p(`status.first_${side}`, { ms: formatNumber(Math.abs(shown.lead_ms), 2, locale) });
  if (size < ROUNDED) return p("status.middle");
  if (size > 100 - ROUNDED) return p(`status.at_${side}`);
  return p(`status.${side}`, { p: formatNumber(size, 0, locale) });
}

/** The seat, both differences and the loudspeakers' distance. */
function StereoSliders({ room, onRoom }: { room: Stereo; onRoom: (next: Stereo) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stereo.play.${key}`);
  return (
    <>
      <SliderField
        label={p("seat")}
        unit="cm"
        value={room.seat_cm}
        min={-SEAT_MOST}
        max={SEAT_MOST}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("seat_hint")}
        onChange={(v) => onRoom({ ...room, seat_cm: clamp(v, SEAT_MOST) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={room.level_db}
        min={-LEVEL_MOST}
        max={LEVEL_MOST}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("level_hint")}
        onChange={(v) => onRoom({ ...room, level_db: clamp(v, LEVEL_MOST) })}
      />
      <SliderField
        label={p("lead")}
        unit="ms"
        value={room.lead_ms}
        min={-LEAD_MOST}
        max={LEAD_MOST}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("lead_hint")}
        onChange={(v) => onRoom({ ...room, lead_ms: clamp(v, LEAD_MOST) })}
      />
      <SliderField
        label={p("base")}
        unit="m"
        value={room.base_m}
        min={BASE_LEAST}
        max={BASE_MOST}
        step={0.1}
        digits={1}
        marks={[2.5]}
        hint={p("base_hint")}
        onChange={(v) => onRoom({ ...room, base_m: Math.min(BASE_MOST, Math.max(BASE_LEAST, v)) })}
      />
    </>
  );
}

/** The figures beside the drawing. */
function StereoTiles({ shown }: { shown: StereoFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stereo.play.${key}`);
  const beyond = !shown.first && Math.abs(shown.shift) > STRAIGHT_PERCENT + ROUNDED;
  const alone = shown.first ? p("first_note") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "place",
          label: p("place_tile"),
          value: shown.place_cm,
          digits: 0,
          unit: "cm",
          note: beyond ? p("beyond_note") : undefined,
        },
        { key: "lead", label: p("lead_tile"), value: shown.lead_ms, digits: 2, unit: "ms" },
        { key: "level", label: p("level_tile"), value: shown.level_db, digits: 1, unit: "dB" },
        {
          key: "by_time",
          label: p("by_time_tile"),
          value: shown.first ? null : shown.by_time,
          digits: 0,
          unit: "%",
          note: alone,
        },
        {
          key: "by_level",
          label: p("by_level_tile"),
          value: shown.first ? null : shown.by_level,
          digits: 0,
          unit: "%",
          note: alone,
        },
        { key: "edge", label: p("edge_tile"), value: shown.edge_cm, digits: 0, unit: "cm" },
      ]}
    />
  );
}

function StereoPlay({ start }: { start: Stereo }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [room, setRoom] = useState<Stereo>(start);
  const [soundOn, setSound] = useState(false);
  const singer = useSinger(soundOn, room.level_db, room.lead_ms);
  const shown = figures(room);

  // A check case's "Set it up": its seat, its differences, its loudspeakers.
  useCheckSetting("stereo", (setting) => {
    setRoom({
      base_m: settingNumber(setting, "base_m", room.base_m),
      seat_cm: settingNumber(setting, "seat_cm", room.seat_cm),
      level_db: settingNumber(setting, "level_db", room.level_db),
      lead_ms: settingNumber(setting, "lead_ms", room.lead_ms),
    });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.stereo.play.${key}`, o);
  const balance = shown.balance_db;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton labels={{ restart: p("again") }} onClick={() => setRoom(start)} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={balance === null}
              onClick={() => balance !== null && setRoom({ ...room, level_db: balance })}
            >
              {p("balance")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRoom({ ...room, level_db: shown.even_db, lead_ms: shown.even_ms })}
            >
              {p("even")}
            </Button>
          </div>
          <p className="text-caption text-muted">{balance === null ? p("balance_none") : p("back_hint")}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView room={room} shown={shown} onSeat={(cm) => setRoom({ ...room, seat_cm: clamp(cm, SEAT_MOST) })} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SeatChart room={room} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stereo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, shown, locale)}
          </p>
          <StereoSliders room={room} onRoom={setRoom} />
          <StereoTiles shown={shown} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={singer.available} hint={p("sound_hint")} />
        </div>
      </div>
    </WidgetCard>
  );
}
