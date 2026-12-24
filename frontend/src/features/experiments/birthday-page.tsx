import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DoorOpen, Scale, Shuffle, SkipForward } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BirthdayComputed, BirthdayModel, BirthdayTrick } from "./birthday-sections";
import { CalendarView, MATCH_HUE, PERSON_HUE, type Room } from "./birthday-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/birthday";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BIRTHS,
  MOST_PEOPLE,
  MOST_ROOMS,
  ROOMS_A_PRESS,
  VARIANTS,
  birthdays,
  chances,
  dateOf,
  evenOdds,
  firstMatch,
  meanFirst,
  rooms,
  type Births,
  type Match,
  type Variant,
} from "./simulate/birthday";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** Everything the reader sets: what counts, how birthdays fall, the room's
 *  seed, the people in it (others, for yours) and the rooms run. */
interface Setup {
  variant: Variant;
  births: Births;
  seed: number;
  people: number;
  rooms: number;
}

/** The people slider's end for each match: its even odds several times over. */
const SLIDER_MOST: Record<Variant, number> = { pair: 120, triple: 300, you: MOST_PEOPLE };
/** The preview: people a second, the room held this long at its match, then the next. */
const PREVIEW_RATE = 6;
const PREVIEW_HOLD_S = 2;

type Translate = (key: string, values?: Record<string, unknown>) => string;

/** A calendar day in the page's language: "23. Oktober", "October 23". */
function dateText(day: number, locale: string): string {
  const [month, date] = dateOf(day);
  const format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  return format.format(new Date(Date.UTC(2024, month - 1, date)));
}

/** The room's draws: the people, and with "someone shares yours" yours first. */
function roomOf(setup: Setup): Room {
  const count = setup.variant === "you" ? setup.people + 1 : setup.people;
  return { variant: setup.variant, births: setup.births, days: birthdays(setup.births, setup.seed, count) };
}

/** How many chances to match `people` make: pairs, groups of three, or comparisons with you. */
function comparisons(variant: Variant, people: number): number {
  if (variant === "you") return people;
  if (variant === "pair") return (people * (people - 1)) / 2;
  return (people * (people - 1) * (people - 2)) / 6;
}

