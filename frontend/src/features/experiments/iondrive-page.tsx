import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IondriveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/iondrive";
import { ExhibitFrame } from "./exhibit-frame";
import { IondriveComputed, IondriveModel, IondriveTrick } from "./iondrive-sections";
import { RaceView, SpeedChart } from "./iondrive-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHEMICAL,
  CHEMICAL_N,
  DAY_S,
  HEAVIEST_KG,
  HIGHEST_V,
  LEAST_KG,
  LIGHTEST_KG,
  LOWEST_V,
  MOST_KG,
  STRONGEST_W,
  WEAKEST_W,
  figures,
  ionEngine,
  moment,
  type Craft,
  type IondriveFigures,
} from "./simulate/iondrive";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.iondrive.play.status",
  widest: {
    behind: { lead: "00.0" },
    faster: { lead: "00.0" },
    ahead: { lead: "000.0", v: "00.00" },
  },
};

type Say = (key: string, o?: Record<string, string>) => string;
type Show = (value: number, digits: number) => string;

/** How long the whole race is on the screen, s, and the preview's rest at its end. */
const RACE_FILM_S = 20;
const PREVIEW_REST_S = 2;
/** The voltages of the buttons for a slow and a fast jet. */
const SLOW_V = 500;
const FAST_V = 2500;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf({ voltage_v, power_w, ship_kg, xenon_kg }: IondriveRequest): Craft {
  return { voltage_v, power_w, ship_kg, xenon_kg };
}

/** The craft a check case asks for, over the reader's. */
function craftFrom(craft: Craft, setting: CheckSetting): Craft {
  const n = (key: keyof Craft) => settingNumber(setting, key, craft[key]);
  return { voltage_v: n("voltage_v"), power_w: n("power_w"), ship_kg: n("ship_kg"), xenon_kg: n("xenon_kg") };
}

/**
 * The push like two sheets of paper (`experiments.iondrive`): an ion engine and a chemical one push the same ship with as
 * much propellant through empty space, from the browser port (`simulate/iondrive.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IondrivePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.iondrive as IondriveRequest | undefined) ?? null;
  const [chosen, setCraft] = useState<Craft | null>(null);
  const craft = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="iondrive"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.iondrive.at.ships")}</p>
          <p>{t("experiments.iondrive.at.page")}</p>
        </>
      }
      whatHappens={<IondriveModel />}
      computed={<IondriveComputed />}
      sweetSpot={<IondriveTrick craft={start ? startOf(start) : null} />}
    >
      {defaults.isPending || !start || !craft ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IondrivePlay start={startOf(start)} craft={craft} onCraft={setCraft} />
      )}
    </ExhibitFrame>
  );
}

/** The race, again and again, for the overview. */
export function IondrivePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iondrive as IondriveRequest | undefined;
  const craft = useMemo(() => (start ? startOf(start) : null), [start]);
  return craft ? <IondrivePlay start={craft} craft={craft} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: who is ahead, who is faster, and what is left. */
function statusOf(p: Say, n: Show, craft: Craft, shown: IondriveFigures, days: number): string {
  const time = days * DAY_S;
  if (days === 0) {
    return p("status.start", {
      chemical: n(CHEMICAL_N, 0),
      mn: n(shown.thrust_n * 1000, 0),
      times: n(CHEMICAL_N / shown.thrust_n, 0),
    });
  }
  const ion = moment(craft, ionEngine(craft), time);
  const chemical = moment(craft, CHEMICAL, time);
  const empty = time >= shown.burn_s;
  const values = {
    v: n(ion.speed_m_s / 1000, 2),
    chemical: n(chemical.speed_m_s / 1000, 2),
    lead: n(Math.abs(ion.way_m - chemical.way_m) / 1e9, 1),
    kg: n(ion.used_kg, 0),
    min: n(shown.chemical_burn_s / 60, 0),
    day: n(shown.catch_s / DAY_S, 0),
  };
  if (time < shown.level_s) return p("status.behind", values);
  if (time < shown.catch_s) return p(empty ? "status.faster_empty" : "status.faster", values);
  if (!empty) return p("status.ahead", values);
  return p("status.over", {
    ...values,
    times: n(shown.end_m_s / shown.chemical_end_m_s, 1),
    need: n(shown.chemical_need_kg / 1000, 1),
  });
}

