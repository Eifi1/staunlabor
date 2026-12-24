import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { SewingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sewing";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SewingComputed, SewingModel, SewingTrick } from "./sewing-sections";
import { MachineView, SeamView } from "./sewing-views";
import {
  BLOCKED,
  BOBBIN,
  CATCH,
  CLOTH,
  crossing,
  figures,
  HOOK_TURNS,
  moment,
  PULL,
  RATE,
  STITCH,
  type Seam,
} from "./simulate/sewing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the handwheel starts and "one stitch" stops, in turns: the stitch before is made, the cloth
 *  has moved on, the needle is still above it. */
const REST = 0.24;
/** The handwheel's turns a second while the page runs, and the preview's with its start. */
const SPEED = 0.16;
const PREVIEW = { speed: 0.125, start: 3 + REST } as const;
/** The turn at which a bobbin on an axle stops the wheel. */
const STUCK = CATCH + BLOCKED / HOOK_TURNS;

/**
 * The thread that goes round the bobbin (`experiments.sewing`): a sewing machine's lockstitch,
 * turned by hand, from the browser port (`simulate/sewing.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SewingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sewing as SewingRequest | undefined) ?? null;
  const [chosen, setSeam] = useState<Seam | null>(null);
  const seam = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sewing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sewing.at.seam")}</p>
          <p>{t("experiments.sewing.at.play")}</p>
          <p>{t("experiments.sewing.at.real")}</p>
        </>
      }
      whatHappens={<SewingModel />}
      computed={<SewingComputed />}
      sweetSpot={<SewingTrick />}
    >
      {defaults.isPending || !seam ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SewingPlay seam={seam} onSeam={setSeam} />
      )}
    </ExhibitFrame>
  );
}

/** The machine sewing on after three stitches, for the overview. */
export function SewingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sewing as SewingRequest | undefined;
  return start ? <SewingShow seam={start} paused={paused} /> : <PreviewPending />;
}

function SewingShow({ seam, paused }: { seam: Seam } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [turns, setTurns] = useState<number>(PREVIEW.start);
  useFrameLoop(running, (dt) => setTurns((now) => now + dt * PREVIEW.speed));
  return <MachineView seam={seam} turns={turns} />;
}

/** What the machine is doing at this turn of the wheel, as a key of `play.status`. */
function doing(seam: Seam, turns: number): string {
  const now = moment(turns, seam.loose);
  if (!seam.loose) return turns >= STUCK ? "stuck" : "fixed";
  if (now.holds) return "loop";
  if (now.passed > 0 && now.tight < 1) return "tight";
  if (now.fed < now.passed) return "feed";
  return "needle";
}

/** Where the two threads cross, as a key of `play.crossing`. */
function crossingWord(pull: number): string {
  const depth = crossing(pull);
  if (depth === 0) return "top";
  if (depth === 1) return "foot";
  if (Math.abs(depth - 0.5) < 0.01) return "middle";
  return depth < 0.5 ? "above" : "below";
}