/** What the line under the calendar says. */
function statusOf(t: Translate, locale: string, setup: Setup, room: Room, match: Match | null): string {
  const s = (key: string, values?: Record<string, unknown>) => t(`experiments.birthday.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const { variant, people } = setup;
  const yours = variant === "you" ? dateText(room.days[0], locale) : "";
  if (match && match.people <= people) {
    const values = { who: n(match.people), date: dateText(match.day, locale) };
    if (variant === "pair") return s("match_pair", { ...values, earlier: n(match.earlier[0] + 1) });
    if (variant === "triple") {
      return s("match_triple", { ...values, first: n(match.earlier[0] + 1), second: n(match.earlier[1] + 1) });
    }
    return s("match_you", values);
  }
  if (people === 0) return variant === "you" ? s("empty_you", { date: yours }) : s("empty");
  if (variant === "you") return s(people === MOST_PEOPLE ? "lonely" : "none_you", { people: n(people), date: yours });
  return s(`none_${variant}`, { people: n(people) });
}

/**
 * The birthday paradox (`experiments.birthday`): a room that people enter one
 * by one, each pinning a birthday drawn by the seeded generator of the browser
 * port (`simulate/birthday.ts`, held to the engine by `simulate.test.ts`) on
 * the calendar, with the exact chance of a match beside it; and a thousand
 * rooms at a press against that chance. No route. Nothing is held back:
 * "Even odds" fills the room to the answer (the rule of 2026-12-15).
 */
export function BirthdayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.birthday;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { ...start, rooms: 0 } : null);
  // A check case's "Set it up": what counts, the births, the people, the
  // page's first room and, for the rooms' case, how many rooms.
  useCheckSetting("birthday", (asked: CheckSetting) => {
    if (!setup) return false;
    const variant = VARIANTS.find((v) => v === asked.variant) ?? setup.variant;
    const births = BIRTHS.find((b) => b === asked.births) ?? setup.births;
    setSetup({
      variant,
      births,
      seed: settingNumber(asked, "seed", setup.seed),
      people: Math.round(settingNumber(asked, "people", setup.people)),
      rooms: Math.round(settingNumber(asked, "rooms", 0)),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="birthday"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.birthday.at.room")}</p>
          <p>{t("experiments.birthday.at.match")}</p>
          <p>{t("experiments.birthday.at.guess")}</p>
        </>
      }
      whatHappens={<BirthdayModel />}
      computed={<BirthdayComputed />}
      sweetSpot={<BirthdayTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RoomCard setup={setup} onSetup={setSetup} />
          <RoomsCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** What counts as a match and how birthdays fall, above the calendar. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.birthday.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("variant")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.variant}
        onChange={(v: Variant) => onSetup({ ...setup, variant: v })}
        options={VARIANTS.map((v) => ({ value: v, label: p(`variants.${v}`) }))}
      />
      <ToggleGroup
        label={p("births")}
        labelPlacement="above"
        size="sm"
        value={setup.births}
        onChange={(b: Births) => onSetup({ ...setup, births: b })}
        options={BIRTHS.map((b) => ({ value: b, label: p(`births_of.${b}`) }))}
      />
    </>
  );
}

/** The card's buttons: one more, ten more, to the first match, even odds, a new room. */
function RoomActions({ setup, onSetup, match }: { setup: Setup; onSetup: (next: Setup) => void; match: Match | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.birthday.play.${key}`);
  const people = (next: number) => onSetup({ ...setup, people: Math.min(MOST_PEOPLE, next) });
  const end = match ? match.people : MOST_PEOPLE;
  const full = setup.people >= MOST_PEOPLE;
  return (
    <>
      <Button size="sm" disabled={full} aria-label={p("one_more")} onClick={() => people(setup.people + 1)}>
        <DoorOpen className="size-4" aria-hidden />
        +1
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={full}
        aria-label={p("ten_more")}
        onClick={() => people(setup.people + 10)}
      >
        +10
      </Button>
      <Button variant="secondary" size="sm" disabled={setup.people >= end} onClick={() => people(end)}>
        <SkipForward className="size-4" aria-hidden />
        {p("to_match")}
      </Button>
      <IconAction
        icon={Scale}
        label={p("even")}
        variant="secondary"
        onClick={() => people(evenOdds(setup.variant, setup.births))}
      />
      <IconAction
        icon={Shuffle}
        label={p("new")}
        variant="secondary"
        onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0 })}
      />
    </>
  );
}

