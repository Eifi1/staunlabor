import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { TunnelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tunnel";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  chances,
  figures,
  grid,
  isBehind,
  look,
  runSteps,
  STEP_FS,
  type Psi,
  type TunnelFigures,
  type Wall,
} from "./simulate/tunnel";
import { SIDE } from "./stage";
import { TunnelComputed, TunnelModel, TunnelTrick } from "./tunnel-sections";
import { SceneView, ShareChart } from "./tunnel-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: both energies in eV, the thickness in nm. */
const EV = { lowest: 1, highest: 10 } as const;
const NM = { lowest: 0.05, highest: 1 } as const;
/** Three settings to go to: a little short, as far short as in a microscope, and more than enough. */
const PRESETS = [
  { key: "short", wall: { energy_ev: 4, height_ev: 5, width_nm: 0.5 } },
  { key: "microscope", wall: { energy_ev: 5, height_ev: 10, width_nm: 0.5 } },
  { key: "enough", wall: { energy_ev: 6.5, height_ev: 5, width_nm: 0.5 } },
] as const;
/** The picture's clock: femtoseconds of the wave in a second of the reader's. */
const FS_PER_S = 3;
/** The preview rests on the parted wave for as long, in the wave's femtoseconds. */
const REST_FS = 6;
/** From this share on "of 1000 electrons so many", below it "one of so many". */
const FEW = 0.01;
/** From this part on the status names those with energy enough to get over the wall. */
const MANY_ABOVE = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The wave now and the electrons found: `drawn` counts every chance number used, so that a new start finds others. */
interface Run {
  psi: Psi;
  tFs: number;
  cells: readonly number[];
  drawn: number;
}

const startOf = (wall: Wall, drawn: number): Run => ({ psi: begin(wall), tFs: 0, cells: [], drawn });

const wallOf = ({ energy_ev, height_ev, width_nm }: TunnelRequest): Wall => ({ energy_ev, height_ev, width_nm });

/** The wall a check case asks for, over the reader's. */
function wallFrom(current: Wall, setting: CheckSetting): Wall {
  return {
    energy_ev: settingNumber(setting, "energy_ev", current.energy_ev),
    height_ev: settingNumber(setting, "height_ev", current.height_ev),
    width_nm: settingNumber(setting, "width_nm", current.width_nm),
  };
}

/**
 * Through the wall (`experiments.tunnel`): an electron's wave running at a wall it
 * is too slow for, a ball beside it, and the places where electrons are found,
 * from the browser port (`simulate/tunnel.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TunnelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tunnel as TunnelRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="tunnel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tunnel.at.ball")}</p>
          <p>{t("experiments.tunnel.at.play")}</p>
          <p>{t("experiments.tunnel.at.look")}</p>
        </>
      }
      whatHappens={<TunnelModel />}
      computed={<TunnelComputed />}
      sweetSpot={<TunnelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TunnelPlay start={wallOf(start)} seed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The wave meeting the wall and parting, again and again, for the overview. */
export function TunnelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tunnel as TunnelRequest | undefined;
  if (!start) return <PreviewPending />;
  return <TunnelPlay start={wallOf(start)} seed={start.seed} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether a ball would get over, and how many electrons are found behind. */
function statusOf(s: Say, wall: Wall, shown: TunnelFigures, locale: string) {
  const { energy_ev: e, height_ev: v } = wall;
  const ev = formatNumber(Math.abs(v - e), 1, locale);
  const share = shown.packet_share;
  const ball = s(e < v ? "short" : e > v ? "over" : "level", { ev });
  const electrons =
    share >= FEW
      ? s("per_thousand", { n: formatNumber(1000 * share, share > 0.995 ? 1 : 0, locale) })
      : s("one_in", { n: formatSig(Number((1 / share).toPrecision(2)), locale, 16) });
  const above =
    e < v && shown.above >= MANY_ABOVE ? ` ${s("above", { n: formatNumber(100 * shown.above, 0, locale) })}` : "";
  return `${ball} ${electrons}${above}`;
}

