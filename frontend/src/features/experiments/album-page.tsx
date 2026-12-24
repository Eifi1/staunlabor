import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FastForward, PackageOpen, Shuffle } from "lucide-react";
import { Button, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AlbumComputed, AlbumModel, AlbumTrick, type Setting } from "./album-sections";
import { AlbumView, EXPECTED_HUE, FILL_HUE, type Opened } from "./album-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/album";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  FEWEST_STICKERS,
  MOST_COLLECTORS,
  MOST_PACKET,
  MOST_ROUNDS,
  MOST_STICKERS,
  collect,
  contents,
  each,
  share,
  spread,
  type Collection,
} from "./simulate/album";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** What a press opens, packets each: one, ten. */
const PRESSES = [1, 10] as const;

/** The chart: its packets reach past the mean by this much, in at most this many points. */
const CHART_REACH = 1.6;
const CHART_POINTS = 300;

/** The preview: the exhibit's album, alone, this many packets a second, the
 *  full album held a moment, then the next; its first frame some hundred
 *  packets in, the album half full. */
const PREVIEW_RATE = 40;
const PREVIEW_HOLD_S = 2;
const PREVIEW_START_S = 2.5;

/** The page's price slider, francs a packet. */
const PRICE = { min: 0.1, max: 5, step: 0.05 } as const;

/** What the reader's collection has come to, for the figures and the status line. */
interface Tally {
  rounds: number;
  filled: number;
  places: number;
  doubles: number;
}

function tallyOf(setting: Setting, run: Collection): Tally {
  const rounds = run.filled.length;
  const filled = rounds > 0 ? run.filled[rounds - 1] : 0;
  const places = setting.stickers * setting.collectors;
  return { rounds, filled, places, doubles: setting.packet * setting.collectors * rounds - filled };
}

/** The last round: every sticker it brought, and the reader's own packet,
 *  each sticker marked whether it filled a place. */
function lastRound(setting: Setting, seed: number, rounds: number): { fresh: number[]; opened: Opened[] } {
  if (rounds === 0) return { fresh: [], opened: [] };
  const { stickers, packet, collectors } = setting;
  const before = collect(stickers, packet, collectors, seed, rounds - 1).copies;
  const packets = Array.from({ length: collectors }, (_, who) =>
    contents(stickers, packet, seed, collectors * (rounds - 1) + who),
  );
  const opened = packets[0].map((s) => ({ sticker: s + 1, fresh: before[s] < collectors }));
  return { fresh: packets.flat(), opened };
}

/**
 * The sticker album (`experiments.album`): packets opened one, ten or all at a
 * press into an album drawn with every place, alone or with friends who swap,
 * from the seeded generator of the browser port (`simulate/album.ts`, held to
 * the engine by `simulate.test.ts`); the share filled against the packets, and
 * the expectation held back until the album is full or the reader asks. No
 * route.
 */
export function AlbumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.album;
  const [settingHere, setSetting] = useState<Setting | null>(null);
  const [priceHere, setPrice] = useState<number | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  const [opened, setOpened] = useState(0);
  const held = useHeld();
  const setting =
    settingHere ?? (data ? { stickers: data.stickers, packet: data.packet, collectors: data.collectors } : null);
  const price = priceHere ?? data?.price_chf ?? 1;
  const seed = seedHere ?? data?.seed ?? 0;
  // A check case's "Set it up": the album, a packet, the group and, for a case
  // that opens packets, how many each. A case is an answer asked for, so the
  // held one comes out with it.
  useCheckSetting("album", (asked) => {
    if (!setting) return false;
    setSetting({
      stickers: Math.round(settingNumber(asked, "stickers", setting.stickers)),
      packet: Math.round(settingNumber(asked, "packet", setting.packet)),
      collectors: Math.round(settingNumber(asked, "collectors", setting.collectors)),
    });
    setOpened(Math.min(MOST_ROUNDS, Math.round(settingNumber(asked, "rounds", 0))));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="album"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.album.at.album")}</p>
          <p>{t("experiments.album.at.buy")}</p>
          <p>{t("experiments.album.at.question")}</p>
        </>
      }
      whatHappens={<AlbumModel />}
      computed={<AlbumComputed />}
      sweetSpot={<AlbumTrick setting={setting ?? { stickers: 680, packet: 5, collectors: 1 }} />}
    >
      {defaults.isPending || !data || !setting ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AlbumPlay
          setting={setting}
          price={price}
          seed={seed}
          first={data.seed}
          opened={opened}
          held={held}
          onSetting={(next) => {
            setSetting(next);
            setOpened(0);
          }}
          onPrice={setPrice}
          onOpen={setOpened}
          onNew={() => {
            setSeed((seed + 1) >>> 0);
            setOpened(0);
          }}
        />
      )}
    </ExhibitFrame>
  );
}