/** The room: the calendar, what counts, the people, the status and the figures. */
function RoomCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { variant, births, seed, people } = setup;
  const room = useMemo(() => roomOf({ variant, births, seed, people, rooms: 0 }), [variant, births, seed, people]);
  const match = useMemo(() => firstMatch(variant, births, seed), [variant, births, seed]);
  const chance = useMemo(() => chances(variant, births, people)[people], [variant, births, people]);
  const matched = match !== null && match.people <= people;
  const p = (key: string) => t(`experiments.birthday.play.${key}`);
  const who = variant === "you" ? "others" : "people";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RoomActions setup={setup} onSetup={onSetup} match={match} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <CalendarView room={room} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${variant}`)}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, setup, room, match)}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p(who)}
            unit=""
            value={people}
            min={0}
            max={Math.max(SLIDER_MOST[variant], people)}
            step={1}
            digits={0}
            hint={p("people_hint")}
            onChange={(v) => onSetup({ ...setup, people: Math.min(MOST_PEOPLE, Math.max(0, Math.round(v))) })}
          />
          <Figures
            tiles={[
              { key: "people", label: p(who), value: people, digits: 0 },
              {
                key: "comparisons",
                label: p(`comparisons.${variant}`),
                value: comparisons(variant, people),
                digits: 0,
              },
              { key: "chance", label: p("chance"), value: 100 * chance, digits: 2, unit: "%" },
              { key: "first", label: p("first"), value: matched ? match.people : null, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The rooms' chart: for every count of people, the exact chance and the
 *  share of the rooms whose first match had come by then, in per cent. */
function roomRows(exact: readonly number[], firsts: readonly (number | null)[]) {
  const by = new Array<number>(exact.length).fill(0);
  for (const f of firsts) if (f !== null && f < exact.length) by[f] += 1;
  const rows: { x: number; exact: number; rooms: number }[] = [];
  let seen = 0;
  exact.forEach((c, x) => {
    seen += by[x];
    rows.push({ x, exact: 100 * c, rooms: (100 * seen) / Math.max(1, firsts.length) });
  });
  return rows;
}

/** A thousand rooms at a press, from this room's seed on: how many had their
 *  first match by each count, against the exact chance. */
function RoomsCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { variant, births, seed, rooms: count } = setup;
  const odds = useMemo(() => evenOdds(variant, births), [variant, births]);
  const reach = Math.min(MOST_PEOPLE, 3 * odds);
  const exact = useMemo(() => chances(variant, births, reach), [variant, births, reach]);
  const firsts = useMemo(() => rooms(variant, births, seed, count), [variant, births, seed, count]);
  const r = (key: string, values?: Record<string, unknown>) => t(`experiments.birthday.rooms.${key}`, values);
  const rows = useMemo(() => roomRows(exact, firsts), [exact, firsts]);
  const found = firsts.filter((f): f is number => f !== null);
  const series = [
    { key: "rooms", label: r("series_rooms"), color: hue(PERSON_HUE), curve: "linear" as const },
    { key: "exact", label: r("series_exact"), color: hue(MATCH_HUE), dashed: true },
  ];
  const who = variant === "you" ? "axis_others" : "axis_people";
  return (
    <WidgetCard
      title={r("title")}
      hint={r("hint")}
      actions={
        <Button
          size="sm"
          disabled={count >= MOST_ROOMS}
          onClick={() => onSetup({ ...setup, rooms: Math.min(MOST_ROOMS, count + ROOMS_A_PRESS) })}
        >
          {r("run")}
        </Button>
      }
    >
      {count === 0 ? (
        <p className="text-sm text-secondary">{r("empty")}</p>
      ) : (
        <div className="space-y-3">
          <SeriesChart
            rows={rows}
            series={series}
            axes={[{ id: "y", title: r("axis_share"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
            x={{ key: "x", title: r(who), format: (v) => formatNumber(v, 0, locale) }}
            references={[{ axis: "y", value: 50, label: r("even") }]}
          />
          <StaticLegend entries={seriesLegendEntries(series)} />
          <Figures
            tiles={[
              { key: "count", label: r("count"), value: count, digits: 0 },
              {
                key: "mean",
                label: r("mean"),
                value: found.length ? found.reduce((a, b) => a + b, 0) / found.length : null,
                digits: 2,
              },
              { key: "exact", label: r("exact"), value: meanFirst(variant, births), digits: 2 },
              {
                key: "share",
                label: r("share", { n: formatNumber(odds, 0, locale) }),
                value: (100 * found.filter((f) => f <= odds).length) / count,
                digits: 1,
                unit: "%",
              },
              ...(found.length < count
                ? [{ key: "none", label: r("none"), value: count - found.length, digits: 0 }]
                : []),
            ]}
          />
        </div>
      )}
    </WidgetCard>
  );
}

/** Rooms filling at a few people a second until their first match, each held a moment, then the next. */
export function BirthdayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.birthday;
  return start ? <BirthdayPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function BirthdayPreviewPlay({ start, paused }: { start: Omit<Setup, "rooms">; paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  // The rooms one after another, each as long as its people take to come in, then the hold.
  let seed = start.seed;
  let left = time;
  for (;;) {
    const people = firstMatch(start.variant, start.births, seed)?.people ?? MOST_PEOPLE;
    const span = people / PREVIEW_RATE + PREVIEW_HOLD_S;
    if (left < span) {
      const setup = { ...start, seed, people: Math.min(people, Math.floor(left * PREVIEW_RATE)), rooms: 0 };
      return <CalendarView room={roomOf(setup)} />;
    }
    left -= span;
    seed = (seed + 1) >>> 0;
  }
}