/** The handwheel, the seam, the threads' pulls, the bobbin; what is seen and the figures. */
function SewingControls({
  seam,
  onSeam,
  turns,
  onTurns,
}: {
  seam: Seam;
  onSeam: (next: Seam) => void;
  turns: number;
  onTurns: (turns: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sewing.play.${key}`);
  const f = figures(seam);
  const whole = Math.floor(turns);
  return (
    <>
      <SliderField
        label={p("wheel")}
        unit="°"
        value={(turns - whole) * 360}
        min={0}
        max={359}
        step={1}
        digits={0}
        hint={p("wheel_hint")}
        onChange={(v) => onTurns(whole + v / 360)}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {`${p(`status.${doing(seam, turns)}`)} ${seam.loose ? p(`crossing.${crossingWord(seam.pull)}`) : ""}`.trim()}
      </p>
      <SliderField
        label={p("pull")}
        unit="%"
        value={seam.pull * 100}
        min={PULL[0] * 100}
        max={PULL[1] * 100}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("pull_hint")}
        onChange={(v) => onSeam({ ...seam, pull: v / 100 })}
      />
      <SliderField
        label={p("stitch")}
        unit="mm"
        value={seam.stitch}
        min={STITCH[0]}
        max={STITCH[1]}
        step={0.1}
        digits={1}
        onChange={(stitch) => onSeam({ ...seam, stitch })}
      />
      <SliderField
        label={p("cloth")}
        unit="mm"
        value={seam.cloth}
        min={CLOTH[0]}
        max={CLOTH[1]}
        step={0.1}
        digits={1}
        onChange={(cloth) => onSeam({ ...seam, cloth })}
      />
      <SliderField
        label={p("bobbin")}
        unit="m"
        value={seam.bobbin}
        min={BOBBIN[0]}
        max={BOBBIN[1]}
        step={5}
        digits={0}
        onChange={(bobbin) => onSeam({ ...seam, bobbin })}
      />
      <SliderField
        label={p("rate")}
        unit={p("rate_unit")}
        value={seam.rate}
        min={RATE[0]}
        max={RATE[1]}
        step={100}
        digits={0}
        hint={p("rate_hint")}
        onChange={(rate) => onSeam({ ...seam, rate })}
      />
      <Figures
        tiles={[
          { key: "needle", label: p("needle_thread"), value: f.needle_thread, digits: 1, unit: "mm" },
          { key: "under", label: p("bobbin_thread"), value: f.bobbin_thread, digits: 1, unit: "mm" },
          { key: "ratio", label: p("ratio"), value: f.ratio, digits: 1, unit: "m" },
          { key: "seam", label: p("seam"), value: f.seam, digits: 1, unit: "m" },
          { key: "passes", label: p("passes"), value: f.passes, digits: 0, unit: "×" },
          { key: "eye", label: p("eye_speed"), value: f.eye_speed, digits: 1, unit: "m/s" },
          { key: "hook", label: p("hook_turn"), value: f.hook_turn, digits: 1, unit: "ms" },
        ]}
      />
    </>
  );
}

/** The seam a check case asks for, over the reader's. */
function seamFrom(s: Seam, setting: CheckSetting): Seam {
  return {
    stitch: settingNumber(setting, "stitch", s.stitch),
    cloth: settingNumber(setting, "cloth", s.cloth),
    pull: settingNumber(setting, "pull", s.pull),
    rate: settingNumber(setting, "rate", s.rate),
    bobbin: settingNumber(setting, "bobbin", s.bobbin),
    loose: setting.loose !== "no",
  };
}

function SewingPlay({ seam, onSeam }: { seam: Seam; onSeam: (next: Seam) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [turns, setTurns] = useState<number>(REST);
  /** Where the wheel stops by itself after "one stitch"; none while it runs on. */
  const [until, setUntil] = useState<number | null>(null);

  /** The wheel turned to `next`: on an axle no further than the strand lets it. */
  const turnTo = (next: number) => {
    const stop = Math.min(until ?? Infinity, seam.loose ? Infinity : STUCK);
    if (next >= stop) {
      setUntil(null);
      setRunning(false);
    }
    setTurns(Math.min(next, stop));
  };
  useFrameLoop(running, (dt) => turnTo(turns + dt * SPEED));

  /** From the first stitch again, also when the bobbin is put on its axle or taken off. */
  const restart = () => {
    setTurns(REST);
    setUntil(null);
  };
  const byHand = (next: number) => {
    setRunning(false);
    setUntil(null);
    setTurns(seam.loose ? next : Math.min(next, STUCK));
  };
  /** On to where the next stitch is made; for a reader who asked for reduced motion at once. */
  const once = () => {
    const next = Math.floor(turns - REST + 1e-9) + 1 + REST;
    if (startsRunning()) {
      setUntil(next);
      setRunning(true);
    } else byHand(next);
  };

  // A check case's "Set it up": its seam, and the handwheel where the case has it.
  useCheckSetting("sewing", (setting) => {
    const next = seamFrom(seam, setting);
    const at = Math.max(REST, settingNumber(setting, "turns", REST));
    onSeam(next);
    setRunning(false);
    setUntil(null);
    setTurns(next.loose ? at : Math.min(at, STUCK));
    return true;
  });

  const p = (key: string) => t(`experiments.sewing.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              setUntil(null);
              setRunning(next);
            }}
          />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button size="sm" onClick={once}>
            {p("once")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup<"loose" | "fixed">
            label={p("bobbin_lies")}
            labelPlacement="above"
            size="sm"
            value={seam.loose ? "loose" : "fixed"}
            onChange={(how) => {
              restart();
              onSeam({ ...seam, loose: how === "loose" });
            }}
            options={[
              { value: "loose", label: p("loose") },
              { value: "fixed", label: p("on_axle") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <MachineView seam={seam} turns={turns} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SeamView seam={seam} />
            <figcaption className="text-center text-caption text-muted">{p("seam_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SewingControls seam={seam} onSeam={onSeam} turns={turns} onTurns={byHand} />
        </div>
      </div>
    </WidgetCard>
  );
}
