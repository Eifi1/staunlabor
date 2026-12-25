import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OkloRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oklo";
import { ExhibitFrame } from "./exhibit-frame";
import { OkloComputed, OkloModel, OkloTrick } from "./oklo-sections";
import { NeutronBar, perHundred, SeamView, WaterChart } from "./oklo-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AGES_MYR,
  figures,
  follow,
  OFF_MIN,
  ON_MIN,
  OXYGEN_MYR,
  POISON_B,
  WATER,
  type OkloFigures,
  type Seam,
} from "./simulate/oklo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The seam's minutes in a second of the reader's. */
const SPEED = 10;
const ROUND_MIN = ON_MIN + OFF_MIN;
/** The page opens in the middle of a pulse, the pores full; the preview at its beginning. */
const START_MIN = ON_MIN / 2;
const PREVIEW_MIN = 1;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The reactor nobody built (`experiments.oklo`): a seam of uranium ore with water in its pores, at any time in three
 * billion years, how many neutrons follow on a hundred and the ticking the water makes, from the browser port
 * (`simulate/oklo.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OkloPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oklo as OkloRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="oklo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oklo.at.seam")}</p>
          <p>{t("experiments.oklo.at.play")}</p>
        </>
      }
      whatHappens={<OkloModel />}
      computed={<OkloComputed />}
      sweetSpot={<OkloTrick seam={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OkloPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The seam ticking, for the overview. */
export function OkloPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oklo as OkloRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Seam } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [minute, setMinute] = useState(PREVIEW_MIN);
  useFrameLoop(running, (dt) => setMinute((was) => (was + dt * SPEED) % ROUND_MIN));
  return <SeamView shown={figures(start, minute)} minute={minute} />;
}

/** What the seam does, in a sentence that holds at every setting. */
function useStatus(seam: Seam, shown: OkloFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.oklo.play.status.${key}`, o);
  const k = perHundred(follow(shown.share, seam.water, seam.poison_b), 1, locale);
  const least = formatNumber(shown.least_water ?? 0, 2, locale);
  switch (shown.stage) {
    case "ticks": {
      const now = shown.runs ? s("running", { k, least }) : s("resting", { least });
      return seam.age_myr > OXYGEN_MYR ? `${now} ${s("early")}` : now;
    }
    case "dry":
      // Rounded up: with the water named, the chain does run.
      return s("dry", { k, least: formatNumber(Math.ceil(100 * (shown.least_water ?? 0)) / 100, 2, locale) });
    case "drowned":
      return s("drowned", {
        k,
        best: formatNumber(shown.best_water, 1, locale),
        most: perHundred(shown.best_k, 1, locale),
      });
    case "never":
      return s("never", {
        most: perHundred(shown.best_k, 1, locale),
        latest: formatNumber(shown.latest_myr, 0, locale),
      });
  }
}

/** The time, the water, the foreign matter and the clock. */
function OkloSliders(props: {
  seam: Seam;
  minute: number;
  ticks: boolean;
  onSeam: (change: Partial<Seam>) => void;
  onMinute: (minute: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oklo.play.${key}`);
  const { seam, minute, ticks, onSeam, onMinute } = props;
  return (
    <>
      <SliderField
        label={p("age")}
        unit={p("age_unit")}
        value={seam.age_myr}
        min={AGES_MYR[0]}
        max={AGES_MYR[1]}
        step={50}
        digits={0}
        onChange={(v) => onSeam({ age_myr: clamp(v, ...AGES_MYR) })}
      />
      <SliderField
        label={p("water")}
        unit=""
        value={seam.water}
        min={WATER[0]}
        max={WATER[1]}
        step={0.01}
        digits={2}
        hint={p("water_hint")}
        onChange={(v) => onSeam({ water: clamp(v, ...WATER) })}
      />
      <SliderField
        label={p("poison")}
        unit="b"
        value={seam.poison_b}
        min={POISON_B[0]}
        max={POISON_B[1]}
        step={0.5}
        digits={1}
        hint={p("poison_hint")}
        onChange={(v) => onSeam({ poison_b: clamp(v, ...POISON_B) })}
      />
      <SliderField
        label={p("minute")}
        unit="min"
        value={minute}
        min={0}
        max={ROUND_MIN}
        step={1}
        digits={0}
        disabled={!ticks}
        onChange={(v) => onMinute(clamp(v, 0, ROUND_MIN))}
      />
    </>
  );
}

function OkloTiles({ shown }: { shown: OkloFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oklo.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 2, unit: "%" },
        { key: "best", label: p("best_tile"), value: 100 * shown.best_k, digits: 1 },
        {
          key: "least",
          label: p("least_tile"),
          value: shown.least_water,
          digits: 2,
          note: shown.least_water === null ? p("none") : undefined,
        },
        { key: "latest", label: p("latest_tile"), value: shown.latest_myr, digits: 0, unit: p("age_unit") },
      ]}
    />
  );
}

function OkloPlay({ start }: { start: Seam }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oklo.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [seam, setSeam] = useState<Seam>(start);
  const [minute, setMinute] = useState(START_MIN);
  const shown = useMemo(() => figures(seam, minute), [seam, minute]);
  const status = useStatus(seam, shown);
  const ticks = shown.stage === "ticks";

  // Where no chain runs there is nothing to time: the clock waits.
  useFrameLoop(running && ticks, (dt) => setMinute((was) => (was + dt * SPEED) % ROUND_MIN));

  // A check case's "Set it up": its seam at its minute, held there.
  useCheckSetting("oklo", (setting) => {
    const n = (key: keyof Seam) => settingNumber(setting, key, seam[key]);
    setSeam({ age_myr: n("age_myr"), water: n("water"), poison_b: n("poison_b") });
    setMinute(settingNumber(setting, "minute", minute));
    setRunning(false);
    return true;
  });

  const change = (next: Partial<Seam>) => setSeam((was) => ({ ...was, ...next }));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={minute > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMinute(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <Button
            variant="secondary"
            size="sm"
            disabled={seam.age_myr === start.age_myr}
            onClick={() => change({ age_myr: start.age_myr })}
          >
            {p("then")}
          </Button>
          <Button variant="secondary" size="sm" disabled={seam.age_myr === 0} onClick={() => change({ age_myr: 0 })}>
            {p("today")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SeamView shown={shown} minute={minute} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NeutronBar shown={shown} />
            <figcaption className="text-center text-caption text-muted">{t("experiments.oklo.bar.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WaterChart seam={seam} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oklo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <OkloSliders
            seam={seam}
            minute={minute}
            ticks={ticks}
            onSeam={change}
            onMinute={(m) => {
              setRunning(false);
              setMinute(m);
            }}
          />
          <OkloTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
