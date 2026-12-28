import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, formatPowerOfTen, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { NeutrinoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/neutrino";
import { ExhibitFrame } from "./exhibit-frame";
import { NeutrinoComputed, NeutrinoModel, NeutrinoTrick } from "./neutrino-sections";
import { hitsBy, HourChart, SceneView } from "./neutrino-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHANGES,
  figures,
  hits,
  LEAST_MEV,
  MOST_HOURS,
  WATER_T,
  type Change,
  type NeutrinoFigures,
  type Setup,
} from "./simulate/neutrino";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.neutrino",
  widest: {
    "hours.due": { due: "000" },
    "play.status.going": { hour: "00", hits: "000", due: "000", through: "0.0" },
  },
};

/** An hour of the tank takes a second here; the button goes a day on. */
const HOURS_A_SECOND = 1;
const DAY = 24;
/** The overview shows these hours again and again: in the night of the first day an hour with eight hits. */
const PREVIEW = { from: 13, to: 37 } as const;

const clamp = (v: number, [lo, hi]: number[]) => Math.min(hi, Math.max(lo, v));
/** As many decimals as give two figures or more. */
const digitsOf = (v: number) => (v >= 100 ? 0 : v >= 10 ? 1 : Math.min(7, 1 - Math.floor(Math.log10(v))));

const setupOf = ({ water_t, least_mev, change }: NeutrinoRequest): Setup => ({ water_t, least_mev, change });

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    water_t: settingNumber(setting, "water_t", current.water_t),
    least_mev: settingNumber(setting, "least_mev", current.least_mev),
    change: CHANGES.find((change) => change === setting.change) ?? current.change,
  };
}

/**
 * The particle that goes through the earth (`experiments.neutrino`): a tank of water under the sun's neutrinos, the few
 * hits it catches, hour by hour, from the browser port (`simulate/neutrino.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NeutrinoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutrino as NeutrinoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="neutrino"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.neutrino.at.crowd")}</p>
          <p>{t("experiments.neutrino.at.tank")}</p>
          <p>{t("experiments.neutrino.at.page")}</p>
        </>
      }
      whatHappens={<NeutrinoModel />}
      computed={<NeutrinoComputed />}
      sweetSpot={<NeutrinoTrick />}
    >
      {start ? <NeutrinoPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The tank at work, for the overview. */
export function NeutrinoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutrino as NeutrinoRequest | undefined;
  return start ? <NeutrinoPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the tank has caught so far, against what is due and against all that went through. */
function useStatus(clock: number, caught: number, shown: NeutrinoFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const hour = Math.floor(clock);
  const key = hour < 1 ? "none" : hour >= MOST_HOURS ? "done" : "going";
  return t(`experiments.neutrino.play.status.${key}`, {
    day: formatSig(shown.per_day, locale, 2),
    hour: formatNumber(hour, 0, locale),
    hits: formatNumber(caught, 0, locale),
    due: formatSig((shown.per_day / DAY) * clock, locale, 2),
    through: formatPowerOfTen((shown.through_per_hit * shown.per_day * clock) / DAY, { locale }),
  });
}

/** The water and the least energy that is seen. */
function NeutrinoControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neutrino.play.${key}`);
  return (
    <>
      <SliderField
        label={p("water")}
        unit="t"
        value={setup.water_t}
        min={WATER_T[0]}
        max={WATER_T[1]}
        step={100}
        digits={0}
        log
        marks={[22_500]}
        hint={p("water_hint")}
        onChange={(v) => onSetup({ ...setup, water_t: Math.round(clamp(v, WATER_T)) })}
      />
      <SliderField
        label={p("least")}
        unit="MeV"
        value={setup.least_mev}
        min={LEAST_MEV[0]}
        max={LEAST_MEV[1]}
        step={0.1}
        digits={2}
        marks={[3.5]}
        hint={p("least_hint")}
        onChange={(v) => onSetup({ ...setup, least_mev: clamp(v, LEAST_MEV) })}
      />
    </>
  );
}

/** The tank's figures by the theory. */
function NeutrinoTiles({ shown }: { shown: NeutrinoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.neutrino.play.${key}`, o);
  const tile = (key: string, value: number, unit?: string): Tile => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits: digitsOf(value),
    unit,
  });
  const { wait_h } = shown;
  const wait = wait_h < 1 ? tile("wait", 60 * wait_h, "min") : tile("wait", wait_h, "h");
  return (
    <>
      <Figures
        tiles={[
          tile("per_day", shown.per_day),
          tile("unchanged", shown.per_day_unchanged),
          tile("kept", 100 * shown.kept, "%"),
          wait_h > 2 * DAY ? tile("wait", wait_h / DAY, "d") : wait,
          tile("widest", shown.widest_deg, "°"),
        ]}
      />
      <p className="text-sm">{p("per_hit", { count: formatPowerOfTen(shown.through_per_hit, { locale }) })}</p>
    </>
  );
}

function NeutrinoPlay({ start, preview = false, paused = false }: { start: NeutrinoRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(setupOf(start));
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const [run, setRun] = useState(0);

  const seed = start.seed + run;
  const shown = useMemo(() => figures(setup), [setup]);
  const perHour = shown.per_day / DAY;
  const hour = Math.floor(clock);
  const counts = useMemo(
    () => Array.from({ length: hour }, (_, past) => hits(perHour, seed, past)),
    [hour, perHour, seed],
  );
  const caught = hitsBy(clock, perHour, seed, counts);
  const status = useStatus(clock, caught, shown);
  const over = clock >= MOST_HOURS;

  useFrameLoop(running && !over, (dt) => {
    const next = clock + dt * HOURS_A_SECOND;
    setClock(preview && next > PREVIEW.to ? PREVIEW.from : Math.min(MOST_HOURS, next));
  });

  /** Other hours than before, from the first noon on. */
  const again = () => {
    setClock(0);
    setRun(run + 1);
  };
  /** Another tank: its hours begin anew. */
  const change = (next: Setup) => {
    setSetup(next);
    setClock(0);
  };

  // A check case's "Set it up": its water, its least energy and whether the neutrinos change.
  useCheckSetting("neutrino", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView clock={clock} perHour={perHour} seed={seed} widest={shown.widest_deg} caught={caught} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.neutrino.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) again();
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            aria-label={p("day")}
            onClick={() => {
              setRunning(false);
              setClock(Math.min(MOST_HOURS, hour + DAY));
            }}
          >
            {"+24\u202fh"}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("change")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.change}
            onChange={(next: Change) => change({ ...setup, change: next })}
            options={CHANGES.map((value) => ({ value, label: p(`changes.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HourChart counts={counts} perHour={perHour} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.neutrino.hours.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <NeutrinoControls setup={setup} onSetup={change} />
          <NeutrinoTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
