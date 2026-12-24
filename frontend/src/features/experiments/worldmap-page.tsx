import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WorldmapRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/worldmap";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  flight,
  HOME,
  LAT_LIMITS,
  MAPS,
  nearestPlace,
  unproject,
  type MapName,
  type Piece,
  type Point,
  type WorldmapFigures,
} from "./simulate/worldmap";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WorldmapComputed, WorldmapModel, WorldmapTrick } from "./worldmap-sections";
import { MapView, type Show } from "./worldmap-views";

const PIECES: readonly Piece[] = ["greenland", "africa", "south_america", "australia"];
const SHOWS: readonly Show[] = ["none", "circles", "flight"];
/** Where "to the equator" lays a piece: south of Africa's middle. */
const EQUATOR: Point = [19, 0];
/** How long a piece slides there or home, s. */
const SLIDE_S = 1.6;
/** The preview's round: there, a rest, back, a rest, s. */
const PREVIEW_S = 10;
/** The longitude slider's ends, degrees. */
const LON_DEG = 150;
/** Nearer to 1 than this, a size or a shape counts as true. */
const TRUE_SIZE = 0.005;
const TRUE_SHAPE = 0.01;
const WAYS = flight(1);

/** Everything the reader sets: the map, the piece, where its centre lies, what is drawn over the map. */
interface Setup {
  map: MapName;
  piece: Piece;
  place: Point;
  show: Show;
}

/** A piece on its way from one place to another, and for how long already, s. */
interface Slide {
  from: Point;
  to: Point;
  t: number;
}

function startOf(start: WorldmapRequest): Setup {
  return { map: start.map, piece: start.piece, place: [start.lon_deg, start.lat_deg], show: start.show };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const piece = PIECES.find((p) => p === setting.piece) ?? current.piece;
  const wished: Point = [
    settingNumber(setting, "lon_deg", current.place[0]),
    settingNumber(setting, "lat_deg", current.place[1]),
  ];
  return {
    map: MAPS.find((m) => m === setting.map) ?? current.map,
    piece,
    place: nearestPlace(piece, wished),
    show: SHOWS.find((s) => s === setting.show) ?? current.show,
  };
}

/** The place a share of the way from one to the other, slow at both ends. */
function between([a, b]: Point, [c, d]: Point, share: number): Point {
  const s = (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, share)))) / 2;
  return [a + s * (c - a), b + s * (d - b)];
}

const same = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1];

/**
 * Greenland is not that big (`experiments.worldmap`): three world maps, a piece of land to push about them
 * and what it becomes, from the browser port (`simulate/worldmap.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WorldmapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.worldmap as WorldmapRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="worldmap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.worldmap.at.wall")}</p>
          <p>{t("experiments.worldmap.at.you")}</p>
        </>
      }
      whatHappens={<WorldmapModel />}
      computed={<WorldmapComputed />}
      sweetSpot={<WorldmapTrick />}
    >
      {start ? <WorldmapPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Greenland sliding down to the equator and home again, for the overview. */
export function WorldmapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.worldmap as WorldmapRequest | undefined;
  return start ? <WorldmapRound start={start} paused={paused} /> : <PreviewPending />;
}

function WorldmapRound({ start, paused = false }: { start: WorldmapRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % PREVIEW_S));
  const { map, piece, show } = startOf(start);
  const there = clock < PREVIEW_S / 2 ? (clock - 0.5) / 3 : 1 - (clock - PREVIEW_S / 2 - 0.5) / 3;
  return <MapView name={map} piece={piece} place={between(HOME[piece], EQUATOR, there)} show={show} />;
}

