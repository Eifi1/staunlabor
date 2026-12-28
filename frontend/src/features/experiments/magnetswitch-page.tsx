import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagnetswitchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magnetswitch";
import { ExhibitFrame } from "./exhibit-frame";
import { MagnetswitchComputed, MagnetswitchModel, MagnetswitchTrick } from "./magnetswitch-sections";
import { SwitchView } from "./magnetswitch-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type MagnetswitchFigures, type Setup } from "./simulate/magnetswitch";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the knob's angle, degrees; the gap, mm; the magnets' remanence, T; the load, kg. */
const ANGLE = { min: 0, max: 180, step: 1 } as const;
const GAP = { min: 0.05, max: 3, step: 0.05 } as const;
const REMANENCE = { min: 0.2, max: 1.3, step: 0.05 } as const;
const LOAD = { min: 1, max: 40, step: 1 } as const;
const HALF_DEG = 90;
/** How fast a button turns the knob: from on to off in three seconds. */
const TURN_DEG_S = 60;

/** The preview: the knob turns to off and back, with a rest at each end, seconds. */
const PREVIEW = { turn_s: 5, rest_s: 1.2 } as const;

/** The widest numbers of the sentences that run as the knob turns. */
const RUNNING = { angle: "000", pull: "000.0" };
const ROOM: Room = {
  at: "experiments.magnetswitch.play.status",
  widest: { holds: RUNNING, falls: RUNNING },
};

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

// Kept as they are while the knob turns: set anew with every frame, their formulas would be too.
const MODEL = <MagnetswitchModel />;
const COMPUTED = <MagnetswitchComputed />;

/**
 * A permanent magnet with a switch (`experiments.magnetswitch`): two magnets in one iron body, one of them turned, from the browser
 * port (`simulate/magnetswitch.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MagnetswitchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magnetswitch as MagnetswitchRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="magnetswitch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magnetswitch.at.knob")}</p>
          <p>{t("experiments.magnetswitch.at.see")}</p>
        </>
      }
      whatHappens={MODEL}
      computed={COMPUTED}
      sweetSpot={<MagnetswitchTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagnetswitchPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The knob turning to off and back, for the overview. */
export function MagnetswitchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magnetswitch as MagnetswitchRequest | undefined;
  return start ? <MagnetswitchLoop start={start} paused={paused} /> : <PreviewPending />;
}

function MagnetswitchLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { turn_s, rest_s } = PREVIEW;
  const at = clock % (2 * (turn_s + rest_s));
  // On, there, off, back.
  const there = clamp((at - rest_s) / turn_s, { min: 0, max: 1 });
  const back = clamp((at - 2 * rest_s - turn_s) / turn_s, { min: 0, max: 1 });
  return <SwitchView setup={{ ...start, angle_deg: ANGLE.max * (there - back) }} />;
}

function statusOf(setup: Setup, shown: MagnetswitchFigures) {
  if (setup.angle_deg === ANGLE.max) return "off";
  if (shown.holds) return "holds";
  return shown.release_deg === null ? "heavy" : "falls";
}

function useStatus(setup: Setup, shown: MagnetswitchFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    angle: formatNumber(setup.angle_deg, 0, locale),
    pull: formatNumber(shown.pull_n, 1, locale),
    weight: formatNumber(shown.weight_n, 1, locale),
    most: formatNumber(shown.most_pull_n, 1, locale),
  };
  return t(`experiments.magnetswitch.play.status.${statusOf(setup, shown)}`, values);
}

function MagnetswitchSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magnetswitch.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        {...ANGLE}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={setup.load_kg}
        {...LOAD}
        digits={0}
        onChange={(v) => onChange({ load_kg: Math.round(clamp(v, LOAD)) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        {...GAP}
        digits={2}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_mm: clamp(v, GAP) })}
      />
      <SliderField
        label={p("remanence")}
        unit="T"
        value={setup.remanence_t}
        {...REMANENCE}
        digits={2}
        hint={p("remanence_hint")}
        onChange={(v) => onChange({ remanence_t: clamp(v, REMANENCE) })}
      />
    </>
  );
}

function MagnetswitchPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magnetswitch.play.${key}`);
  /** Where a button is turning the knob to; nothing while it stands. */
  const [target, setTarget] = useState<number | null>(null);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(target !== null, (dt) => {
    if (target === null) return;
    const left = target - setup.angle_deg;
    const step = prefersReducedMotion(false) ? ANGLE.max : TURN_DEG_S * dt;
    const there = Math.abs(left) <= step;
    onSetup({ ...setup, angle_deg: there ? target : setup.angle_deg + Math.sign(left) * step });
    if (there) setTarget(null);
  });

  /** Any change by hand stops the knob. */
  const change = (next: Partial<Setup>) => {
    setTarget(null);
    onSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": the knob and all the rest.
  useCheckSetting("magnetswitch", (setting) => {
    change({
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      gap_mm: settingNumber(setting, "gap_mm", setup.gap_mm),
      remanence_t: settingNumber(setting, "remanence_t", setup.remanence_t),
      load_kg: settingNumber(setting, "load_kg", setup.load_kg),
    });
    return true;
  });

  const off = (target ?? setup.angle_deg) === ANGLE.max;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setTarget(off ? ANGLE.min : ANGLE.max)}>
            {p(off ? "turn_on" : "turn_off")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={(target ?? setup.angle_deg) === HALF_DEG}
            onClick={() => setTarget(HALF_DEG)}
          >
            {p("turn_half")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SwitchView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          {/* Whoever goes to a slider or its number stops the knob, or the next frame would overwrite what is typed. */}
          <div className="space-y-4" onFocusCapture={() => setTarget(null)}>
            <MagnetswitchSliders setup={setup} onChange={change} />
          </div>
          <Figures
            tiles={[
              { key: "carries", label: p("carries"), value: shown.pull_kg, digits: 1, unit: "kg" },
              { key: "moment", label: p("moment"), value: shown.moment_nm, digits: 3, unit: "N·m" },
              { key: "air_moment", label: p("air_moment"), value: shown.air_moment_nm, digits: 3, unit: "N·m" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