/** The two cards of "Try it", over one collection. */
function AlbumPlay({
  setting,
  price,
  seed,
  first,
  opened,
  held,
  onSetting,
  onPrice,
  onOpen,
  onNew,
}: {
  setting: Setting;
  price: number;
  seed: number;
  first: number;
  opened: number;
  held: Held;
  onSetting: (next: Setting) => void;
  onPrice: (next: number) => void;
  onOpen: (rounds: number) => void;
  onNew: () => void;
}) {
  const { stickers, packet, collectors } = setting;
  const run = useMemo(
    () => collect(stickers, packet, collectors, seed, opened),
    [stickers, packet, collectors, seed, opened],
  );
  const rounds = useMemo(() => each(stickers, packet), [stickers, packet]);
  const expected = rounds[collectors - 1];
  // A press that fills every album lets the answer out: the reader has seen
  // what it took.
  const open = (more: number) => {
    const next = collect(stickers, packet, collectors, seed, Math.min(MOST_ROUNDS, run.filled.length + more));
    onOpen(next.filled.length);
    if (next.full !== null) held.show();
  };
  const toEnd = () => {
    onOpen(collect(stickers, packet, collectors, seed, MOST_ROUNDS).filled.length);
    held.show();
  };
  return (
    <>
      <FillCard
        setting={setting}
        price={price}
        seed={seed}
        run={run}
        expected={expected}
        held={held}
        onSetting={onSetting}
        onPrice={onPrice}
        onOpen={open}
        onEnd={toEnd}
        onNew={onNew}
      />
      <ShareCard setting={setting} seed={seed} first={first} run={run} expected={expected} held={held} />
    </>
  );
}

