import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PeasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/peas";
import { ExhibitFrame } from "./exhibit-frame";
import { PeasComputed, PeasModel, PeasTrick } from "./peas-sections";
import { ShareView, TreeView } from "./peas-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MOST_SEEDS, POD, children, crop, figures, type Bed, type Partner, type PeasFigures } from "./simulate/peas";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.peas",
  widest: {
    "tree.wrinkled": { n: "0'000" },
    "play.status.skipped": { n: "0'000", w: "0'000", share: "00.0" },
  },
};

/** The harvest while it runs: so many peas a second, and this share of those there are more. */
const PICKING = { peas: 6, share: 0.6 } as const;
/** The preview's harvest, then it begins again with other dice. */
const PREVIEW_PEAS = 160;
const SEEDS = 2 ** 32;
/** Below this chance a child without a hidden copy may be told so, and no percentage is named. */
const RULED_OUT = 1e-4;
/** What a grandparent may carry, by its copies of `r`. */
const GENES = [0, 1, 2] as const;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const cropped = (value: number) => clamp(Math.round(value), 1, MOST_SEEDS);

/** The bed a check case asks for, over the reader's. */
function bedFrom(current: Bed, setting: CheckSetting): Bed {
  const n = (key: "mother" | "father" | "child" | "seeds") => settingNumber(setting, key, current[key]);
  const partner = setting.partner === "self" || setting.partner === "wrinkled" ? setting.partner : current.partner;
  return { ...current, mother: n("mother"), father: n("father"), child: n("child"), seeds: n("seeds"), partner };
}

/**
 * Mendel's peas (`experiments.peas`): round and wrinkled grandparents, a pod of
 * eight children, and the peas one of them bears, as many as the reader harvests;
 * what each pea carries is seen only if the reader looks inside. From the browser
 * port (`simulate/peas.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PeasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.peas as PeasRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="peas"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.peas.at.cross")}</p>
          <p>{t("experiments.peas.at.back")}</p>
          <p>{t("experiments.peas.at.play")}</p>
        </>
      }
      whatHappens={<PeasModel />}
      computed={<PeasComputed />}
      sweetSpot={<PeasTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PeasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The harvest running on, what the peas carry to be seen, for the overview. */
export function PeasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.peas as PeasRequest | undefined;
  return start ? <PeasPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds for this bed and this harvest. */
function statusKey(bed: Bed, f: PeasFigures): string {
  const siblings = children(bed);
  const copies = siblings[bed.child - 1];
  if (copies === 2) return "wrinkled_child";
  if (f.wrinkled === 0) return copies === 0 && f.unseen < RULED_OUT ? "ruled_out" : "none";
  if (bed.partner === "wrinkled") return "crossed";
  // Skipped only if a grandparent had the form and none of the children has it.
  const skipped = Math.max(bed.mother, bed.father) === 2 && !siblings.includes(2);
  return skipped ? "skipped" : "back";
}

/** The grandparents and who dusts the child, and whether one looks into the peas. */
function PeasChoices({
  bed,
  onBed,
  look,
  onLook,
}: {
  bed: Bed;
  onBed: (next: Bed) => void;
  look: boolean;
  onLook: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.peas.play.${key}`);
  const parent = (who: "mother" | "father") => (
    <ToggleGroup
      label={p(who)}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={String(bed[who])}
      onChange={(v: string) => onBed({ ...bed, [who]: Number(v) })}
      options={GENES.map((copies) => ({ value: String(copies), label: p(`genes.${copies}`) }))}
    />
  );
  return (
    <>
      <Switch label={p("look")} description={p("look_hint")} checked={look} onCheckedChange={onLook} />
      {parent("mother")}
      {parent("father")}
      <ToggleGroup
        label={p("partner")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={bed.partner}
        onChange={(v: string) => onBed({ ...bed, partner: v as Partner })}
        options={(["self", "wrinkled"] as const).map((who) => ({ value: who, label: p(`partners.${who}`) }))}
      />
    </>
  );
}

/** The child sown, the peas harvested, the status and the figures. */
function PeasControls({
  bed,
  onChild,
  onSeeds,
  f,
  look,
}: {
  bed: Bed;
  onChild: (child: number) => void;
  onSeeds: (seeds: number) => void;
  f: PeasFigures;
  look: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.peas.play.${key}`, o);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const status = p(`status.${statusKey(bed, f)}`, {
    n: n(bed.seeds),
    w: n(f.wrinkled),
    share: n(100 * f.share, 1),
    unseen: n(100 * f.unseen, f.unseen < 0.01 ? 2 : 0),
  });
  const tile = (key: string, value: number | null, digits: number, unit = ""): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <>
      <SliderField
        label={p("child")}
        unit=""
        value={bed.child}
        min={1}
        max={POD}
        step={1}
        digits={0}
        hint={p("child_hint")}
        onChange={(v) => onChild(clamp(Math.round(v), 1, POD))}
      />
      <SliderField
        label={p("seeds")}
        unit=""
        value={bed.seeds}
        min={1}
        max={MOST_SEEDS}
        step={1}
        digits={0}
        log
        marks={[29]}
        hint={p("seeds_hint")}
        onChange={(v) => onSeeds(cropped(v))}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          tile("round", f.round, 0),
          tile("wrinkled", f.wrinkled, 0),
          tile("ratio", f.wrinkled > 0 ? f.round / f.wrinkled : null, 2),
          tile("share", 100 * f.share, 1, "%"),
          tile("mean", bed.seeds * f.if_hidden, 1),
          tile("sway", bed.seeds * f.scatter, 1),
          { ...tile("hidden", f.round > 0 ? (100 * f.hidden) / f.round : null, 1, "%"), held: !look },
        ]}
      />
    </>
  );
}

