import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PegboardRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pegboard";
import { ExhibitFrame } from "./exhibit-frame";
import { PegboardComputed, PegboardModel, PegboardTrick } from "./pegboard-sections";
import { BoardView, type Hand, type Place } from "./pegboard-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  cross,
  fault,
  figures,
  halves,
  LAST_NAIL,
  LOOKS,
  SHAPES,
  type AreaFigures,
  type Bands,
  type Look,
  type Nail,
  type Shape,
} from "./simulate/pegboard";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SHAPE_NAMES: readonly Shape[] = ["fish", "star", "splinter", "frame", "round"];
/** How long the preview shows each of the looks, s. */
const PREVIEW_LOOK_S = 3;
/** How many corners a shape by lot tries to move; most of them cannot go where the lot says. */
const LOTS = 60;

/**
 * Counting an area (`experiments.pegboard`): a rubber band on a board of nails, and its area from the nails inside and on it, from the browser
 * port (`simulate/pegboard.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PegboardPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pegboard as PegboardRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pegboard"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pegboard.at.board")}</p>
          <p>{t("experiments.pegboard.at.you")}</p>
        </>
      }
      whatHappens={<PegboardModel />}
      computed={<PegboardComputed />}
      sweetSpot={<PegboardTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PegboardPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fish with its nails, its triangles and its pieces of discs in turn, for the overview. */
export function PegboardPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pegboard as PegboardRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (LOOKS.length * PREVIEW_LOOK_S)));
  if (!start) return <PreviewPending />;
  const look = LOOKS[Math.min(LOOKS.length - 1, Math.floor(clock / PREVIEW_LOOK_S))];
  return <BoardView bands={SHAPES[start.shape]} look={look} />;
}

/** The bands with one of their corners on another nail. */
const moved = (bands: Bands, { band, corner }: Place, to: Nail): Bands =>
  bands.map((nails, k) => (k === band ? nails.map((nail, i) => (i === corner ? to : nail)) : nails));

/** The bands with a new corner on the side that begins at `corner`. */
const pulled = (bands: Bands, { band, corner }: Place, to: Nail): Bands =>
  bands.map((nails, k) => (k === band ? [...nails.slice(0, corner + 1), to, ...nails.slice(corner + 1)] : nails));

/** The bands without the corners at which they do not bend. */
const tidy = (bands: Bands): Bands =>
  bands.map((nails) =>
    nails.filter((nail, i) => cross(nails.at(i - 1) ?? nail, nail, nails[(i + 1) % nails.length]) !== 0),
  );

/** The fish with corner after corner on a nail drawn by lot, wherever the band allows it. */
function byLot(): Bands {
  const lot = (count: number) => Math.floor(Math.random() * count);
  let bands = SHAPES.fish;
  for (let k = 0; k < LOTS; k += 1) {
    const next = moved(bands, { band: 0, corner: lot(bands[0].length) }, [lot(LAST_NAIL + 1), lot(LAST_NAIL + 1)]);
    if (fault(next) === null) bands = next;
  }
  return tidy(bands);
}

/** Where a corner stands that is counted over both bands. */
function placeOf(bands: Bands, chosen: number): Place {
  const outer = bands[0].length;
  return chosen < outer ? { band: 0, corner: chosen } : { band: 1, corner: chosen - outer };
}

/** The bands as they stand, the corner the sliders move, and what the reader does to them. */
function useBands(start: Shape) {
  const [bands, setBands] = useState<Bands>(SHAPES[start]);
  const [chosen, setChosen] = useState(0);
  // A finger can move twice before the page is drawn again: what it moves is the band as it stands by then.
  const live = useRef<Bands>(bands);
  const show = (next: Bands) => {
    live.current = next;
    setBands(next);
  };
  /** Puts the band there if the rule holds for it, and says whether it did. */
  const attempt = (next: Bands) => {
    if (fault(next) !== null) return false;
    show(next);
    return true;
  };
  /** One corner on another nail; on its own nail nothing changes. */
  const move = (place: Place, to: Nail) => {
    const [x, y] = live.current[place.band][place.corner];
    if (x !== to[0] || y !== to[1]) attempt(moved(live.current, place, to));
  };
  const choose = ({ band, corner }: Place) => setChosen((band === 0 ? 0 : live.current[0].length) + corner);
  const hand: Hand = {
    onHold: choose,
    onMove: move,
    onPull: (side, to) => {
      const nails = live.current[side.band];
      const bends = cross(nails[side.corner], to, nails[(side.corner + 1) % nails.length]) !== 0;
      const done = bends && attempt(pulled(live.current, side, to));
      if (done) choose({ band: side.band, corner: side.corner + 1 });
      return done;
    },
    onLetGo: () => {
      const next = tidy(live.current);
      const corners = next.flat().length;
      if (corners === live.current.flat().length) return;
      show(next);
      setChosen((was) => Math.min(was, corners - 1));
    },
  };
  return {
    bands,
    chosen,
    hand,
    choose: setChosen,
    /** The chosen corner on another nail, if the band can go there. */
    put: (to: Nail) => move(placeOf(live.current, chosen), to),
    /** Another shape from its beginning. */
    begin: (next: Bands) => {
      show(next);
      setChosen(0);
    },
  };
}

