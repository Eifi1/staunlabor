import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { ArchimedesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ArchimedesComputed, ArchimedesModel, ArchimedesTrick } from "./archimedes-sections";
import { DiscsView, LeverView, SideView, SolidsView } from "./archimedes-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/archimedes";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { CUT_PCT, figures, STRETCH_PCT, type ArchimedesFigures, type Setup, type Way } from "./simulate/archimedes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The cut goes from one end to the other in ten seconds, and back. */
const PACE_PCT_S = 10;
const [LOW, HIGH] = CUT_PCT;
const WAYS = ["slices", "lever"] as const satisfies readonly Way[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const wayOf = (name: unknown) => WAYS.find((one) => one === name);

/** The cut's place after so long, sent back at each end, and which way it goes then. */
function sweep(cut: number, up: boolean, dt: number): [cut: number, up: boolean] {
  const next = cut + (up ? 1 : -1) * dt * PACE_PCT_S;
  if (next >= HIGH) return [HIGH, false];
  if (next <= LOW) return [LOW, true];
  return [next, up];
}

/**
 * Ball, cone and cylinder (`experiments.archimedes`): three solids cut at the same place, their slices laid side by side or hung on
 * Archimedes' lever; from the browser port (`simulate/archimedes.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function ArchimedesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.archimedes as ArchimedesRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="archimedes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.archimedes.at.solids")}</p>
          <p>{t("experiments.archimedes.at.here")}</p>
        </>
      }
      whatHappens={<ArchimedesModel />}
      computed={<ArchimedesComputed />}
      sweetSpot={<ArchimedesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ArchimedesCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The three solids, the cut going up and down, for the overview. */
export function ArchimedesPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [[cut], setCut] = useState<[number, boolean]>([65, true]);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setCut(([now, way]) => sweep(now, way, dt)));
  if (!defaults.data?.archimedes) return <PreviewPending />;
  return <SolidsView setup={{ way: "slices", cut_pct: cut, stretch_pct: 100 }} />;
}

/** The line itself, where the cut lies, how long the ball is, and the volumes up to the cut. */
function Controls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  shown: ArchimedesFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.archimedes.play.${key}`);
  const name = (key: string) => t(`experiments.archimedes.names.${key}`);
  const { way, stretch_pct } = setup;
  const says: Record<string, string> = {
    ball: formatSig(shown.ball_pct, locale),
    cone: formatSig(shown.cone_pct, locale),
    both: formatSig(shown.ball_pct + shown.cone_pct, locale),
    arm: formatSig(shown.length_cm, locale),
    along: formatSig(shown.along_cm, locale),
  };
  return (
    <>
      <StatusLine>
        {t(`experiments.archimedes.play.status.${way}`, says)}
        {stretch_pct !== 100 && ` ${p(stretch_pct < 100 ? "status.flat" : "status.tall")}`}
      </StatusLine>
      <SliderField
        label={p("cut")}
        unit="%"
        value={Math.round(setup.cut_pct)}
        min={LOW}
        max={HIGH}
        step={1}
        digits={0}
        hint={p(`cut_hint_${way}`)}
        onChange={(v) => onSetup({ cut_pct: Math.round(clamp(v, CUT_PCT)) })}
      />
      <SliderField
        label={p("stretch")}
        unit="%"
        value={stretch_pct}
        min={STRETCH_PCT[0]}
        max={STRETCH_PCT[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("stretch_hint")}
        onChange={(v) => onSetup({ stretch_pct: Math.round(clamp(v, STRETCH_PCT)) })}
      />
      <div className="space-y-1">
        <p className="text-caption text-muted">{p("volumes")}</p>
        <Figures
          tiles={[
            { key: "ball", label: name("ball"), value: shown.ball_cm3, digits: 0, unit: "cm³" },
            {
              key: "cone",
              label: name(way === "lever" ? "cone" : "double_cone"),
              value: shown.cone_cm3,
              digits: 0,
              unit: "cm³",
            },
            { key: "cylinder", label: name("cylinder"), value: shown.cylinder_cm3, digits: 0, unit: "cm³" },
          ]}
        />
      </div>
    </>
  );
}

function ArchimedesCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.archimedes.play.${key}`);
  // Beside the setting, which way the cut goes while it runs.
  const [{ setup }, setState] = useState({ setup: start, up: true });
  const change = (part: Partial<Setup>) => setState((s) => ({ ...s, setup: { ...s.setup, ...part } }));
  const { running, setRunning } = useRunning({ initially: false });
  // While the cut runs, the drawing follows it smoothly and the figures go by whole per cent, as the slider does.
  const shown = useMemo(() => figures({ ...setup, cut_pct: Math.round(setup.cut_pct) }), [setup]);

  useFrameLoop(running, (dt) =>
    setState((s) => {
      const [cut_pct, on] = sweep(s.setup.cut_pct, s.up, dt);
      return { setup: { ...s.setup, cut_pct }, up: on };
    }),
  );

  /** Stops, and leaves the cut where the slider says it is. */
  const stop = () => {
    setRunning(false);
    change({ cut_pct: Math.round(setup.cut_pct) });
  };

  useCheckSetting("archimedes", (setting) => {
    setRunning(false);
    change({
      way: wayOf(setting.way) ?? setup.way,
      cut_pct: settingNumber(setting, "cut_pct", setup.cut_pct),
      stretch_pct: settingNumber(setting, "stretch_pct", 100),
    });
    return true;
  });

  const lever = setup.way === "lever";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={running}
          onRunningChange={(run) => (run ? setRunning(true) : stop())}
          started={setup.cut_pct !== start.cut_pct}
          labels={{ start: p("start") }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={(v: string) => {
              const way = wayOf(v);
              if (way) change({ way });
            }}
            options={WAYS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {lever ? <LeverView setup={setup} /> : <SolidsView setup={setup} />}
            <figcaption className="text-center text-caption text-muted">
              {p(lever ? "caption_lever" : "caption_solids")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            {lever ? <SideView setup={setup} /> : <DiscsView setup={setup} />}
            <figcaption className="text-center text-caption text-muted">
              {p(lever ? "caption_side" : "caption_discs")}
            </figcaption>
          </figure>
        </div>
        {/* A field entered while the cut runs is the reader's: the cut stops where the slider says it is. */}
        <div className={SIDE.column} onFocusCapture={() => running && stop()}>
          <Controls
            setup={setup}
            onSetup={(part) => {
              // Or the next frame would write over the place the reader sets.
              if (part.cut_pct !== undefined) setRunning(false);
              change(part);
            }}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