/** The album, packets opened at a press, the controls and the figures. */
function FillCard({
  setting,
  price,
  seed,
  run,
  expected,
  held,
  onSetting,
  onPrice,
  onOpen,
  onEnd,
  onNew,
}: {
  setting: Setting;
  price: number;
  seed: number;
  run: Collection;
  expected: number;
  held: Held;
  onSetting: (next: Setting) => void;
  onPrice: (next: number) => void;
  onOpen: (more: number) => void;
  onEnd: () => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tally = tallyOf(setting, run);
  const { stickers, packet, collectors } = setting;
  const last = useMemo(() => lastRound(setting, seed, tally.rounds), [setting, seed, tally.rounds]);
  const sd = useMemo(() => (collectors === 1 ? spread(stickers, packet).sd : null), [stickers, packet, collectors]);
  const full = run.full !== null;
  const p = (key: string) => t(`experiments.album.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {PRESSES.map((more) => (
            <Button
              key={more}
              size="sm"
              variant={more === PRESSES[0] ? undefined : "secondary"}
              disabled={full}
              aria-label={p(more === PRESSES[0] ? "open_one" : "open_ten")}
              onClick={() => onOpen(more)}
            >
              {more === PRESSES[0] && <PackageOpen className="size-4" aria-hidden />}+{formatNumber(more, 0, locale)}
            </Button>
          ))}
          <Button variant="secondary" size="sm" disabled={full} onClick={onEnd}>
            <FastForward className="size-4" aria-hidden />
            {p("end")}
          </Button>
          <IconAction icon={Shuffle} label={p("new")} variant="secondary" onClick={onNew} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SettingControls setting={setting} price={price} onSetting={onSetting} onPrice={onPrice} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <AlbumView
              stickers={stickers}
              collectors={collectors}
              copies={run.copies}
              fresh={last.fresh}
              opened={last.opened}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.album.play.caption", { rounds: tally.rounds.toLocaleString(locale) })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, setting, tally, full)}
          </p>
        </div>
        <div className={SIDE.column}>
          <FillFigures tally={tally} price={price} expected={expected} sd={sd} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the line under the album says. */
function statusOf(
  t: (key: string, values?: Record<string, unknown>) => string,
  locale: string,
  setting: Setting,
  tally: Tally,
  full: boolean,
): string {
  const p = "experiments.album.play";
  const n = (value: number) => formatNumber(value, 0, locale);
  if (tally.rounds === 0) return t(`${p}.start`);
  const values = {
    rounds: n(tally.rounds),
    filled: n(tally.filled),
    places: n(tally.places),
    doubles: n(tally.doubles),
    stickers: n(setting.packet * setting.collectors * tally.rounds),
    collectors: n(setting.collectors),
    percent: n((100 * tally.filled) / tally.places),
  };
  const who = setting.collectors === 1 ? "alone" : "group";
  return t(`${p}.${full ? "full" : "status"}_${who}`, values);
}

/** The collection's figures; the expectation held until the album is full. */
function FillFigures({
  tally,
  price,
  expected,
  sd,
  held,
}: {
  tally: Tally;
  price: number;
  expected: number;
  sd: number | null;
  held: Held;
}) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.album.figures.${key}`);
  return (
    <>
      <Figures
        tiles={[
          { key: "rounds", label: f("rounds"), value: tally.rounds, digits: 0 },
          { key: "filled", label: f("filled"), value: (100 * tally.filled) / tally.places, digits: 1 },
          { key: "missing", label: f("missing"), value: tally.places - tally.filled, digits: 0 },
          { key: "doubles", label: f("doubles"), value: tally.doubles, digits: 0 },
          { key: "cost", label: f("cost"), value: price * tally.rounds, digits: 2, unit: "CHF" },
          { key: "expected", label: f("expected"), value: expected, digits: 0, held: !held.shown },
          ...(sd === null ? [] : [{ key: "sd", label: f("sd"), value: sd, digits: 0, held: !held.shown }]),
          {
            key: "expected_cost",
            label: f("expected_cost"),
            value: price * expected,
            digits: 2,
            unit: "CHF",
            held: !held.shown,
          },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">{t("experiments.album.play.expected")}</p>
      </HeldAnswer>
    </>
  );
}

/** The album, a packet, the group and the price. */
function SettingControls({
  setting,
  price,
  onSetting,
  onPrice,
}: {
  setting: Setting;
  price: number;
  onSetting: (next: Setting) => void;
  onPrice: (next: number) => void;
}) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.album.setting.${key}`);
  const whole = (key: keyof Setting) => (v: number) => onSetting({ ...setting, [key]: Math.round(v) });
  return (
    <>
      <SliderField
        label={s("stickers")}
        unit=""
        value={setting.stickers}
        min={FEWEST_STICKERS}
        max={MOST_STICKERS}
        step={10}
        digits={0}
        onChange={whole("stickers")}
      />
      <SliderField
        label={s("packet")}
        unit=""
        value={setting.packet}
        min={1}
        max={MOST_PACKET}
        step={1}
        digits={0}
        onChange={whole("packet")}
      />
      <SliderField
        label={s("collectors")}
        unit=""
        value={setting.collectors}
        min={1}
        max={MOST_COLLECTORS}
        step={1}
        digits={0}
        hint={s("collectors_hint")}
        onChange={whole("collectors")}
      />
      <SliderField
        label={s("price")}
        unit="CHF"
        value={price}
        min={PRICE.min}
        max={PRICE.max}
        step={PRICE.step}
        digits={2}
        onChange={onPrice}
      />
    </>
  );
}

/** The share of the albums filled against the packets each: this collection,
 *  and once out the mean of many, dashed, with the packets it takes. */
function ShareCard({
  setting,
  seed,
  first,
  run,
  expected,
  held,
}: {
  setting: Setting;
  seed: number;
  /** The exhibit's first seed: the hint counts the albums from it. */
  first: number;
  run: Collection;
  expected: number;
  held: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { stickers, packet, collectors } = setting;
  const rounds = run.filled.length;
  const span = Math.max(rounds, Math.ceil(CHART_REACH * expected));
  const mean = useMemo(() => share(stickers, packet, collectors, span), [stickers, packet, collectors, span]);
  const rows = useMemo(() => {
    const places = stickers * collectors;
    const step = Math.max(1, Math.ceil(span / CHART_POINTS));
    const at = new Set<number>([rounds, span]);
    for (let x = 0; x <= span; x += step) at.add(x);
    return [...at]
      .sort((a, b) => a - b)
      .map((x) => ({
        x,
        run: x <= rounds ? (100 * (x === 0 ? 0 : run.filled[x - 1])) / places : null,
        mean: 100 * mean[x],
      }));
  }, [stickers, collectors, span, rounds, run, mean]);
  const c = (key: string) => t(`experiments.album.chart.${key}`);
  const series = [
    { key: "run", label: c("run"), color: hue(FILL_HUE), curve: "linear" as const },
    ...(held.shown ? [{ key: "mean", label: c("mean"), color: hue(EXPECTED_HUE), dashed: true }] : []),
  ];
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <p className="text-sm text-secondary">
        {t("experiments.album.chart.album", { album: (((seed - first) >>> 0) + 1).toLocaleString(locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("value"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "x", title: c("packets"), format: (v) => formatNumber(v, 0, locale) }}
        references={held.shown ? [{ axis: "x", value: expected, label: c("expected") }] : []}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </WidgetCard>
  );
}

/** The exhibit's album filling, packet after packet, then the next. */
export function AlbumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.album;
  return data ? (
    <AlbumPreviewPlay stickers={data.stickers} packet={data.packet} seed={data.seed} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function AlbumPreviewPlay({
  stickers,
  packet,
  seed,
  paused,
}: {
  stickers: number;
  packet: number;
  seed: number;
  paused: boolean;
}) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  // Every album as long as the exhibit's first: its packets at the rate, then the hold.
  const full = useMemo(() => collect(stickers, packet, 1, seed, MOST_ROUNDS).filled.length, [stickers, packet, seed]);
  const cycle = full / PREVIEW_RATE + PREVIEW_HOLD_S;
  const album = Math.floor(time / cycle);
  const at = (seed + album) >>> 0;
  const rounds = Math.floor((time - album * cycle) * PREVIEW_RATE);
  const run = useMemo(() => collect(stickers, packet, 1, at, rounds), [stickers, packet, at, rounds]);
  const opened = run.filled.length > 0 ? contents(stickers, packet, at, run.filled.length - 1) : [];
  return (
    <AlbumView
      stickers={stickers}
      collectors={1}
      copies={run.copies}
      fresh={opened}
      opened={opened.map((s) => ({ sticker: s + 1, fresh: run.copies[s] === 1 }))}
    />
  );
}
