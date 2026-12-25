import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CupphoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cupphone";
import { CupphoneComputed, CupphoneModel, CupphoneTrick } from "./cupphone-sections";
import { LevelChart, SceneView } from "./cupphone-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LENGTH_M,
  LEVEL_DB,
  PULL_N,
  THREADS,
  type Phone,
  type PhoneFigures,
  type Thread,
} from "./simulate/cupphone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the sound takes through the air in the film, s, whatever the length: a real 30 m pass in 87 ms. */
const FILM_S = 6;
/** The film goes on this much longer than the sound through the air, then the voice speaks again. */
const ROUND = 1.25;
/** Where a still picture stands: the jolt three quarters along the thread, the sound in the air hardly past the cup. */
const STILL = 0.08;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The voice on a thread (`experiments.cupphone`): two cups with a stretched thread between them, and how loud a voice
 * arrives over it and through the air, from the browser port (`simulate/cupphone.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CupphonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cupphone as CupphoneRequest | undefined) ?? null;
  const [chosen, setPhone] = useState<Phone | null>(null);
  const phone = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cupphone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cupphone.at.cups")}</p>
          <p>{t("experiments.cupphone.at.taut")}</p>
          <p>{t("experiments.cupphone.at.you")}</p>
        </>
      }
      whatHappens={<CupphoneModel />}
      computed={<CupphoneComputed />}
      sweetSpot={<CupphoneTrick />}
    >
      {defaults.isPending || !phone ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CupphonePlay phone={phone} onPhone={setPhone} />
      )}
    </ExhibitFrame>
  );
}

/** The voice on both its ways, for the overview. */
export function CupphonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cupphone as CupphoneRequest | undefined;
  return start ? <CupphonePlay phone={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the thread does, its length and pull, and the voice. */
function CupphoneControls({ phone, onPhone }: { phone: Phone; onPhone: (next: Partial<Phone>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cupphone.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("thread")}
        labelPlacement="above"
        size="sm"
        value={phone.thread}
        onChange={(thread: Thread) => onPhone({ thread })}
        options={THREADS.map((value) => ({ value, label: p(`threads.${value}`) }))}
      />
      <SliderField
        label={p("pull")}
        unit="N"
        value={phone.pull_n}
        min={PULL_N[0]}
        max={PULL_N[1]}
        step={0.1}
        digits={2}
        log
        marks={[0.1, 1]}
        hint={p("pull_hint")}
        disabled={phone.thread === "slack"}
        onChange={(v) => onPhone({ pull_n: clamp(v, PULL_N) })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={phone.length_m}
        min={LENGTH_M[0]}
        max={LENGTH_M[1]}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("length_hint")}
        onChange={(v) => onPhone({ length_m: clamp(v, LENGTH_M) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={phone.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={1}
        digits={0}
        marks={[30, 60]}
        hint={p("level_hint")}
        onChange={(v) => onPhone({ level_db: clamp(v, LEVEL_DB) })}
      />
    </>
  );
}

/** How the voice arrives, in words and in numbers. */
function CupphoneReadout({ shown }: { shown: PhoneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.cupphone.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.outcome}`, {
          thread: formatNumber(shown.thread_db ?? 0, 0, locale),
          air: formatNumber(shown.air_db, 0, locale),
          longest: formatNumber(Math.floor(shown.longest_m), 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "thread_db", label: p("thread_db"), value: shown.thread_db, digits: 0, unit: "dB" },
          { key: "air_db", label: p("air_db"), value: shown.air_db, digits: 0, unit: "dB" },
          { key: "thread_ms", label: p("thread_ms"), value: shown.thread_ms, digits: 1, unit: "ms" },
          { key: "air_ms", label: p("air_ms"), value: shown.air_ms, digits: 0, unit: "ms" },
          {
            key: "pluck_ms",
            label: p("pluck_ms"),
            value: shown.pluck_ms,
            digits: 0,
            unit: "ms",
            note: p("pluck_note"),
          },
          {
            key: "sag",
            label: p("sag"),
            value: shown.sag_m === null ? null : 100 * shown.sag_m,
            digits: 1,
            unit: "cm",
            note: shown.unsteady ? p("unsteady") : undefined,
          },
        ]}
      />
    </>
  );
}

function CupphonePlay({
  phone,
  onPhone,
  preview = false,
  paused = false,
}: { phone: Phone; onPhone?: (next: Phone) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [share, setShare] = useState(() => (preview || startsRunning() ? 0 : STILL));
  const shown = useMemo(() => figures(phone), [phone]);

  useFrameLoop(running, (dt) => setShare((now) => (now + Math.min(dt, MOST_FRAME_S) / FILM_S) % ROUND));

  // A check case's "Set it up": its phone, spoken into anew.
  useCheckSetting("cupphone", (setting) => {
    if (preview || !onPhone) return false;
    onPhone({
      level_db: settingNumber(setting, "level_db", phone.level_db),
      length_m: settingNumber(setting, "length_m", phone.length_m),
      pull_n: settingNumber(setting, "pull_n", phone.pull_n),
      thread: THREADS.find((name) => name === setting.thread) ?? phone.thread,
    });
    setShare(startsRunning() ? 0 : STILL);
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView phone={phone} shown={shown} share={share} />;
  if (preview || !onPhone) return scene;

  const p = (key: string) => t(`experiments.cupphone.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={share > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setShare(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelChart phone={phone} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cupphone.chart.levels_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CupphoneControls phone={phone} onPhone={(next) => onPhone({ ...phone, ...next })} />
          <CupphoneReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
