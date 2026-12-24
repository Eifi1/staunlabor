import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QueueRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/queue";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QueueComputed, QueueModel, QueueTrick } from "./queue-sections";
import { DayChart, longestLine, ShopView } from "./queue-views";
import {
  course,
  day,
  DAY_MIN,
  figures,
  LEAST_ARRIVALS_H,
  MOST_ARRIVALS_TILL_H,
  MOST_TILLS,
  soFar,
  steps,
  type QueueFigures,
  type Shop,
  type SoFar,
} from "./simulate/queue";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many of the shop's minutes pass in a second. */
const SPEEDS = [2, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview starts here, in the day's last fifth: some twenty people stand in line. */
const PREVIEW_FROM_MIN = 480;
/** A till busy nine tenths of its time: the slider's mark, customers a till and hour. */
const NINE_TENTHS_H = 54;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The shop with as many customers as its tills allow at most. */
function withTills(shop: Shop, tills: number): Shop {
  return { ...shop, tills, arrivals_h: Math.min(shop.arrivals_h, MOST_ARRIVALS_TILL_H * tills) };
}

/** The shop a check case asks for, over the reader's. */
function shopFrom(current: Shop, setting: CheckSetting): Shop {
  return {
    tills: settingNumber(setting, "tills", current.tills),
    arrivals_h: settingNumber(setting, "arrivals_h", current.arrivals_h),
    lines: setting.lines === "each" ? "each" : "one",
    chance: setting.chance !== "no",
  };
}

const shopOf = ({ arrivals_h, tills, lines, chance }: QueueRequest): Shop => ({ arrivals_h, tills, lines, chance });

/**
 * Why one always waits (`experiments.queue`): a till that has time to spare and
 * a queue all the same, because customers come by chance; one line or several,
 * and the same by the clock, where nobody waits. From the browser port
 * (`simulate/queue.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function QueuePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.queue as QueueRequest | undefined) ?? null;
  const [chosen, setShop] = useState<Shop | null>(null);
  const shop = chosen ?? (start && shopOf(start));
  return (
    <ExhibitFrame
      exhibit="queue"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.queue.at.shop")}</p>
          <p>{t("experiments.queue.at.play")}</p>
          <p>{t("experiments.queue.at.real")}</p>
        </>
      }
      whatHappens={<QueueModel />}
      computed={<QueueComputed />}
      sweetSpot={shop && <QueueTrick busy={figures(shop).busy} />}
    >
      {defaults.isPending || !start || !shop ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QueuePlay shop={shop} onShop={setShop} firstSeed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The page's till from a third of the day on, for the overview. */
export function QueuePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.queue as QueueRequest | undefined;
  return start ? <QueuePlay shop={shopOf(start)} firstSeed={start.seed} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what the shop comes to in the long run, and at closing this day's mean. */
function statusOf(say: Say, shop: Shop, f: QueueFigures, today: SoFar, minute: number, locale: string): string {
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (f.people === null) return say(f.busy > 1 ? "over" : "full");
  if (!shop.chance) return say("clock", { busy: n(100 * f.busy, 0) });
  if (minute >= DAY_MIN) return say("closed", { today: n(today.people, 1), people: n(f.people, 1) });
  // Whole minutes without their ".0"; and never "100 of 100" while there is still a chance.
  const whole = Math.abs(f.spare_min_h - Math.round(f.spare_min_h)) < 0.05;
  const spare = n(f.spare_min_h, whole ? 0 : 1);
  const must = Math.min(99, Math.round(100 * f.must_wait));
  return must < 1 ? say("easy", { spare }) : say("spare", { spare, must: n(must, 0) });
}

/** The long run's figures and the day's, with the other way to stand in line where there is one. */
function tilesOf(p: (key: string) => string, shop: Shop, f: QueueFigures, today: SoFar): Tile[] {
  const endless = f.people === null ? p("endless") : undefined;
  const tiles: Tile[] = [
    { key: "busy", label: p("busy_tile"), value: 100 * f.busy, digits: 0, unit: "%" },
    { key: "people", label: p("people_tile"), value: f.people, digits: 1, note: endless },
    { key: "wait", label: p("wait_tile"), value: f.wait_min, digits: 1, unit: "min", note: endless },
    { key: "must", label: p("must_tile"), value: 100 * f.must_wait, digits: 0, unit: "%" },
  ];
  if (shop.tills > 1 && shop.chance) {
    const other = figures({ ...shop, lines: shop.lines === "one" ? "each" : "one" });
    tiles.push({
      key: "other",
      label: p(shop.lines === "one" ? "other_each_tile" : "other_one_tile"),
      value: other.people,
      digits: 1,
      note: endless,
    });
  }
  tiles.push(
    { key: "today", label: p("today_tile"), value: today.people, digits: 1 },
    { key: "today_wait", label: p("today_wait_tile"), value: today.wait_min, digits: 1, unit: "min" },
    { key: "came", label: p("came_tile"), value: today.came, digits: 0 },
  );
  return tiles;
}

/** Chance or the clock, one line or several, and how fast the day runs. */
function QueueChoices({
  shop,
  onShop,
  speed,
  onSpeed,
}: {
  shop: Shop;
  onShop: (next: Shop) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.queue.play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap gap-3`}>
      <ToggleGroup
        label={p("chance")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={shop.chance ? "yes" : "no"}
        onChange={(v: string) => onShop({ ...shop, chance: v === "yes" })}
        options={[
          { value: "yes", label: p("by_chance") },
          { value: "no", label: p("by_clock") },
        ]}
      />
      {shop.tills > 1 && (
        <ToggleGroup
          label={p("lines")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={shop.lines}
          onChange={(v: string) => onShop({ ...shop, lines: v === "each" ? "each" : "one" })}
          options={[
            { value: "one", label: p("one_line") },
            { value: "each", label: p("each_line") },
          ]}
        />
      )}
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} labelOf={(s) => p(`speeds.${s}`)} />
    </div>
  );
}

/** The customers and the tills, what is seen and the figures, in the column beside the views. */
function QueueControls({
  shop,
  onShop,
  f,
  today,
  minute,
}: {
  shop: Shop;
  onShop: (next: Shop) => void;
  f: QueueFigures;
  today: SoFar;
  minute: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.queue.play.${key}`);
  const most = MOST_ARRIVALS_TILL_H * shop.tills;
  return (
    <>
      <SliderField
        label={p("arrivals")}
        unit="/h"
        value={shop.arrivals_h}
        min={LEAST_ARRIVALS_H}
        max={most}
        step={1}
        digits={0}
        marks={[NINE_TENTHS_H * shop.tills]}
        hint={p("arrivals_hint")}
        onChange={(v) => onShop({ ...shop, arrivals_h: Math.round(clamp(v, LEAST_ARRIVALS_H, most)) })}
      />
      <SliderField
        label={p("tills")}
        unit=""
        value={shop.tills}
        min={1}
        max={MOST_TILLS}
        step={1}
        digits={0}
        hint={p("tills_hint")}
        onChange={(v) => onShop(withTills(shop, Math.round(clamp(v, 1, MOST_TILLS))))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.queue.play.status.${key}`, o), shop, f, today, minute, locale)}
      </p>
      <Figures tiles={tilesOf(p, shop, f, today)} />
    </>
  );
}

function QueuePlay({
  shop,
  onShop,
  firstSeed,
  preview = false,
  paused = false,
}: { shop: Shop; onShop?: (next: Shop) => void; firstSeed: number } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [minute, setMinute] = useState(preview ? PREVIEW_FROM_MIN : 0);
  const [seed, setSeed] = useState(firstSeed);
  const [speed, setSpeed] = useState<Speed>(2);
  const customers = useMemo(() => day(shop, seed), [shop, seed]);
  const changes = useMemo(() => steps(customers), [customers]);
  const longest = useMemo(() => longestLine(customers, shop), [customers, shop]);
  const mean = useMemo(() => (shop.chance ? course(shop) : null), [shop]);

  useFrameLoop(running, (dt) => {
    const next = minute + dt * speed;
    if (next < DAY_MIN) setMinute(next);
    else {
      setMinute(preview ? PREVIEW_FROM_MIN : DAY_MIN);
      if (!preview) setRunning(false);
    }
  });

  // A check case's "Set it up": its shop, on the page's own day.
  useCheckSetting("queue", (setting) => {
    if (preview || !onShop) return false;
    onShop(shopFrom(shop, setting));
    setSeed(settingNumber(setting, "seed", firstSeed));
    return true;
  });

  const scene = <ShopView shop={shop} customers={customers} longest={longest} minute={minute} />;
  if (preview || !onShop) return scene;

  const p = (key: string) => t(`experiments.queue.play.${key}`);
  const f = figures(shop);
  /** On, or from the opening again where the day is over. */
  const go = (on: boolean) => {
    if (on && minute >= DAY_MIN) setMinute(0);
    setRunning(on);
  };
  /** Another day in the same shop, from the opening on. */
  const another = () => {
    setSeed((now) => (now + 1) >>> 0);
    setMinute(0);
    setRunning(true);
  };
  const close = () => {
    setMinute(DAY_MIN);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={minute > 0 && minute < DAY_MIN} />
          <RestartButton onClick={() => setMinute(0)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} label={p("another")} disabled={!shop.chance} onClick={another} />
          <Button variant="secondary" size="sm" disabled={minute >= DAY_MIN} onClick={close}>
            {p("close")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <QueueChoices shop={shop} onShop={onShop} speed={speed} onSpeed={setSpeed} />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DayChart steps={changes} minute={minute} course={mean} people={shop.chance ? f.people : null} />
            <figcaption className="text-center text-caption text-muted">
              {t(shop.chance ? "experiments.queue.chart.caption" : "experiments.queue.chart.caption_clock")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QueueControls shop={shop} onShop={onShop} f={f} today={soFar(customers, minute)} minute={minute} />
        </div>
      </div>
    </WidgetCard>
  );
}
