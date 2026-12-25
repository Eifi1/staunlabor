import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { SuperglueRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/superglue";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, FILLERS, GAP_NM, LOAD_KG, type Filler, type Joint, type JointFigures } from "./simulate/superglue";
import { SIDE } from "./stage";
import { SuperglueComputed, SuperglueModel, SuperglueTrick } from "./superglue-sections";
import { JointView, massUnit, PullChart, writeForce, writeLength } from "./superglue-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawn fall takes, s. */
const FALL_S = 0.5;
/** Where the button takes the faces: as close as polished glass has to come. */
const CLOSE_NM = GAP_NM[0];
/** The overview's joint: superglue in a gap of 50 µm with 30 kg on it. */
const PREVIEW: Joint = { filler: "glue", gap_nm: 50_000, load_kg: 30 };
/** The least mass a tile writes, kg: a microgram. */
const LEAST_KG = 1e-9;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** As many digits after the point as make three that count. */
const digitsOf = (value: number) => Math.min(5, Math.max(0, 2 - Math.floor(Math.log10(value))));

/**
 * Glue needs closeness (`experiments.superglue`): a cube of glass under a block, with nothing, water or superglue in the
 * gap, from the browser port (`simulate/superglue.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function SupergluePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.superglue as SuperglueRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="superglue"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.superglue.at.cube")}</p>
          <p>{t("experiments.superglue.at.you")}</p>
        </>
      }
      whatHappens={<SuperglueModel />}
      computed={<SuperglueComputed />}
      sweetSpot={<SuperglueTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SupergluePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The glued cube with its 30 kg swaying a little, for the overview. */
export function SupergluePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  return <JointView joint={PREVIEW} shown={figures(PREVIEW)} drop={0} sway={3 * Math.sin(1.8 * time)} />;
}

/** The gap and the load. */
function Sliders({ joint, onChange }: { joint: Joint; onChange: (next: Partial<Joint>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.superglue.play.${key}`);
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="nm"
        value={joint.gap_nm}
        min={GAP_NM[0]}
        max={GAP_NM[1]}
        step={0.1}
        digits={1}
        log
        readoutClassName="w-40"
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_nm: clamp(v, GAP_NM) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={joint.load_kg}
        min={LOAD_KG[0]}
        max={LOAD_KG[1]}
        step={0.001}
        digits={3}
        log
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_kg: clamp(v, LOAD_KG) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function Readout({ joint, shown }: { joint: Joint; shown: JointFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.superglue.play.${key}`, o);
  const carries = massUnit(shown.carries_kg);
  const tiny = shown.carries_kg < LEAST_KG;
  /** A gap's tile: a slot narrower than the slider goes is none at all. */
  const gapTile = (key: string, nm: number | null) => {
    const large = nm !== null && nm >= 1000;
    const value = nm === null ? null : large ? nm / 1000 : nm;
    return {
      key,
      label: p(key),
      value,
      digits: value === null ? 0 : digitsOf(value),
      unit: large ? "µm" : "nm",
      note: nm === null ? p("never") : nm >= GAP_NM[1] ? p("to_the_end") : undefined,
    };
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${joint.filler}_${shown.holds ? "holds" : "falls"}`, {
          gap: writeLength(joint.gap_nm, locale),
          held: writeForce(shown.held_n, locale),
          weight: writeForce(shown.weight_n, locale),
        })}
      </p>
      <Figures
        tiles={[
          {
            key: "carries",
            label: p("carries"),
            value: tiny ? null : carries.value,
            digits: tiny ? 0 : digitsOf(carries.value),
            unit: carries.unit,
            note: tiny ? p("carries_tiny") : undefined,
          },
          gapTile("widest", shown.widest_nm),
          ...(joint.filler === "none" ? [] : [gapTile("bare", shown.bare_nm)]),
        ]}
      />
    </>
  );
}

/** How far the cube has fallen, 0 to 1; a reader who asked for less motion sees it on the floor at once. */
function useFall(holds: boolean) {
  const [drop, setDrop] = useState(holds ? 0 : 1);
  useFrameLoop(!holds && drop < 1, (dt) => setDrop((d) => Math.min(1, d + (startsRunning() ? dt / FALL_S : 1))));
  return { drop: holds ? 0 : drop, backUp: () => setDrop(0) };
}

function SupergluePlay({ start }: { start: Joint }) {
  const { t } = useTranslation();
  const [joint, setJoint] = useState<Joint>(start);
  const shown = figures(joint);
  const { drop, backUp } = useFall(shown.holds);

  const change = (next: Joint) => {
    // Back at the block before it can fall from there again.
    if (figures(next).holds) backUp();
    setJoint(next);
  };

  // A check case's "Set it up": its filler, its gap and its load.
  useCheckSetting("superglue", (setting) => {
    change({
      filler: FILLERS.find((filler) => filler === setting.filler) ?? joint.filler,
      gap_nm: settingNumber(setting, "gap_nm", joint.gap_nm),
      load_kg: settingNumber(setting, "load_kg", joint.load_kg),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.superglue.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={joint.gap_nm === CLOSE_NM}
          onClick={() => change({ ...joint, gap_nm: CLOSE_NM })}
        >
          {p("play.close")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.filler")}
            labelPlacement="above"
            size="sm"
            value={joint.filler}
            onChange={(filler: Filler) => change({ ...joint, filler })}
            options={FILLERS.map((filler) => ({ value: filler, label: p(`fillers.${filler}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <JointView joint={joint} shown={shown} drop={drop} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PullChart joint={joint} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Sliders joint={joint} onChange={(next) => change({ ...joint, ...next })} />
          <Readout joint={joint} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
