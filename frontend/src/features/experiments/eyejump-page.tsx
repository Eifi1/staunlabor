import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EyejumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eyejump";
import { ExhibitFrame } from "./exhibit-frame";
import { EyejumpComputed, EyejumpModel, EyejumpTrick } from "./eyejump-sections";
import { BEFORE_MS, ClockView, LookView, endOf } from "./eyejump-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ANGLES_DEG,
  FIRSTS_MS,
  LEADS_MS,
  NEXTS_MS,
  WAYS,
  figures,
  ticking,
  type EyejumpFigures,
  type Look,
  type Way,
} from "./simulate/eyejump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The model runs so many times slower than life. */
const SLOWER = 5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The sliders: their ends, the engine's, and values worth finding. */
const SLIDERS = [
  { key: "angle_deg", unit: "°", ends: ANGLES_DEG, step: 1, marks: [20, 22, 55] },
  { key: "first_ms", unit: "ms", ends: FIRSTS_MS, step: 1, marks: [811, 880, 1000] },
  { key: "next_ms", unit: "ms", ends: NEXTS_MS, step: 1, marks: [1000] },
  { key: "lead_ms", unit: "ms", ends: LEADS_MS, step: 1, marks: [50] },
] as const;

/** The setting a check case asks for, over the reader's. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  return {
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
    lead_ms: settingNumber(setting, "lead_ms", current.lead_ms),
    first_ms: settingNumber(setting, "first_ms", current.first_ms),
    next_ms: settingNumber(setting, "next_ms", current.next_ms),
    way: WAYS.find((way) => way === setting.way) ?? current.way,
  };
}

/**
 * The hand that stands still (`experiments.eyejump`): a silent clock the reader looks over to, and a model of the jump of the
 * eye, from the browser port (`simulate/eyejump.ts`, held to the engine by `simulate.test.ts`), whose brain fills in what it
 * did not see. No route: the start comes with the defaults. The page cannot see the reader's eye; it measures nothing of him.
 */
export function EyejumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eyejump as EyejumpRequest | undefined) ?? null;
  const [chosen, setLook] = useState<Look | null>(null);
  const look = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="eyejump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eyejump.at.look")}</p>
          <p>{t("experiments.eyejump.at.model")}</p>
          <p>{t("experiments.eyejump.at.private")}</p>
        </>
      }
      whatHappens={<EyejumpModel />}
      computed={<EyejumpComputed />}
      sweetSpot={<EyejumpTrick start={start} />}
    >
      {defaults.isPending || !look ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ClockCard />
          <ModelCard look={look} onLook={setLook} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's eye jumping to the clock, again and again, for the overview. */
export function EyejumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eyejump as EyejumpRequest | undefined;
  return start ? <PreviewLook look={start} paused={paused} /> : <PreviewPending />;
}

function PreviewLook({ look, paused }: { look: Look; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [t_ms, setTime] = useState<number>(-BEFORE_MS);
  const end = endOf(look);
  useFrameLoop(running, (dt) => setTime((ms) => (ms >= end ? -BEFORE_MS : Math.min(end, ms + (1000 * dt) / SLOWER))));
  return <LookView look={look} t_ms={t_ms} />;
}

/** The reader's own clock: it stands until he starts it, and every step is as long as the next, whatever the frames do. */
function ClockCard() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.eyejump.clock.${key}`);
  /** When the clock was started, as the frames count, and how long ago that was in this one, ms. */
  const [run, setRun] = useState<{ began: number | null; t_ms: number } | null>(null);
  useFrameLoop(run !== null, (_dt, now) =>
    setRun((r) => {
      if (r === null) return r;
      const began = r.began ?? now;
      return { began, t_ms: now - began };
    }),
  );
  return (
    <WidgetCard
      title={c("title")}
      hint={c("hint")}
      actions={
        <RunPauseButton
          running={run !== null}
          onRunningChange={(on) => setRun(on ? { began: null, t_ms: 0 } : null)}
          started={false}
          labels={{ start: c("start"), pause: c("stop") }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ClockView tick={ticking(run?.t_ms ?? 0)} />
            <figcaption className="text-center text-caption text-muted">{c("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-primary">
            <li>{c("wait")}</li>
            <li>{c("jump")}</li>
            <li>{c("notice")}</li>
          </ol>
          <p className="text-sm text-muted">{c("blind")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the eye did, and how long the first step seems beside the next, both to whole milliseconds as they are read. */
function useModelStatus(look: Look, shown: EyejumpFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.eyejump.play.status.${key}`, values);
  const felt = Math.round(shown.felt_ms);
  const off = felt - Math.round(look.next_ms);
  const key = off === 0 ? "same" : off > 0 ? "longer" : "shorter";
  return `${s(look.way, { angle: n(look.angle_deg), jump: n(shown.jump_ms) })} ${s(key, { felt: n(felt), off: n(Math.abs(off)) })}`;
}

/** The model's settings and its figures. */
function ModelControls({
  look,
  shown,
  onLook,
}: {
  look: Look;
  shown: EyejumpFigures;
  onLook: (next: Partial<Look>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eyejump.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(look, shown)}
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => onLook({ first_ms: clamp(Math.round(shown.equal_ms), FIRSTS_MS) })}
      >
        {p("equal")}
      </Button>
      {SLIDERS.map(({ key, ends, marks, ...slider }) => (
        <SliderField
          key={key}
          {...slider}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={look[key]}
          min={ends[0]}
          max={ends[1]}
          digits={0}
          marks={[...marks]}
          disabled={(key === "angle_deg" && look.way === "still") || (key === "lead_ms" && look.way !== "jump")}
          onChange={(v) => onLook({ ...look, [key]: clamp(v, ends) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "jump", label: p("jump_tile"), value: shown.jump_ms, digits: 0, unit: "ms" },
          { key: "effect", label: p("effect_tile"), value: shown.effect_ms, digits: 0, unit: "ms" },
          { key: "equal", label: p("equal_tile"), value: shown.equal_ms, digits: 0, unit: "ms" },
          {
            key: "chance",
            label: p("chance_tile"),
            value: 100 * shown.chance,
            digits: 0,
            unit: "%",
            note: p("chance_note"),
          },
        ]}
      />
    </>
  );
}

/** The model: the eye on its way in slow motion, and the steps as they are and as they seem. */
function ModelCard({ look, onLook }: { look: Look; onLook: (next: Look) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eyejump.play.${key}`);
  const shown = figures(look);
  const end = endOf(look);
  const { running, setRunning } = useRunning({ initially: false });
  /** The model's time, ms; `null` before the first run, after its end and after any change. */
  const [clock, setClock] = useState<number | null>(null);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? -BEFORE_MS) + (1000 * dt) / SLOWER;
    if (next >= end) setRunning(false);
    setClock(next >= end ? null : next);
  });
  const change = (next: Look) => {
    setRunning(false);
    setClock(null);
    onLook(next);
  };

  // A check case's "Set it up": the whole look.
  useCheckSetting("eyejump", (setting) => {
    change(lookFrom(look, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock !== null} />}
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={look.way}
            onChange={(way: Way) => change({ ...look, way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <LookView look={look} t_ms={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls look={look} shown={shown} onLook={(next) => change({ ...look, ...next })} />
        </div>
      </div>
    </WidgetCard>
  );
}
