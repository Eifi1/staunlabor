import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { HibernateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hibernate";
import { ExhibitFrame } from "./exhibit-frame";
import { HibernateComputed, HibernateModel, HibernateTrick } from "./hibernate-sections";
import { lastDay, SceneView, TemperatureChart, useMarmotWords } from "./hibernate-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  AWAKE_H,
  BURROW_C,
  FAT_G,
  figures,
  TORPOR_D,
  WINTER_D,
  WINTERS,
  type Den,
  type WinterFigures,
  type WinterKey,
} from "./simulate/hibernate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days pass in a second: at the shortest torpor the marmot then still wakes less than three times a second. */
const DAYS_A_SECOND = 8;
/** The preview's winter: slower, and from midwinter on, a marmot deep in torpor. */
const PREVIEW_DAYS_A_SECOND = 3;
const PREVIEW_FROM = 101;

const WINTER_KEYS = Object.keys(WINTERS) as WinterKey[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The winter a check case asks for, over the reader's. */
function denFrom(current: Den, setting: CheckSetting): Den {
  return {
    burrow_c: settingNumber(setting, "burrow_c", current.burrow_c),
    torpor_d: settingNumber(setting, "torpor_d", current.torpor_d),
    awake_h: settingNumber(setting, "awake_h", current.awake_h),
    fat_g: settingNumber(setting, "fat_g", current.fat_g),
    hibernates: settingNumber(setting, "hibernates", 1) !== 0,
  };
}

/**
 * The winter on a low flame (`experiments.hibernate`): a marmot's winter in its burrow, day by day, and what it costs in fat; from
 * the browser port (`simulate/hibernate.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HibernatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hibernate as HibernateRequest | undefined) ?? null;
  const [chosen, setDen] = useState<Den | null>(null);
  const den = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hibernate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hibernate.at.marmot")}</p>
          <p>{t("experiments.hibernate.at.page")}</p>
        </>
      }
      whatHappens={<HibernateModel />}
      computed={<HibernateComputed />}
      sweetSpot={<HibernateTrick den={den} />}
    >
      {defaults.isPending || !den ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HibernatePlay den={den} onDen={setDen} />
      )}
    </ExhibitFrame>
  );
}

/** The marmot in midwinter, for the overview. */
export function HibernatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const den = defaults.data?.hibernate as HibernateRequest | undefined;
  const [day, setDay] = useState(PREVIEW_FROM);
  const f = useMemo(() => (den ? figures(den) : null), [den]);
  useFrameLoop(!paused && f !== null, (dt) => setDay((d) => (d + dt * PREVIEW_DAYS_A_SECOND) % WINTER_D));
  if (!den || !f) return <PreviewPending />;
  return <SceneView den={den} f={f} day={day} />;
}

/** What the reader is told: whether the fat lasts until spring. */
function useStatus(den: Den, f: WinterFigures): string {
  const { say, locale } = useMarmotWords();
  const whole = (value: number) => formatNumber(value, 0, locale);
  return f.verdict === "spring"
    ? say("play.status.spring", { burnt: whole(f.burnt_g), fat: whole(den.fat_g) })
    : say("play.status.short", { day: whole(Math.floor(f.lasts_d)), all: whole(WINTER_D) });
}

interface ControlsProps {
  den: Den;
  onDen: (next: Den) => void;
  f: WinterFigures;
}

/** The burrow, the torpor, the wakings, the fat, what follows and the figures. */
function WinterControls({ den, onDen, f }: ControlsProps) {
  const { say } = useMarmotWords();
  const status = useStatus(den, f);
  const p = (key: string) => say(`play.${key}`);
  const note = den.hibernates ? undefined : p("awake_note");
  return (
    <>
      <SliderField
        label={p("burrow")}
        unit="°C"
        value={den.burrow_c}
        min={BURROW_C[0]}
        max={BURROW_C[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("burrow_hint")}
        onChange={(v) => onDen({ ...den, burrow_c: clamp(v, BURROW_C) })}
      />
      <SliderField
        label={p("torpor")}
        unit="d"
        value={den.torpor_d}
        min={TORPOR_D[0]}
        max={TORPOR_D[1]}
        step={1}
        digits={0}
        disabled={!den.hibernates}
        hint={p("torpor_hint")}
        onChange={(v) => onDen({ ...den, torpor_d: clamp(v, TORPOR_D) })}
      />
      <SliderField
        label={p("awake")}
        unit="h"
        value={den.awake_h}
        min={AWAKE_H[0]}
        max={AWAKE_H[1]}
        step={1}
        digits={1}
        disabled={!den.hibernates}
        hint={p("awake_hint")}
        onChange={(v) => onDen({ ...den, awake_h: clamp(v, AWAKE_H) })}
      />
      <SliderField
        label={p("fat")}
        unit="g"
        value={den.fat_g}
        min={FAT_G[0]}
        max={FAT_G[1]}
        step={10}
        digits={0}
        hint={p("fat_hint")}
        onChange={(v) => onDen({ ...den, fat_g: clamp(v, FAT_G) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "awake", label: p("awake_tile"), value: f.awake_g_d, digits: 1, unit: "g" },
          { key: "torpid", label: p("torpid_tile"), value: f.torpid_g_d, digits: 1, unit: "g" },
          {
            key: "waking",
            label: p("waking_tile"),
            value: den.hibernates ? f.waking_g : null,
            digits: 0,
            unit: "g",
            note,
          },
          {
            key: "share",
            label: p("share_tile"),
            value: den.hibernates ? 100 * f.waking_share : null,
            digits: 0,
            unit: "%",
            note,
          },
          { key: "burnt", label: p("burnt_tile"), value: f.burnt_g, digits: 0, unit: "g" },
        ]}
      />
    </>
  );
}

function HibernatePlay({ den, onDen }: { den: Den; onDen: (next: Den) => void }) {
  const { say } = useMarmotWords();
  const { running, setRunning } = useRunning({});
  const [day, setDay] = useState(0);
  const f = useMemo(() => figures(den), [den]);
  const p = (key: string) => say(`play.${key}`);
  const end = lastDay(f);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, day + dt * DAYS_A_SECOND);
    setDay(next);
    if (next >= end) setRunning(false);
  });

  /** One of the page's winters, from autumn on, with the reader's fat. */
  const choose = (key: WinterKey) => {
    onDen({ ...WINTERS[key], fat_g: den.fat_g });
    setDay(0);
  };

  // A check case's "Set it up": its winter, at rest on the case's day.
  useCheckSetting("hibernate", (setting) => {
    onDen(denFrom(den, setting));
    setDay(settingNumber(setting, "day", 0));
    setRunning(false);
    return true;
  });

  /** On from where it is; at the winter's end from autumn again. */
  const go = (on: boolean) => {
    if (on && day >= end) setDay(0);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day > 0 && day < end} />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {WINTER_KEYS.map((key) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => choose(key)}>
              {say(`winters.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView den={den} f={f} day={day} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TemperatureChart den={den} f={f} day={day} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WinterControls den={den} onDen={onDen} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