/** What the map does to the piece, in words. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: WorldmapFigures,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.worldmap.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { growth, centre } = shown;
  const piece = t(`experiments.worldmap.play.pieces.${setup.piece}`);
  const stretch = centre.long / centre.short;
  const lines = [
    Math.abs(growth - 1) < TRUE_SIZE
      ? s("size_true", { piece })
      : s("size", { piece, times: n(growth, growth < 2 ? 2 : 1) }),
    stretch - 1 < TRUE_SHAPE ? s("shape_true") : s("shape", { times: n(stretch, 2) }),
  ];
  if (setup.piece !== "africa")
    lines.push(s("fits", { here: n(shown.africa_drawn, 1), real: n(shown.africa_true, 1) }));
  if (setup.show === "flight") lines.push(s("flight", { great: n(WAYS.great_km, 0), rhumb: n(WAYS.rhumb_km, 0) }));
  return lines.join(" ");
}

/** The piece's place, what the map does to it and the figures, in the column beside the view. */
function WorldmapControls({
  setup,
  shown,
  onPlace,
}: {
  setup: Setup;
  shown: WorldmapFigures;
  onPlace: (next: Point) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.worldmap.play.${key}`);
  const [lon, lat] = setup.place;
  const [south, north] = LAT_LIMITS[setup.piece];
  const area = p("million_km2");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <SliderField
        label={p("lat")}
        unit="°"
        value={lat}
        min={south}
        max={north}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("lat_hint")}
        onChange={(v) => onPlace([lon, v])}
      />
      <SliderField
        label={p("lon")}
        unit="°"
        value={lon}
        min={-LON_DEG}
        max={LON_DEG}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("lon_hint")}
        onChange={(v) => onPlace([v, lat])}
      />
      <Figures
        tiles={[
          { key: "true", label: p("true_area"), value: shown.true_km2, digits: 2, unit: area },
          { key: "drawn", label: p("drawn_area"), value: shown.drawn_km2, digits: 2, unit: area },
          { key: "growth", label: p("growth"), value: shown.growth, digits: 2 },
          { key: "stretch", label: p("stretch"), value: shown.centre.long / shown.centre.short, digits: 2 },
          { key: "africa_drawn", label: p("africa_drawn"), value: shown.africa_drawn, digits: 1 },
          { key: "africa_true", label: p("africa_true"), value: shown.africa_true, digits: 1 },
        ]}
      />
    </>
  );
}

/** The map, the piece and what is drawn over the map, above the view. */
function WorldmapChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.worldmap.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("map")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.map}
        onChange={(map: MapName) => onSetup({ ...setup, map })}
        options={MAPS.map((value) => ({ value, label: p(`maps.${value}`) }))}
      />
      <ToggleGroup
        label={p("piece")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.piece}
        onChange={(piece: Piece) => onSetup({ ...setup, piece, place: HOME[piece] })}
        options={PIECES.map((value) => ({ value, label: p(`pieces.${value}`) }))}
      />
      <ToggleGroup
        label={p("show")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.show}
        onChange={(show: Show) => onSetup({ ...setup, show })}
        options={SHOWS.map((value) => ({ value, label: p(`shows.${value}`) }))}
      />
    </>
  );
}

function WorldmapPlay({ start }: { start: WorldmapRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(() => startOf(start));
  const [slide, setSlide] = useState<Slide | null>(null);
  const { map, piece, place, show } = setup;
  const shown = useMemo(() => figures(map, piece, ...place), [map, piece, place]);

  useFrameLoop(slide !== null, (dt) => {
    if (!slide) return;
    const gone = slide.t + dt;
    const wished = gone < SLIDE_S ? between(slide.from, slide.to, gone / SLIDE_S) : slide.to;
    setSetup((now) => ({ ...now, place: nearestPlace(now.piece, wished) }));
    setSlide(gone < SLIDE_S ? { ...slide, t: gone } : null);
  });

  /** Anything the reader sets: a piece on its way stays where the hand or the choice has it. */
  const change = (next: Setup) => {
    setSlide(null);
    setSetup(next);
  };
  const lay = (wished: Point) => change({ ...setup, place: nearestPlace(piece, wished) });
  /** Slides the piece, or for a reader who asked for reduced motion lays it there at once. */
  const slideTo = (to: Point) => (startsRunning() ? setSlide({ from: place, to, t: 0 }) : lay(to));

  // A check case's "Set it up": its map, Greenland at its place, and what is drawn over the map.
  useCheckSetting("worldmap", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.worldmap.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={same(place, EQUATOR)} onClick={() => slideTo(EQUATOR)}>
            {p("equator")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={same(place, HOME[piece])}
            onClick={() => slideTo(HOME[piece])}
          >
            {p("home")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <WorldmapChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <MapView
              name={map}
              piece={piece}
              place={place}
              show={show}
              onPiece={(target) => lay(unproject(map, target, place))}
            />
            <figcaption className="text-center text-caption text-muted">{p(`captions.${show}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WorldmapControls setup={setup} shown={shown} onPlace={lay} />
        </div>
      </div>
    </WidgetCard>
  );
}
