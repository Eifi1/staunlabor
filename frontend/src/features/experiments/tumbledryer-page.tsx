import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TumbledryerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tumbledryer";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, type Dryer, type TumbledryerFigures, type Wash } from "./simulate/tumbledryer";
import { SIDE } from "./stage";
import { TumbledryerComputed, TumbledryerModel, TumbledryerTrick } from "./tumbledryer-sections";
import { SceneView, energyText, litreText, phaseOf } from "./tumbledryer-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the dry wash, kg, and the spin, turns a minute. */
const LOAD = { min: 1, max: 8, step: 0.5 } as const;
const RPM = { min: 1000, max: 1600, step: 50 } as const;
const DRYERS: readonly Dryer[] = ["condenser", "vented", "heatpump", "line"];
/** How long the page takes from dripping wet to dry, s; the preview rests so many at the end. */
const RUN_S = 12;
const REST_S = 3;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/**
 * The half litre in the washing (`experiments.tumbledryer`): what spinning and drying take to get the water out, from the browser
 * port (`simulate/tumbledryer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TumbledryerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tumbledryer as TumbledryerRequest | undefined;
  const [chosen, setChosen] = useState<Wash | null>(null);
  const wash = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="tumbledryer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tumbledryer.at.wash")}</p>
          <p>{t("experiments.tumbledryer.at.set")}</p>
        </>
      }
      whatHappens={<TumbledryerModel />}
      computed={<TumbledryerComputed />}
      sweetSpot={<TumbledryerTrick />}
    >
      {defaults.isPending || !wash ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TumbledryerPlay wash={wash} onWash={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The wash spun and dried, again and again, for the overview. */
export function TumbledryerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tumbledryer as TumbledryerRequest | undefined;
  return start ? <TumbledryerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function TumbledryerLoop({ start, paused = false }: { start: Wash } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (RUN_S + REST_S)));
  return <SceneView wash={start} out={Math.min(1, clock / RUN_S)} />;
}

/** What has gone so far and what it took. */
function useStatus(wash: Wash, out: number, shown: TumbledryerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const phase = phaseOf(wash, out);
  const now = moment(wash, out);
  const line = wash.dryer === "line";
  const values: Record<string, string> = {
    load: formatNumber(wash.load_kg, 1, locale),
    wet: litreText(shown.wet_kg, locale),
    spun: litreText(now.spun_kg, locale),
    spin: energyText(now.spin_kwh, locale),
    dried: litreText(now.dried_kg, locale),
    dry: energyText(now.dry_kwh, locale),
    heat: energyText(now.heat_kwh, locale),
    times: formatNumber(shown.times, 0, locale),
  };
  const key = line && (phase === "dry" || phase === "done") ? `${phase}_line` : phase;
  return t(`experiments.tumbledryer.play.status.${key}`, values);
}

function TumbledryerControls({
  wash,
  shown,
  status,
  onChange,
}: {
  wash: Wash;
  shown: TumbledryerFigures;
  status: string;
  onChange: (next: Partial<Wash>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tumbledryer.play.${key}`);
  return (
    <>
      {/* Three lines kept free: the sentences are of different lengths, and the figures below would jump. */}
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary">{status}</StatusLine>
      <SliderField
        label={p("rpm")}
        unit={p("rpm_unit")}
        value={wash.rpm}
        {...RPM}
        digits={0}
        readoutClassName="w-40"
        hint={p("rpm_hint")}
        marks={[1400]}
        onChange={(v) => onChange({ rpm: clamp(v, RPM) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={wash.load_kg}
        {...LOAD}
        digits={1}
        onChange={(v) => onChange({ load_kg: clamp(v, LOAD) })}
      />
      <Figures
        tiles={[
          { key: "spin", label: p("spin_litre"), value: shown.spin_wh_kg, digits: 0, unit: "Wh" },
          { key: "dry", label: p("dry_litre"), value: shown.dry_wh_kg, digits: 0, unit: "Wh" },
          { key: "less", label: p("less"), value: shown.less_kg, digits: 2, unit: "L" },
          { key: "saved", label: p("saved"), value: 1000 * shown.less_kwh, digits: 0, unit: "Wh" },
        ]}
      />
    </>
  );
}

function TumbledryerPlay({ wash, onWash }: { wash: Wash; onWash: (next: Wash) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tumbledryer.play.${key}`);
  // For a reader who asked for reduced motion the wash is dry from the start: the picture that says it all.
  const [out, setOut] = useState(() => (startsRunning() ? 0 : 1));
  const { running, setRunning } = useRunning({});
  const shown = figures(wash);
  const status = useStatus(wash, out, shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, out + dt / RUN_S);
    setOut(next);
    if (next >= 1) setRunning(false);
  });

  const run = (next: boolean) => {
    if (next && out >= 1) setOut(0);
    setRunning(next);
  };
  const change = (next: Partial<Wash>) => onWash({ ...wash, ...next });

  // A check case's "Set it up": its wash, dry at once, so that every number stands there.
  useCheckSetting("tumbledryer", (setting) => {
    const dryer = DRYERS.find((name) => name === setting.dryer) ?? wash.dryer;
    onWash({
      load_kg: settingNumber(setting, "load_kg", wash.load_kg),
      rpm: settingNumber(setting, "rpm", wash.rpm),
      dryer,
    });
    setRunning(false);
    setOut(1);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={out > 0 && out < 1} />
          <RestartButton onClick={() => setOut(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("dryer")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={wash.dryer}
            onChange={(v: string) => change({ dryer: DRYERS.find((name) => name === v) ?? wash.dryer })}
            options={DRYERS.map((name) => ({ value: name, label: t(`experiments.tumbledryer.dryers.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView wash={wash} out={out} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TumbledryerControls wash={wash} shown={shown} status={status} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
