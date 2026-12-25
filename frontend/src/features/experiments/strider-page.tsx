import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StriderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/strider";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HOLY, LEGS, PARTS, type Part, type StriderFigures, type Walker } from "./simulate/strider";
import { SIDE } from "./stage";
import { StriderComputed, StriderModel, StriderTrick } from "./strider-sections";
import { HandoverChart, strideOf, WalkerView } from "./strider-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the crank turns, degrees a second. */
const PACE = 72;
/** How far a part's slider goes from Jansen's length either way, and the part it opens with. */
const SPREAD = 0.08;
const FIRST_PART: Part = "k";

const tenths = (v: number) => Math.round(v * 10) / 10;
/** The slider's ends for a part, on the tenth of a centimetre. */
const rangeOf = (part: Part) => [tenths(HOLY[part] * (1 - SPREAD)), tenths(HOLY[part] * (1 + SPREAD))] as const;
const isPart = (value: string): value is Part => PARTS.some((part) => part === value);

/** The walker a check case asks for, over the reader's. */
function walkerFrom(w: Walker, setting: CheckSetting): Walker {
  const lengths = Object.fromEntries(PARTS.map((part) => [part, settingNumber(setting, part, w[part])]));
  return { ...w, ...lengths, legs: settingNumber(setting, "legs", w.legs) };
}

/** Where the crank stands: round and round where it can, as far as the rods let it where it sticks. */
const crankAt = (turnDeg: number, shown: StriderFigures) =>
  shown.goes ? turnDeg : Math.min(turnDeg % 360, shown.last_deg ?? 0);

/**
 * The crank that walks (`experiments.strider`): Theo Jansen's leg, on one to six
 * of which a body walks, from the browser port (`simulate/strider.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StriderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.strider as StriderRequest | undefined) ?? null;
  const [chosen, setWalker] = useState<Walker | null>(null);
  const walker = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="strider"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.strider.at.leg")}</p>
          <p>{t("experiments.strider.at.play")}</p>
          <p>{t("experiments.strider.at.real")}</p>
        </>
      }
      whatHappens={<StriderModel />}
      computed={<StriderComputed />}
      sweetSpot={<StriderTrick walker={start} />}
    >
      {defaults.isPending || !walker ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StriderPlay walker={walker} onWalker={setWalker} />
      )}
    </ExhibitFrame>
  );
}

/** Six legs walking, for the overview. */
export function StriderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.strider as StriderRequest | undefined;
  return start ? <StriderShow walker={start} paused={paused} /> : <PreviewPending />;
}

function StriderShow({ walker, paused }: { walker: Walker } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [turnDeg, setTurnDeg] = useState(0);
  const stride = useMemo(() => strideOf(walker), [walker]);
  useFrameLoop(running, (dt) => setTurnDeg((now) => now + dt * PACE));
  return <WalkerView walker={walker} stride={stride} turnDeg={turnDeg} />;
}

/** What the reader is told: how far a turn goes and how quietly, or where the crank sticks. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  walker: Walker,
  shown: StriderFigures,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.strider.play.status.${key}`, o);
  const { advance, wobble, last_deg } = shown;
  if (advance === null || wobble === null) {
    return last_deg === null ? s("never") : s("sticks", { deg: formatNumber(last_deg, 1, locale) });
  }
  const hip = formatNumber(wobble, 2, locale);
  if (walker.legs === 1) return s("alone", { wobble: hip });
  const said = { legs: String(walker.legs), advance: formatNumber(Math.abs(advance), 0, locale), wobble: hip };
  return s(advance > 0 ? "walks" : "back", said);
}

/** How many legs, which part, and Jansen's own lengths back. */
function StriderChoices({
  walker,
  onWalker,
  part,
  onPart,
}: {
  walker: Walker;
  onWalker: (next: Walker) => void;
  part: Part;
  onPart: (part: Part) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.strider.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup<string>
        label={p("legs")}
        labelPlacement="above"
        size="sm"
        value={String(walker.legs)}
        onChange={(legs) => onWalker({ ...walker, legs: Number(legs) })}
        options={LEGS.map((legs) => ({ value: String(legs), label: String(legs) }))}
      />
      <Select label={p("part")} value={part} onChange={(e) => isPart(e.target.value) && onPart(e.target.value)}>
        {PARTS.map((name) => (
          <option key={name} value={name}>
            {`${name} – ${t(`experiments.strider.parts.${name}`)}`}
          </option>
        ))}
      </Select>
      <Button
        variant="secondary"
        size="sm"
        disabled={PARTS.every((name) => walker[name] === HOLY[name])}
        onClick={() => onWalker({ ...HOLY, legs: walker.legs })}
      >
        {p("holy")}
      </Button>
    </div>
  );
}

