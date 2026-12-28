import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LeversRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/levers";
import { ExhibitFrame } from "./exhibit-frame";
import { LeversComputed, LeversModel, LeversTrick } from "./levers-sections";
import { ToolView } from "./levers-views";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, TOOLS, WALNUT_N, type Lever, type LeverFigures, type Tool } from "./simulate/levers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES: readonly Tool[] = ["scissors", "nutcracker", "tweezers"];
/** The sliders' ends. */
const HAND_CM = { lowest: 3, highest: 16 } as const;
const LOAD_CM = { lowest: 1.5, highest: 16 } as const;
const HAND_N = { lowest: 5, highest: 150 } as const;
const WAY_MM = { lowest: 2, highest: 8 } as const;
/** The preview: each tool closes and opens once in this many seconds, in this order. */
const PREVIEW = { period: 3, order: ["nutcracker", "tweezers", "scissors"] as readonly Tool[] };
/** By place in the middle: the kinds' words. */
const KINDS = ["none", "first", "second", "third"] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `lever` with a tool's own lengths. */
function withTool(lever: Lever, tool: Tool): Lever {
  const [across, hand_cm, load_cm] = TOOLS[tool];
  return { ...lever, across, hand_cm, load_cm };
}

/** Which tool the lengths make: a nutcracker whose load is moved past the hand is a pair of tweezers. */
function toolOf(lever: Lever): Tool {
  if (lever.across) return "scissors";
  return lever.load_cm > lever.hand_cm ? "tweezers" : "nutcracker";
}

/** The lever a check case asks for, over the reader's. */
function leverFrom(current: Lever, setting: CheckSetting): Lever {
  const n = (key: Exclude<keyof Lever, "across">) => settingNumber(setting, key, current[key]);
  return {
    across: setting.side === "across",
    hand_cm: n("hand_cm"),
    load_cm: n("load_cm"),
    hand_n: n("hand_n"),
    way_mm: n("way_mm"),
  };
}

/**
 * The three kinds of lever (`experiments.levers`): the reader takes one of three tools, moves hand and load along it and squeezes, from the
 * browser port (`simulate/levers.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LeversPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.levers as LeversRequest | undefined) ?? null;
  const [chosen, setLever] = useState<Lever | null>(null);
  const [squeezed, setSqueezed] = useState(0);
  const lever = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="levers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.levers.at.tools")}</p>
          <p>{t("experiments.levers.at.points")}</p>
        </>
      }
      whatHappens={<LeversModel />}
      computed={<LeversComputed />}
      sweetSpot={<LeversTrick />}
    >
      {defaults.isPending || !lever ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeversPlay
          lever={lever}
          onLever={setLever}
          squeezed={squeezed}
          onSqueezed={setSqueezed}
          onRestart={() => {
            setLever(null);
            setSqueezed(0);
          }}
        />
      )}
    </ExhibitFrame>
  );
}

/** The three tools closing and opening in turn, for the overview. */
export function LeversPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.levers as LeversRequest | undefined;
  const [time, setTime] = useState(0);
  const { period, order } = PREVIEW;
  useFrameLoop(!paused, (dt) => setTime((now) => (now + dt) % (period * order.length)));
  if (!start) return <PreviewPending />;
  const tool = order[Math.min(order.length - 1, Math.floor(time / period))];
  const lever = withTool(start, tool);
  return <ToolView lever={lever} shown={figures(lever)} squeezed={(1 - Math.cos((2 * Math.PI * time) / period)) / 2} />;
}

