import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TableclothRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tablecloth";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  at,
  course,
  DISHES,
  figures,
  type Course,
  type DishName,
  type Tablecloth,
  type TableclothFigures,
} from "./simulate/tablecloth";
import { SIDE } from "./stage";
import { TableclothComputed, TableclothModel, TableclothTrick } from "./tablecloth-sections";
import { SceneView, SpeedChart } from "./tablecloth-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How much slower than real the pull is shown: not at all, ten times, fifty times. */
type Slow = "1" | "10" | "50";

/** The sliders' ends: the pull in m/s, both frictions, both distances in cm. */
const SPEED = { lowest: 0.1, highest: 20 } as const;
const MU = { lowest: 0.02, highest: 1 } as const;
const CM = { lowest: 2, highest: 150 } as const;
/** The preview's loop: a wait before the pull, its slowing, a rest after it, in seconds. */
const PREVIEW = { wait: 0.6, slow: 10, rest: 1.6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** When the pull is over: the cloth off the table, the dish at rest or on the floor. */
const endOf = (c: Course) => Math.max(c.gone_s, c.stop_s ?? 0, c.floor_s ?? 0) + 0.05;
/** A speed as the slider holds it: rounded up to its hundredth, so "fast enough" stays fast enough. */
const upToHundredth = (v: number) => clamp(Math.ceil(v * 100 - 1e-9) / 100, SPEED.lowest, SPEED.highest);

function startOf(start: TableclothRequest): Tablecloth {
  return { ...start };
}

/** The table a check case asks for, over the reader's. */
function setupFrom(current: Tablecloth, setting: CheckSetting): Tablecloth {
  const n = (key: keyof Tablecloth & string) => settingNumber(setting, key, current[key] as number);
  const dish = setting.dish;
  return {
    speed_m_s: n("speed_m_s"),
    cloth_mu: n("cloth_mu"),
    table_mu: n("table_mu"),
    behind_m: n("behind_m"),
    edge_m: n("edge_m"),
    dish: typeof dish === "string" && dish in DISHES ? (dish as DishName) : current.dish,
  };
}

/**
 * The tablecloth trick (`experiments.tablecloth`): a cloth pulled from under a
 * dish, fast enough that it stays, or so slowly that it comes along, from the
 * browser port (`simulate/tablecloth.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TableclothPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tablecloth as TableclothRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Tablecloth | null>(null);
  const tc = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="tablecloth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tablecloth.at.setup")}</p>
          <p>{t("experiments.tablecloth.at.pull")}</p>
          <p>{t("experiments.tablecloth.at.classic")}</p>
        </>
      }
      whatHappens={<TableclothModel />}
      computed={<TableclothComputed />}
      sweetSpot={<TableclothTrick tc={tc} />}
    >
      {defaults.isPending || !tc ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TableclothPlay tc={tc} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's start pulled ten times slower than real, again and again, for the overview. */
export function TableclothPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tablecloth as TableclothRequest | undefined;
  return start ? <TableclothPlay tc={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: ready, pulling, or how the dish fared and whether an edge lifted. */
function statusOf(say: Say, tc: Tablecloth, shown: TableclothFigures, c: Course, clock: number | null, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => say(`status.${key}`, values);
  if (clock === null) return s("ready", { v: n(tc.speed_m_s, 2) });
  if (clock < endOf(c)) return s("pulling");
  const dish = say(`dish_${tc.dish}`);
  let line: string;
  if (c.catch_s !== null) line = s("rides", { dish, t: n(c.catch_s, 3) });
  else if (c.leave_s === null) line = s("edge_on_cloth", { dish });
  else if (c.rest_m === null) line = s("falls", { dish, t: n(c.leave_s, 3), u: n(c.off_m_s ?? 0, 2) });
  else {
    const off = c.off_m ?? 0;
    line = s("stays", {
      dish,
      t: n(c.leave_s, 3),
      u: n(c.off_m_s ?? 0, 2),
      moved: n(100 * c.rest_m, 2),
      cloth: n(100 * off, 2),
      table: n(100 * (c.rest_m - off), 2),
    });
    if (c.rest_m < 0.02) line = `${line} ${s("under")}`;
  }
  const dishOf = DISHES[tc.dish];
  const tip = (mu: number) => ({ mu: n(mu, 2), h: n(100 * dishOf.height_m, 1), r: n(100 * dishOf.base_m, 1) });
  if (shown.lifts_cloth) line = `${line} ${s("lifts_cloth", tip(tc.cloth_mu))}`;
  if (shown.lifts_table) line = `${line} ${s("lifts_table", tip(tc.table_mu))}`;
  return line;
}

/** The dish and how slowly the pull is shown, above the views. */
function TableclothChoices({
  tc,
  onSetup,
  slow,
  onSlow,
}: {
  tc: Tablecloth;
  onSetup: (next: Tablecloth) => void;
  slow: Slow;
  onSlow: (next: Slow) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tablecloth.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("dish")}
        labelPlacement="above"
        size="sm"
        value={tc.dish}
        onChange={(v: DishName) => onSetup({ ...tc, dish: v })}
        options={[
          { value: "plate", label: p("dish_plate") },
          { value: "glass", label: p("dish_glass") },
          { value: "bottle", label: p("dish_bottle") },
        ]}
      />
      <ToggleGroup
        label={p("slow")}
        labelPlacement="above"
        size="sm"
        value={slow}
        onChange={onSlow}
        options={[
          { value: "1", label: "1 : 1" },
          { value: "10", label: "1 : 10" },
          { value: "50", label: "1 : 50" },
        ]}
      />
    </div>
  );
}

/** The pull, the frictions and the distances, what is seen and the figures, beside the views. */
function TableclothControls({
  tc,
  onSetup,
  shown,
  status,
}: {
  tc: Tablecloth;
  onSetup: (next: Tablecloth) => void;
  shown: TableclothFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tablecloth.play.${key}`);
  const mu = (key: "cloth_mu" | "table_mu", v: number) => onSetup({ ...tc, [key]: clamp(v, MU.lowest, MU.highest) });
  const cm = (key: "behind_m" | "edge_m", v: number) =>
    onSetup({ ...tc, [key]: clamp(v, CM.lowest, CM.highest) / 100 });
  const ends = shown.rides ? p("rides_note") : shown.falls ? p("falls_note") : undefined;
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={tc.speed_m_s}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.01}
        digits={2}
        log
        marks={[upToHundredth(shown.target_m_s)]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ ...tc, speed_m_s: clamp(Math.round(v * 100) / 100, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("cloth")}
        unit=""
        value={tc.cloth_mu}
        min={MU.lowest}
        max={MU.highest}
        step={0.01}
        digits={2}
        marks={[0.16, 0.2]}
        hint={p("cloth_hint")}
        onChange={(v) => mu("cloth_mu", v)}
      />
      <SliderField
        label={p("table")}
        unit=""
        value={tc.table_mu}
        min={MU.lowest}
        max={MU.highest}
        step={0.01}
        digits={2}
        marks={[0.4]}
        hint={p("table_hint")}
        onChange={(v) => mu("table_mu", v)}
      />
      <SliderField
        label={p("behind")}
        unit="cm"
        value={tc.behind_m * 100}
        min={CM.lowest}
        max={CM.highest}
        step={1}
        digits={0}
        marks={[30, 40]}
        hint={p("behind_hint")}
        onChange={(v) => cm("behind_m", v)}
      />
      <SliderField
        label={p("edge")}
        unit="cm"
        value={tc.edge_m * 100}
        min={CM.lowest}
        max={CM.highest}
        step={1}
        digits={0}
        marks={[30, 40]}
        hint={p("edge_hint")}
        onChange={(v) => cm("edge_m", v)}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "slip", label: p("slip"), value: shown.slip_s, digits: 3, unit: "s" },
          { key: "off", label: p("off"), value: shown.off_m_s, digits: 2, unit: "m/s", note: ends },
          { key: "impulse", label: p("impulse"), value: shown.impulse_n_s, digits: 2, unit: "N·s" },
          {
            key: "moved",
            label: p("moved"),
            value: shown.moved_m === null ? null : 100 * shown.moved_m,
            digits: 2,
            unit: "cm",
            note: ends,
          },
          { key: "leave", label: p("leave"), value: shown.leave_m_s, digits: 2, unit: "m/s" },
          { key: "stay", label: p("stay"), value: shown.stay_m_s, digits: 2, unit: "m/s" },
          { key: "target", label: p("target"), value: shown.target_m_s, digits: 2, unit: "m/s" },
          { key: "lift", label: p("lift"), value: shown.lift_mu, digits: 2 },
        ]}
      />
    </>
  );
}

function TableclothPlay({
  tc,
  onSetup,
  preview = false,
  paused = false,
}: { tc: Tablecloth; onSetup?: (next: Tablecloth) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [slow, setSlow] = useState<Slow>("10");
  const c = course(tc);
  const shown = figures(tc);
  const end = endOf(c);
  const loop = PREVIEW.wait + end * PREVIEW.slow + PREVIEW.rest;
  const time = preview ? clamp(((elapsed % loop) - PREVIEW.wait) / PREVIEW.slow, 0, end) : clock;

  useFrameLoop(preview ? running : clock !== null && clock < end, (dt) => {
    if (preview) setElapsed((e) => e + dt);
    else setClock((now) => (now === null ? now : Math.min(end, now + dt / Number(slow))));
  });

  /** Pulls the table `next`, or for a reader who asked for reduced motion shows its end at once. */
  const pull = (next: Tablecloth = tc) => {
    if (next !== tc) onSetup?.(next);
    setClock(startsRunning() ? 0 : endOf(course(next)));
  };
  /** Any change but a pull: the cloth laid again, the dish back in its place. */
  const change = (next: Tablecloth) => {
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its table, pulled at once.
  useCheckSetting("tablecloth", (setting) => {
    if (preview || !onSetup) return false;
    pull(setupFrom(tc, setting));
    return true;
  });

  const moment = at(tc, time ?? 0, c);
  const swipe = (speed: number) => pull({ ...tc, speed_m_s: upToHundredth(speed) });
  const scene = <SceneView tc={tc} moment={moment} shown={shown} onSwipe={preview || !onSetup ? undefined : swipe} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.tablecloth.play.${key}`);
  const say: Say = (key, o) => t(`experiments.tablecloth.play.${key}`, o);
  const busy = clock !== null && clock < end;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={busy} onClick={() => pull()}>
            {p("pull")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => pull({ ...tc, speed_m_s: upToHundredth(shown.target_m_s) })}
          >
            {p("just")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TableclothChoices tc={tc} onSetup={change} slow={slow} onSlow={setSlow} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart tc={tc} c={c} time={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tablecloth.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TableclothControls
            tc={tc}
            onSetup={change}
            shown={shown}
            status={statusOf(say, tc, shown, c, clock, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