/** The three settings to go to, above the views. */
function TunnelPresets({ onWall }: { onWall: (next: Wall) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-2">
      {PRESETS.map(({ key, wall }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onWall(wall)}>
          {t(`experiments.tunnel.play.presets.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** The electron, the wall, what is seen and the figures, in the column beside the views. */
function TunnelControls({
  wall,
  onWall,
  shown,
  behind,
  looked,
}: {
  wall: Wall;
  onWall: (next: Wall) => void;
  shown: TunnelFigures;
  behind: number;
  looked: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.tunnel.play.${key}`, o);
  const tenths = (v: number) => Math.round(clamp(v, EV.lowest, EV.highest) * 10) / 10;
  const energy = { unit: "eV", min: EV.lowest, max: EV.highest, step: 0.1, digits: 1 };
  return (
    <>
      <SliderField
        label={p("energy")}
        {...energy}
        value={wall.energy_ev}
        hint={p("energy_hint")}
        onChange={(v) => onWall({ ...wall, energy_ev: tenths(v) })}
      />
      <SliderField
        label={p("height")}
        {...energy}
        value={wall.height_ev}
        hint={p("height_hint")}
        onChange={(v) => onWall({ ...wall, height_ev: tenths(v) })}
      />
      <SliderField
        label={p("width")}
        unit="nm"
        value={wall.width_nm}
        min={NM.lowest}
        max={NM.highest}
        step={0.05}
        digits={2}
        hint={p("width_hint")}
        onChange={(v) => onWall({ ...wall, width_nm: Math.round(clamp(v, NM.lowest, NM.highest) * 20) / 20 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), wall, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "hits",
            label: p("hits_tile"),
            value: looked === 0 ? null : behind,
            digits: 0,
            note: p("hits_note", { n: formatNumber(looked, 0, locale) }),
          },
          { key: "exact", label: p("exact_tile"), value: 1 / shown.share, digits: shown.share > 0.1 ? 1 : 0 },
          {
            key: "tenth",
            label: p("tenth_tile"),
            value: shown.tenth,
            digits: 1,
            unit: "×",
            note: shown.tenth === null ? p("tenth_none") : undefined,
          },
          { key: "above", label: p("above_tile"), value: 100 * shown.above, digits: 1, unit: "%" },
          { key: "speed", label: p("speed_tile"), value: 1000 * shown.speed_nm_fs, digits: 0, unit: "km/s" },
          { key: "wavelength", label: p("wave_tile"), value: shown.wavelength_nm, digits: 2, unit: "nm" },
        ]}
      />
    </>
  );
}

function TunnelPlay({ start, seed, preview = false, paused = false }: { start: Wall; seed: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [wall, setWall] = useState(start);
  const [run, setRun] = useState(() => startOf(start, 0));
  const lines = useMemo(() => grid(wall), [wall]);
  const shown = useMemo(() => figures(wall), [wall]);
  const total = runSteps(wall);
  const done = (tFs: number) => Math.min(total, Math.floor(tFs / STEP_FS + 1e-6));
  const over = done(run.tFs) >= total;

  useFrameLoop(running && (preview || !over), (dt) => {
    const tFs = run.tFs + dt * FS_PER_S;
    if (preview && tFs > shown.run_fs + REST_FS) {
      setRun(startOf(wall, 0));
      return;
    }
    setRun({ ...run, tFs, psi: advance(lines, run.psi, done(tFs) - done(run.tFs)) });
  });

  /** Another wall: the wave from the start again, nothing found yet. */
  const change = (next: Wall) => {
    setWall(next);
    setRun(startOf(next, run.drawn));
  };

  /** Sends so many electrons and finds each: the wave goes to the end of its run first. */
  const send = (count: number) => {
    const psi = advance(lines, run.psi, total - done(run.tFs));
    const cells = [...run.cells, ...look(chances(psi), seed, run.drawn, count)];
    setRun({ psi, tFs: Math.max(run.tFs, shown.run_fs), cells, drawn: run.drawn + count });
  };

  // A check case's "Set it up": its electron and its wall.
  useCheckSetting("tunnel", (setting) => {
    if (preview) return false;
    change(wallFrom(wall, setting));
    return true;
  });

  const scene = (
    <SceneView
      wall={wall}
      chances={chances(run.psi)}
      share={shown.packet_share}
      tFs={Math.min(run.tFs, shown.run_fs)}
      cells={run.cells}
      first={run.drawn - run.cells.length}
    />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.tunnel.play.${key}`);
  const again = () => setRun(startOf(wall, run.drawn));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(next) => {
              if (next && over) again();
              setRunning(next);
            }}
            started={run.tFs > 0 && !over}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button size="sm" aria-label={p("one")} onClick={() => send(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button size="sm" aria-label={p("hundred")} onClick={() => send(100)}>
            +{formatNumber(100, 0, locale)}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TunnelPresets onWall={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart wall={wall} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tunnel.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TunnelControls
            wall={wall}
            onWall={change}
            shown={shown}
            behind={run.cells.filter((cell) => isBehind(wall, cell)).length}
            looked={run.cells.length}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