/** Which kind it is, what is traded for what, and whether a walnut would crack: by the figures as they are written. */
function useStatus(lever: Lever, shown: LeverFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, o?: Record<string, string>) => t(`experiments.levers.play.status.${key}`, o);
  const n = (v: number) => formatNumber(v, 1, locale);
  const values = {
    load: n(shown.load_n),
    hand: n(lever.hand_n),
    way: n(shown.load_mm),
    hand_way: n(lever.way_mm),
  };
  const alike = values.load === values.hand || values.way === values.hand_way;
  const trade = alike ? "same" : shown.gain > 1 ? "more" : "less";
  // Rounded up: a force that is written must be enough.
  const need = n(Math.ceil(10 * shown.need_n - 1e-6) / 10);
  const nut = shown.cracks ? say("cracks", { nut: n(WALNUT_N) }) : say("holds", { need });
  return `${say(KINDS[shown.kind])} ${say(trade, values)} ${nut}`;
}

/** The squeeze, hand and load along the arms, the force and the way, what comes of it and the figures, beside the view. */
function LeversControls({
  lever,
  onLever,
  squeezed,
  onSqueezed,
  shown,
}: {
  lever: Lever;
  onLever: (next: Lever) => void;
  squeezed: number;
  onSqueezed: (next: number) => void;
  shown: LeverFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(lever, shown);
  const p = (key: string) => t(`experiments.levers.play.${key}`);
  const slider = (key: Exclude<keyof Lever, "across">, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: lever[key],
    onChange: (v: number) => onLever({ ...lever, [key]: clamp(v, range.lowest, range.highest) }),
  });
  return (
    <>
      <SliderField
        label={p("squeezed")}
        hint={p("squeezed_hint")}
        unit="%"
        min={0}
        max={100}
        step={1}
        digits={0}
        value={100 * squeezed}
        onChange={(v: number) => onSqueezed(clamp(v, 0, 100) / 100)}
      />
      <SliderField {...slider("load_cm", "cm", LOAD_CM)} step={0.1} digits={1} />
      <SliderField {...slider("hand_cm", "cm", HAND_CM)} step={0.1} digits={1} />
      <SliderField {...slider("hand_n", "N", HAND_N)} step={1} digits={0} marks={[70]} />
      <SliderField {...slider("way_mm", "mm", WAY_MM)} step={0.5} digits={1} />
      {/* Room for all three sentences, or the figures below would jump. */}
      <p role="status" className="min-h-[7lh] text-sm font-medium text-primary">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "gain", label: p("gain"), value: shown.gain, digits: 2, unit: "×" },
          { key: "load_n", label: p("load_n"), value: shown.load_n, digits: 1, unit: "N" },
          { key: "load_mm", label: p("load_mm"), value: shown.load_mm, digits: 1, unit: "mm" },
          { key: "work", label: p("work"), value: shown.work_j, digits: 2, unit: "J" },
          { key: "joint", label: p("joint"), value: shown.joint_n, digits: 1, unit: "N" },
        ]}
      />
    </>
  );
}

function LeversPlay({
  lever,
  onLever,
  squeezed,
  onSqueezed,
  onRestart,
}: {
  lever: Lever;
  onLever: (next: Lever) => void;
  squeezed: number;
  onSqueezed: (next: number) => void;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const shown = figures(lever);

  // A check case's "Set it up": its whole lever, the arms open.
  useCheckSetting("levers", (setting) => {
    onLever(leverFrom(lever, setting));
    onSqueezed(0);
    return true;
  });

  const p = (key: string) => t(`experiments.levers.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            // A hand nearer the joint than its slider goes cannot take the load's place.
            disabled={lever.load_cm < HAND_CM.lowest}
            onClick={() => onLever({ ...lever, hand_cm: lever.load_cm, load_cm: lever.hand_cm })}
          >
            {p("swap")}
          </Button>
          <RestartButton onClick={onRestart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("tool")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={toolOf(lever)}
            onChange={(tool: Tool) => onLever(withTool(lever, tool))}
            options={NAMES.map((tool) => ({ value: tool, label: p(`tools.${tool}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ToolView lever={lever} shown={shown} squeezed={squeezed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LeversControls lever={lever} onLever={onLever} squeezed={squeezed} onSqueezed={onSqueezed} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
