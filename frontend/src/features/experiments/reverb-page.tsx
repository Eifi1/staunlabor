import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ReverbRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/reverb";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning } from "./play";
import { RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ReverbComputed, ReverbModel, ReverbTrick } from "./reverb-sections";
import { useRoomSound } from "./reverb-sound";
import { DecayChart, HallView } from "./reverb-views";
import {
  dotsS,
  figures,
  flights,
  FOLLOWED,
  levelDb,
  MATERIALS,
  seats,
  type Material,
  type ReverbFigures,
  type Room,
} from "./simulate/reverb";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The rooms the buttons set: the page's church, the same a fifth as large, the Leipzig Gewandhaus as Sabine
 *  gives it with its full audience, and a living room with two people and a sofa's cushions. */
const ROOMS = {
  church: { length_m: 30, width_m: 14, height_m: 12, walls: "brick", ceiling: "plaster", floor: "wood" },
  fifth: { length_m: 6, width_m: 2.8, height_m: 2.4, walls: "brick", ceiling: "plaster", floor: "wood" },
  hall: { length_m: 38, width_m: 19, height_m: 15.8, walls: "plaster", ceiling: "plaster", floor: "wood" },
  living: { length_m: 5, width_m: 4, height_m: 2.5, walls: "plaster", ceiling: "plaster", floor: "carpet" },
} as const satisfies Record<string, Omit<Room, "people" | "cushions_m2">>;
const INSIDE = {
  church: { people: 0, cushions_m2: 0 },
  fifth: { people: 0, cushions_m2: 0 },
  hall: { people: 1597, cushions_m2: 0 },
  living: { people: 2, cushions_m2: 8 },
} as const;
type RoomName = keyof typeof ROOMS;
const ROOM_NAMES = Object.keys(ROOMS) as RoomName[];
const roomOf = (name: RoomName): Room => ({ ...ROOMS[name], ...INSIDE[name] });