/** The part's length, the crank by hand, what is seen and the figures. */
function StriderControls({
  walker,
  onWalker,
  part,
  shown,
  turnDeg,
  onTurn,
}: {
  walker: Walker;
  onWalker: (next: Walker) => void;
  part: Part;
  shown: StriderFigures;
  turnDeg: number;
  onTurn: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.strider.play.${key}`, o);
  const [least, most] = rangeOf(part);
  return (
    <>
      <SliderField
        label={p("length", { part })}
        unit="cm"
        value={walker[part]}
        min={least}
        max={most}
        step={0.1}
        digits={1}
        marks={[HOLY[part]]}
        hint={p("length_hint")}
        onChange={(v) => onWalker({ ...walker, [part]: Math.min(most, Math.max(least, tenths(v))) })}
      />
      <SliderField
        label={p("crank")}
        unit="°"
        value={Math.floor(turnDeg % 360)}
        min={0}
        max={359}
        step={1}
        digits={0}
        hint={p("crank_hint")}
        onChange={(v) => onTurn(Math.min(359, Math.max(0, v)))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, walker, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "advance", label: p("advance"), value: shown.advance, digits: 0, unit: "cm" },
          { key: "wobble", label: p("wobble"), value: shown.wobble, digits: 2, unit: "cm" },
          { key: "hip", label: p("hip"), value: shown.hip, digits: 1, unit: "cm" },
          {
            key: "ground",
            label: p("ground"),
            value: shown.ground === null ? null : 100 * shown.ground,
            digits: 0,
            unit: "%",
          },
          { key: "lift", label: p("lift"), value: shown.lift, digits: 1, unit: "cm" },
          { key: "width", label: p("width"), value: shown.width, digits: 1, unit: "cm" },
          { key: "down", label: p("down"), value: shown.down, digits: 0 },
        ]}
      />
    </>
  );
}

function StriderPlay({ walker, onWalker }: { walker: Walker; onWalker: (next: Walker) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [turned, setTurned] = useState(0);
  const [part, setPart] = useState<Part>(FIRST_PART);
  const shown = useMemo(() => figures(walker), [walker]);
  const stride = useMemo(() => strideOf(walker), [walker]);
  const turnDeg = crankAt(turned, shown);

  useFrameLoop(running, (dt) => {
    const next = turnDeg + dt * PACE;
    setTurned(shown.goes ? next : Math.min(next, shown.last_deg ?? 0));
  });

  /** Another walker sets off from here: the way behind it is forgotten, the crank stays where it is. */
  const change = (next: Walker) => {
    setTurned(turnDeg % 360);
    onWalker(next);
  };
  const turnTo = (deg: number) => {
    setRunning(false);
    setTurned(deg);
  };

  // A check case's "Set it up": its lengths and legs, the crank held where the case has it.
  useCheckSetting("strider", (setting) => {
    onWalker(walkerFrom(walker, setting));
    turnTo(settingNumber(setting, "turn_deg", 0));
    return true;
  });

  const p = (key: string) => t(`experiments.strider.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTurned(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <StriderChoices walker={walker} onWalker={change} part={part} onPart={setPart} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WalkerView walker={walker} stride={stride} turnDeg={turnDeg} part={part} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HandoverChart walker={walker} stride={stride} turnDeg={turnDeg} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.strider.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StriderControls
            walker={walker}
            onWalker={change}
            part={part}
            shown={shown}
            turnDeg={turnDeg}
            onTurn={turnTo}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