function PeasPlay({ start, preview = false, paused = false }: { start: PeasRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [plan, setPlan] = useState<Bed>(start);
  // The peas picked, with the part of one the clock is into the next.
  const [picked, setPicked] = useState(start.seeds);
  const [look, setLook] = useState(preview);
  const seeds = Math.floor(picked);
  const bed = useMemo(() => ({ ...plan, seeds }), [plan, seeds]);
  const peas = useMemo(() => crop(bed), [bed]);
  const f = useMemo(() => figures(bed, peas), [bed, peas]);

  /** Another bed: its first pod, the harvest running on if it ran. */
  const change = (next: Bed) => {
    setPlan(next);
    setPicked(POD);
  };
  const reseeded = { ...plan, seed: (plan.seed + 1) % SEEDS };

  useFrameLoop(running, (dt) => {
    if (preview && seeds >= PREVIEW_PEAS) {
      change(reseeded);
      return;
    }
    const next = Math.min(MOST_SEEDS, picked + dt * (PICKING.peas + (preview ? 0 : PICKING.share * picked)));
    setPicked(next);
    if (next >= MOST_SEEDS) setRunning(false);
  });

  // A check case's "Set it up": its bed and its harvest, at rest.
  useCheckSetting("peas", (setting) => {
    if (preview) return false;
    const next = bedFrom(bed, setting);
    setPlan(next);
    setPicked(next.seeds);
    setRunning(false);
    return true;
  });

  const tree = (
    <TreeView
      bed={bed}
      peas={peas}
      f={f}
      look={look}
      onSow={preview ? undefined : (child) => change({ ...plan, child })}
    />
  );
  if (preview) return tree;

  const p = (key: string) => t(`experiments.peas.play.${key}`);
  /** Harvests from the first pod again where all is in. */
  const go = (on: boolean) => {
    if (on && seeds >= MOST_SEEDS) setPicked(POD);
    setRunning(on);
  };
  const harvest = (next: number) => {
    setRunning(false);
    setPicked(next);
  };
  const figure = (view: ReactNode, caption: string) => (
    <figure className="space-y-1">
      {view}
      <figcaption className="text-center text-caption text-muted">{p(caption)}</figcaption>
    </figure>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={seeds > POD && seeds < MOST_SEEDS} />
          <RestartButton onClick={() => setPicked(POD)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} variant="secondary" label={p("again")} onClick={() => change(reseeded)} />
          <Button
            variant="secondary"
            size="sm"
            disabled={seeds >= MOST_SEEDS}
            onClick={() => harvest(Math.min(MOST_SEEDS, seeds + POD))}
          >
            {p("pod")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <PeasChoices bed={bed} onBed={change} look={look} onLook={setLook} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          {figure(tree, "caption_tree")}
          {figure(<ShareView bed={bed} peas={peas} />, "caption_share")}
        </div>
        <div className={SIDE.column}>
          <PeasControls bed={bed} onChild={(child) => change({ ...plan, child })} onSeeds={harvest} f={f} look={look} />
        </div>
      </div>
    </WidgetCard>
  );
}