const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
const STUFFS = Object.keys(MATERIALS) as Material[];
const SIZES = {
  length_m: { lowest: 2, highest: 60, mark: 30 },
  width_m: { lowest: 2, highest: 40, mark: 14 },
  height_m: { lowest: 2, highest: 30, mark: 12 },
} as const;
const CUSHIONS = { lowest: 0, highest: 500 } as const;
/** From this share of the surface on, Eyring's time is given beside Sabine's. */
const SOFT = 0.2;
/** The preview runs at a fiftieth of real time and claps again after six seconds. */
const PREVIEW = { rate: 0.02, loop: 6, still: 2 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isMaterial = (v: unknown): v is Material => typeof v === "string" && Object.hasOwn(MATERIALS, v);

/** The room with as many of its people as floor and galleries still hold. */
const filled = (r: Room): Room => ({ ...r, people: Math.min(r.people, seats(r)) });

/** The room a check case asks for, over the reader's. */
function roomFrom(current: Room, setting: CheckSetting): Room {
  const n = (key: "length_m" | "width_m" | "height_m" | "people" | "cushions_m2") =>
    settingNumber(setting, key, current[key]);
  const stuff = (key: "walls" | "ceiling" | "floor") => {
    const asked = setting[key];
    return isMaterial(asked) ? asked : current[key];
  };
  return filled({
    length_m: n("length_m"),
    width_m: n("width_m"),
    height_m: n("height_m"),
    walls: stuff("walls"),
    ceiling: stuff("ceiling"),
    floor: stuff("floor"),
    people: Math.round(n("people")),
    cushions_m2: n("cushions_m2"),
  });
}

/**
 * How long a hall rings on (`experiments.reverb`): the reader claps in a room,
 * makes it larger or smaller, lines it and seats people in it; bits of sound fly
 * from face to face and lose energy at each, from the browser port
 * (`simulate/reverb.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function ReverbPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.reverb as ReverbRequest | undefined) ?? null;
  const [chosen, setRoom] = useState<Room | null>(null);
  const room = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="reverb"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.reverb.at.clap")}</p>
          <p>{t("experiments.reverb.at.hits")}</p>
          <p>{t("experiments.reverb.at.question")}</p>
        </>
      }
      whatHappens={<ReverbModel />}
      computed={<ReverbComputed />}
      sweetSpot={<ReverbTrick />}
    >
      {defaults.isPending || !room ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ReverbPlay room={room} onRoom={setRoom} />
      )}
    </ExhibitFrame>
  );
}

/** One clap after another in the church, fifty times slower, for the overview. */
export function ReverbPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.reverb as ReverbRequest | undefined;
  return start ? <ReverbPlay room={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long it rings and how often the sound hits, then what the people do and Eyring says. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  room: Room,
  shown: ReverbFigures,
  locale: string,
): string {
  const time = (v: number) => formatNumber(v, v < 1 ? 2 : 1, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.reverb.play.status.${key}`, values);
  const lines = [
    s("rings", {
      time: time(shown.sabine_s),
      hits: formatNumber(shown.hits, 0, locale),
      rate: formatNumber(shown.hits_s, 0, locale),
    }),
  ];
  if (room.people > 0) lines.push(s("empty", { time: time(shown.empty_s) }));
  if (shown.eyring_s === null) lines.push(s("full"));
  else if (shown.share >= SOFT) lines.push(s("soft", { time: time(shown.eyring_s) }));
  return lines.join(" ");
}

/** The three materials, each a choice from the same list. */
function Linings({ room, onRoom }: { room: Room; onRoom: (next: Room) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reverb.play.${key}`);
  return (["walls", "ceiling", "floor"] as const).map((face) => (
    <Select
      key={face}
      label={p(face)}
      value={room[face]}
      onChange={(e) => isMaterial(e.target.value) && onRoom({ ...room, [face]: e.target.value })}
    >
      {STUFFS.map((stuff) => (
        <option key={stuff} value={stuff}>
          {p(`materials.${stuff}`)}
        </option>
      ))}
    </Select>
  ));
}

/** The people, the cushions, the room's size and linings, what is seen and the figures, beside the views. */
function ReverbControls({
  room,
  onRoom,
  shown,
  dots,
}: {
  room: Room;
  onRoom: (next: Room) => void;
  shown: ReverbFigures;
  dots: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.reverb.play.${key}`, o);
  const digits = shown.sabine_s < 1 ? 2 : 1;
  return (
    <>
      <SliderField
        label={p("people")}
        unit=""
        value={room.people}
        min={0}
        max={shown.seats}
        step={1}
        digits={0}
        hint={p("people_hint")}
        onChange={(v) => onRoom({ ...room, people: Math.round(clamp(v, 0, shown.seats)) })}
      />
      <SliderField
        label={p("cushions")}
        unit="m²"
        value={room.cushions_m2}
        min={CUSHIONS.lowest}
        max={CUSHIONS.highest}
        step={1}
        digits={0}
        hint={p("cushions_hint")}
        onChange={(v) => onRoom({ ...room, cushions_m2: clamp(v, CUSHIONS.lowest, CUSHIONS.highest) })}
      />
      {(["length_m", "width_m", "height_m"] as const).map((side) => (
        <SliderField
          key={side}
          label={p(side)}
          unit="m"
          value={room[side]}
          min={SIZES[side].lowest}
          max={SIZES[side].highest}
          step={0.1}
          digits={1}
          marks={[SIZES[side].mark]}
          onChange={(v) => onRoom({ ...room, [side]: clamp(v, SIZES[side].lowest, SIZES[side].highest) })}
        />
      ))}
      <Linings room={room} onRoom={onRoom} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, room, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "sabine", label: p("sabine"), value: shown.sabine_s, digits, unit: "s" },
          { key: "eyring", label: p("eyring"), value: shown.eyring_s, digits, unit: "s" },
          { key: "dots", label: p("dots"), value: dots, digits, unit: "s" },
          { key: "open", label: p("open"), value: shown.open_m2, digits: 0, unit: "m²" },
          { key: "surface", label: p("surface"), value: shown.surface_m2, digits: 0, unit: "m²" },
          { key: "path", label: p("path"), value: shown.path_m, digits: 1, unit: "m" },
        ]}
      />
    </>
  );
}

/** The clap's clock: the seconds since it (null before the first), whether it runs, and which clap it is. */
function useClap(end: number, preview: boolean, paused: boolean) {
  const [clock, setClock] = useState<number | null>(preview ? PREVIEW.still * PREVIEW.rate : null);
  const [running, setRunning] = useState(false);
  const [clap, setClap] = useState(0);
  // The motion a reader asked to have reduced starts slowed down, where the dots glide and do not flicker.
  const [speed, setSpeed] = useState<Speed>(() => (startsRunning() ? 1 : 0.05));
  // The same clock for the sound, which reads it as it starts.
  const clockS = useRef(0);
  const moveTo = (s: number | null) => {
    clockS.current = s ?? 0;
    setClock(s);
  };
  useFrameLoop(preview ? !paused : running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.rate) % (PREVIEW.loop * PREVIEW.rate));
      return;
    }
    const next = Math.min(end, clockS.current + dt * speed);
    moveTo(next);
    if (next >= end) setRunning(false);
  });
  const start = () => {
    moveTo(0);
    setClap((n) => n + 1);
    setRunning(true);
  };
  const quiet = () => {
    moveTo(null);
    setRunning(false);
  };
  return { clock, clockS, running, setRunning, clap, speed, setSpeed, start, quiet };
}

function ReverbPlay({
  room,
  onRoom,
  preview = false,
  paused = false,
}: { room: Room; onRoom?: (next: Room) => void } & PreviewMode) {
  const { t } = useTranslation();
  const shown = useMemo(() => figures(room), [room]);
  const ways = useMemo(() => flights(room), [room]);
  const dots = useMemo(() => dotsS(ways), [ways]);
  const end = FOLLOWED * shown.sabine_s;
  const { clock, clockS, running, setRunning, clap, speed, setSpeed, start, quiet } = useClap(end, preview, paused);
  const [soundOn, setSound] = useState(false);
  const heard = soundOn && !preview && speed === 1;
  const sound = useRoomSound(heard, running, shown.sabine_s, clap, clockS);

  /** Any change to the room: silent again, until the next clap. */
  const change = (next: Room) => {
    quiet();
    onRoom?.(filled(next));
  };

  // A check case's "Set it up": its room and the people in it.
  useCheckSetting("reverb", (setting) => {
    if (preview || !onRoom) return false;
    change(roomFrom(room, setting));
    return true;
  });

  const scene = <HallView room={room} ways={ways} clock={clock} level={clock === null ? 0 : levelDb(ways, clock)} />;
  if (preview || !onRoom) return scene;

  const p = (key: string) => t(`experiments.reverb.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={start}>
            {p("clap")}
          </Button>
          {clock !== null && clock < end && (
            <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("rooms")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={ROOM_NAMES.find((name) => sameBuild(roomOf(name), room)) ?? ""}
            onChange={(name: string) => change(roomOf(name as RoomName))}
            options={ROOM_NAMES.map((name) => ({ value: name as string, label: p(`room_names.${name}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DecayChart shown={shown} ways={ways} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.reverb.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ReverbControls room={room} onRoom={change} shown={shown} dots={dots} />
        </div>
      </div>
    </WidgetCard>
  );
}
