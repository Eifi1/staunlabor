import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EulersolidRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eulersolid";
import { EulersolidComputed, EulersolidModel, EulersolidTrick } from "./eulersolid-sections";
import { SolidView, TallyView, type View } from "./eulersolid-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, MOST, type EulersolidFigures, type Setup, type SolidName } from "./simulate/eulersolid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The view goes round the solid so many degrees a second: once in twenty seconds. */
const PACE_DEG_S = 18;
/** From where the solid is seen at first, the cut corner in front, and how far round and up or down the reader can go, degrees. */
const START: View = { yaw: 115, tilt: 30 };
const YAW = [0, 360] as const;
const TILT = [-80, 80] as const;
const FULL = 360;
/** The football: every corner of the icosahedron cut off. */
const FOOTBALL: Setup = { solid: "icosahedron", cuts: MOST.icosahedron[0], roofs: 0 };
/** The preview shows the football for so long, then cuts it out of the icosahedron again, so many corners a second. */
const PREVIEW = { round_s: 11, whole_s: 4, cuts_s: 2 } as const;
const SOLID_NAMES = [
  "tetrahedron",
  "cube",
  "octahedron",
  "dodecahedron",
  "icosahedron",
  "ring",
] as const satisfies readonly SolidName[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const solidOf = (name: unknown) => SOLID_NAMES.find((one) => one === name);

/**
 * Corners minus edges plus faces (`experiments.eulersolid`): a solid whose corners are cut off and on whose faces roofs are set, its
 * parts counted anew each time; from the browser port (`simulate/eulersolid.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function EulersolidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eulersolid as EulersolidRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="eulersolid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eulersolid.at.count")}</p>
          <p>{t("experiments.eulersolid.at.here")}</p>
        </>
      }
      whatHappens={<EulersolidModel />}
      computed={<EulersolidComputed />}
      sweetSpot={<EulersolidTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EulersolidCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The football, and how it is cut out of the icosahedron, for the overview. */
export function EulersolidPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  if (!defaults.data?.eulersolid) return <PreviewPending />;
  const cutting = (time % PREVIEW.round_s) - PREVIEW.whole_s;
  const cuts = cutting < 0 ? FOOTBALL.cuts : Math.min(FOOTBALL.cuts, Math.floor(cutting * PREVIEW.cuts_s));
  return <SolidView setup={{ ...FOOTBALL, cuts }} view={{ ...START, yaw: (START.yaw + PACE_DEG_S * time) % FULL }} />;
}

/** The line itself, how many corners and roofs, from where one looks, and what is counted. Whoever is in the field of the way
 *  round stops the turning (`onHold`), or the next frame would write over what he types. */
function Controls({
  setup,
  onSetup,
  view,
  onView,
  onHold,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  view: View;
  onView: (change: Partial<View>) => void;
  onHold: () => void;
  shown: EulersolidFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.eulersolid.play.${key}`);
  const whole = (value: number) => formatNumber(value, 0, locale);
  const [corners, faces] = MOST[setup.solid];
  const sum: Record<string, string> = {
    v: whole(shown.corners),
    e: whole(shown.edges),
    f: whole(shown.faces),
    x: whole(shown.balance),
  };
  const kind: Record<string, string> =
    shown.kind === "dome"
      ? { five: whole(shown.fives), six: whole(shown.sixes) }
      : { five: whole(shown.pentagons), six: whole(shown.hexagons) };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t("experiments.eulersolid.play.status.sum", sum)} {t(`experiments.eulersolid.play.status.${shown.kind}`, kind)}
      </p>
      <SliderField
        label={p("cuts")}
        unit=""
        value={setup.cuts}
        min={0}
        max={corners}
        step={1}
        digits={0}
        hint={p("cuts_hint")}
        onChange={(v) => onSetup({ cuts: Math.round(clamp(v, [0, corners])) })}
      />
      <SliderField
        label={p("roofs")}
        unit=""
        value={setup.roofs}
        min={0}
        max={faces}
        step={1}
        digits={0}
        hint={p("roofs_hint")}
        onChange={(v) => onSetup({ roofs: Math.round(clamp(v, [0, faces])) })}
      />
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("yaw")}
          unit="°"
          value={view.yaw}
          min={YAW[0]}
          max={YAW[1]}
          step={1}
          digits={0}
          hint={p("yaw_hint")}
          onChange={(v) => onView({ yaw: clamp(v, YAW) })}
        />
      </div>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={view.tilt}
        min={TILT[0]}
        max={TILT[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onView({ tilt: clamp(v, TILT) })}
      />
      <Figures
        tiles={[
          { key: "corners", label: p("corners_tile"), value: shown.corners, digits: 0, unit: "" },
          { key: "edges", label: p("edges_tile"), value: shown.edges, digits: 0, unit: "" },
          { key: "faces", label: p("faces_tile"), value: shown.faces, digits: 0, unit: "" },
        ]}
      />
    </>
  );
}

function EulersolidCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eulersolid.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [view, setView] = useState<View>(START);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setView((before) => ({ ...before, yaw: (before.yaw + dt * PACE_DEG_S) % FULL })));

  useCheckSetting("eulersolid", (setting) => {
    const solid = solidOf(setting.solid) ?? setup.solid;
    setSetup({ solid, cuts: settingNumber(setting, "cuts", 0), roofs: settingNumber(setting, "roofs", 0) });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={view.yaw !== START.yaw}
            labels={{ start: p("start") }}
          />
          <Button size="sm" variant="secondary" onClick={() => setSetup(FOOTBALL)}>
            {p("football")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("solid")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.solid}
            onChange={(v: string) => {
              const solid = solidOf(v);
              // Another solid comes whole: it has other corners and faces.
              if (solid) setSetup({ solid, cuts: 0, roofs: 0 });
            }}
            options={SOLID_NAMES.map((name) => ({ value: name, label: p(`solids.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SolidView setup={setup} view={view} />
            <figcaption className="text-center text-caption text-muted">
              {p(setup.solid === "ring" ? "caption_ring" : "caption_solid")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <TallyView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_tally")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            setup={setup}
            onSetup={(part) => setSetup((s) => ({ ...s, ...part }))}
            view={view}
            onView={(part) => {
              // Or the next frame would write over the way round.
              if (part.yaw !== undefined) setRunning(false);
              setView((v) => ({ ...v, ...part }));
            }}
            onHold={() => setRunning(false)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