/** The day and the ship: how far the race has got, then the engine and the masses. */
function IondriveSliders({
  craft,
  days,
  race,
  onCraft,
  onDays,
}: {
  craft: Craft;
  days: number;
  race: number;
  onCraft: (next: Craft) => void;
  onDays: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.iondrive.play.${key}`);
  const sliders = [
    { key: "voltage", of: "voltage_v", unit: "V", lo: LOWEST_V, hi: HIGHEST_V, step: 10 },
    { key: "power", of: "power_w", unit: "W", lo: WEAKEST_W, hi: STRONGEST_W, step: 5 },
    { key: "xenon", of: "xenon_kg", unit: "kg", lo: LEAST_KG, hi: MOST_KG, step: 5 },
    { key: "ship", of: "ship_kg", unit: "kg", lo: LIGHTEST_KG, hi: HEAVIEST_KG, step: 1 },
  ] as const;
  return (
    <>
      <SliderField
        label={p("day")}
        unit=""
        value={days}
        min={0}
        max={race}
        step={1}
        digits={0}
        hint={p("day_hint")}
        onChange={(v) => onDays(clamp(Math.round(v), 0, race))}
      />
      {sliders.map(({ key, of, unit, lo, hi, step }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={craft[of]}
          min={lo}
          max={hi}
          step={step}
          digits={0}
          hint={p(`${key}_hint`)}
          onChange={(v) => onCraft({ ...craft, [of]: clamp(v, lo, hi) })}
        />
      ))}
    </>
  );
}

/** The figures of the craft, whatever the day. */
function IondriveTiles({ shown }: { shown: IondriveFigures }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.iondrive.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "thrust", label: p("thrust_tile"), value: shown.thrust_n * 1000, digits: 1, unit: "mN" },
        { key: "ion", label: p("ion_tile"), value: shown.ion_m_s / 1000, digits: 1, unit: "km/s" },
        { key: "exhaust", label: p("exhaust_tile"), value: shown.exhaust_m_s / 1000, digits: 1, unit: "km/s" },
        { key: "beam", label: p("beam_tile"), value: shown.beam_a, digits: 2, unit: "A" },
        { key: "flow", label: p("flow_tile"), value: shown.flow_kg_s * DAY_S * 1000, digits: 0, unit: "g" },
        { key: "burn", label: p("burn_tile"), value: shown.burn_s / DAY_S, digits: 0 },
        { key: "level", label: p("level_tile"), value: shown.level_s / DAY_S, digits: 0 },
        { key: "end", label: p("end_tile"), value: shown.end_m_s / 1000, digits: 1, unit: "km/s" },
        { key: "need", label: p("need_tile"), value: shown.chemical_need_kg / 1000, digits: 1, unit: "t" },
      ]}
    />
  );
}

/** The three jets worth comparing. */
function IondriveChoices({ start, craft, onCraft }: { start: Craft; craft: Craft; onCraft: (next: Craft) => void }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.iondrive.play.${key}`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => onCraft(start)}>
        {p("dawn")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onCraft({ ...craft, voltage_v: SLOW_V })}>
        {p("slow")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onCraft({ ...craft, voltage_v: FAST_V })}>
        {p("fast")}
      </Button>
    </div>
  );
}

function IondrivePlay({
  start,
  craft,
  onCraft,
  preview = false,
  paused = false,
}: { start: Craft; craft: Craft; onCraft?: (next: Craft) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [days, setDays] = useState(0);
  const shown = useMemo(() => figures(craft), [craft]);
  const race = Math.ceil(shown.race_s / DAY_S);
  const rest = (PREVIEW_REST_S / RACE_FILM_S) * race;
  // Another craft may have the shorter race: the day then stands at its end.
  const day = Math.min(days, race);
  const over = day >= race;

  useFrameLoop(running && (preview || !over), (dt) => {
    const further = (dt / RACE_FILM_S) * race;
    if (preview) setDays((d) => (d > race + rest ? 0 : d + further));
    else setDays(Math.min(race, day + further));
  });

  // A check case's "Set it up": its craft, and the race stopped on its day.
  useCheckSetting("iondrive", (setting) => {
    if (preview || !onCraft) return false;
    onCraft(craftFrom(craft, setting));
    setDays(settingNumber(setting, "days", 0));
    setRunning(false);
    return true;
  });

  const scene = <RaceView craft={craft} shown={shown} days={day} />;
  if (preview || !onCraft) return scene;

  const p: Say = (key, o) => t(`experiments.iondrive.play.${key}`, o);
  const n: Show = (value, digits) => formatNumber(value, digits, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setDays(0);
              setRunning(on);
            }}
            started={day > 0 && !over}
          />
          <RestartButton onClick={() => setDays(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <IondriveChoices start={start} craft={craft} onCraft={onCraft} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart craft={craft} shown={shown} days={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.iondrive.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{statusOf(p, n, craft, shown, day)}</StatusLine>
          <IondriveSliders
            craft={craft}
            days={day}
            race={race}
            onCraft={onCraft}
            onDays={(next) => {
              setRunning(false);
              setDays(next);
            }}
          />
          <IondriveTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