type Board = ReturnType<typeof useBands>;

/** The count in one sentence, as what is drawn shows it. */
function Verdict({ bands, look, shown }: { bands: Bands; look: Look; shown: AreaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cut = useMemo(() => (look === "halves" ? halves(bands).length : 0), [bands, look]);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const digits = Number.isInteger(shown.counted) ? 0 : 1;
  const words: Record<string, string> = {
    inside: n(shown.inside, 0),
    band: n(shown.on_band, 0),
    half: n(shown.on_band / 2, digits),
    triangles: n(cut, 0),
    area: n(look === "turns" ? shown.turns : shown.counted, digits),
  };
  const key = look === "nails" && shown.holes > 0 ? "hole" : look;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.pegboard.play.status.${key}`, words)}
    </p>
  );
}

/** Which corner the sliders move, and its column and row. */
function Controls({ board }: { board: Board }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pegboard.play.${key}`);
  const { bands, chosen, choose, put } = board;
  const { band, corner } = placeOf(bands, chosen);
  const [x, y] = bands[band][corner];
  const slider = (key: string, value: number, max: number, onChange: (value: number) => void, hint?: string) => (
    <SliderField
      label={p(key)}
      unit=""
      value={value}
      min={1}
      max={max}
      step={1}
      digits={0}
      hint={hint}
      onChange={(v) => onChange(Math.min(max, Math.max(1, Math.round(v))))}
    />
  );
  return (
    <>
      {slider("corner", chosen + 1, bands.flat().length, (v) => choose(v - 1), p("corner_hint"))}
      {slider("column", x + 1, LAST_NAIL + 1, (v) => put([v - 1, y]))}
      {slider("row", y + 1, LAST_NAIL + 1, (v) => put([x, v - 1]))}
    </>
  );
}

/** The two counts, and the area by both ways. */
function PegboardTiles({ shown }: { shown: AreaFigures }) {
  const { t } = useTranslation();
  const tile = (key: "inside" | "on_band" | "counted" | "measured"): Tile => ({
    key,
    label: t(`experiments.pegboard.play.tiles.${key}`),
    value: shown[key],
    digits: Number.isInteger(shown[key]) ? 0 : 1,
  });
  return <Figures tiles={[tile("inside"), tile("on_band"), tile("counted"), tile("measured")]} />;
}

function PegboardPlay({ start }: { start: PegboardRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pegboard.play.${key}`);
  const board = useBands(start.shape);
  const [look, setLook] = useState<Look>(start.look);
  const { bands, chosen, hand, begin } = board;
  // The circle is compared with the band as it starts, not with what the reader makes of it.
  const circle = bands === SHAPES.round;
  const shown = useMemo(() => figures(bands), [bands]);

  // A check case's "Set it up": its shape from the beginning, and what is drawn into it.
  useCheckSetting("pegboard", (setting) => {
    begin(SHAPES[SHAPE_NAMES.find((name) => name === setting.shape) ?? start.shape]);
    setLook(LOOKS.find((name) => name === setting.look) ?? look);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={() => begin(byLot())} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div role="group" aria-label={p("shapes")} className="flex flex-wrap gap-2">
            {SHAPE_NAMES.map((name) => (
              <Button key={name} variant="secondary" size="sm" onClick={() => begin(SHAPES[name])}>
                {p(`shape.${name}`)}
              </Button>
            ))}
          </div>
          <ToggleGroup
            label={p("look")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={look}
            onChange={setLook}
            options={LOOKS.map((name) => ({ value: name, label: p(`looks.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BoardView bands={bands} look={look} circle={circle} chosen={chosen} hand={hand} />
            <figcaption className="text-center text-caption text-muted">
              {p(`caption.${look}`)} {circle && p("circle")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Verdict bands={bands} look={look} shown={shown} />
          <Controls board={board} />
          <PegboardTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
