import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/slot";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { TO_DEG, TO_RAD } from "./simulate/python";
import { SLOTS, crossing, figures, inPane, roomM, type Rod, type Slot, type SlotFigures } from "./simulate/slot";
import { SlotBuildCard, SlotComputed, SlotModel, SlotTrick } from "./slot-sections";
import { FrontView, SlantView, turnAtHeight } from "./slot-views";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A turn every twelve seconds: slow enough to follow the rod down the slot. */
const TURN_RAD_S = (2 * Math.PI) / 12;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The play starts with the rod parallel to the pane, a quarter turn before the waist. */
const START_RAD = -Math.PI / 2;

/** The build a check case's setting asks for: its rod, the rest as `build`. */
function buildOf(build: Rod, setting: CheckSetting): Rod {
  return {
    distance_m: settingNumber(setting, "distance_m", build.distance_m),
    slant_deg: settingNumber(setting, "slant_deg", build.slant_deg),
    thickness_m: settingNumber(setting, "thickness_m", build.thickness_m),
  };
}

/** A turn as the page shows it, from −180° to 180°, 0° with the waist in the pane. */
const wrapped = (turn: number) => turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));

/**
 * The hyperbolic slot (`experiments.slot`): a straight rod slanted on a
 * turning axle passes a curved slot in a pane, drawn from above at a slant and
 * front-on, from the browser port (`simulate/slot.ts`, held to the engine by
 * `simulate.test.ts`). No route: the rod comes with the defaults.
 */
export function SlotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Rod | null>(null);
  const [slot, setSlot] = useState<Slot>("hyperbola");
  const [guides, setGuides] = useState(false);
  const start = defaults.data?.slot;
  const build: Rod | null = built ?? start ?? null;
  // A check case's "Set it up": the rod here, and the hyperbola's slot; the
  // play, built anew for it, turns the axle to the case's turn.
  useTakeCheckRequest("slot", build, (setting, current) => {
    const next = buildOf(current, setting);
    setSlot("hyperbola");
    if (!sameBuild(next, current)) setBuild(next);
  });
  // The figures and the trick's chart take some tens of milliseconds a rod:
  // worked out, and the twin drawn, for the rod the sliders have settled on,
  // so a slider keeps up with the finger dragging it.
  const settled = useDeferredValue(build);
  const shown = useMemo(() => (settled ? { rod: settled, figures: figures(settled) } : null), [settled]);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="slot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.slot.at.rod")}</p>
          <p>{t("experiments.slot.at.turn")}</p>
        </>
      }
      whatHappens={<SlotModel />}
      computed={<SlotComputed />}
      sweetSpot={
        shown ? (
          <SlotTrick rod={shown.rod} shown={shown.figures} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !build || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SlotPlay
            key={JSON.stringify(shown.rod)}
            rod={shown.rod}
            shown={shown.figures}
            slot={slot}
            onSlot={setSlot}
            guides={guides}
            onGuides={setGuides}
            held={held}
          />
          <SlotBuildCard rod={build} shown={shown.figures} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The rod turning through its slot, from above at a slant and front-on, for the overview. */
export function SlotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const rod = defaults.data?.slot;
  const shown = useMemo(() => (rod ? figures(rod) : null), [rod]);
  return rod && shown ? (
    <SlotPlay rod={rod} shown={shown} slot="hyperbola" guides preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The rod's crossing of the pane and the room left at this turn, and the
 *  slot's verdict, which the answer holds back. */
function SlotReadings({
  rod,
  slot,
  turn,
  shown,
  held,
}: {
  rod: Rod;
  slot: Slot;
  turn: number;
  shown: SlotFigures;
  held?: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cross = inPane(rod, turn) ? crossing(rod, turn) : null;
  const room = roomM(rod, slot, turn);
  const mm = (m: number) => formatNumber(m * 1000, 1, locale);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "turn", label: t("experiments.slot.play.turn"), value: turn * TO_DEG, digits: 0, unit: "°" },
    { key: "height", label: t("experiments.slot.play.height"), value: cross && cross[1] * 100, digits: 1, unit: "cm" },
    { key: "out", label: t("experiments.slot.play.out"), value: cross && cross[0] * 100, digits: 1, unit: "cm" },
    {
      key: "room",
      label: t("experiments.slot.play.room"),
      value: room === null ? null : room * 1000,
      digits: 1,
      unit: "mm",
      tone: room !== null && room < 0 ? "danger" : undefined,
      held: held ? !held.shown : false,
    },
  ];
  const verdict =
    slot === "hyperbola"
      ? t("experiments.slot.play.passes", { room: mm(shown.hyperbola_room_m) })
      : shown.arc_room_m < 0
        ? t("experiments.slot.play.stuck", { depth: mm(-shown.arc_room_m), height: cm(shown.arc_tight_z_m) })
        : t("experiments.slot.play.squeezes", { room: mm(shown.arc_room_m) });
  return (
    <>
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm font-medium text-primary">{verdict}</p>
        </HeldAnswer>
      )}
      <Figures tiles={tiles} />
    </>
  );
}

function SlotPlay({
  rod,
  shown,
  slot,
  onSlot,
  guides,
  onGuides,
  held,
  preview = false,
  paused = false,
}: {
  rod: Rod;
  shown: SlotFigures;
  slot: Slot;
  onSlot?: (next: Slot) => void;
  guides: boolean;
  onGuides?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [turn, setTurn] = useState(START_RAD);
  // How far the axle has turned, any way, since this play began: half a turn,
  // and the rod has been through the pane once.
  const travelled = useRef(0);
  const move = (next: number) => {
    travelled.current += Math.abs(next - turn);
    if (travelled.current >= Math.PI && !held?.shown) held?.show();
    setTurn(wrapped(next));
  };

  useFrameLoop(running, (dt) => move(turn + TURN_RAD_S * (preview ? 1 : speed) * dt));

  // A check case's "Set it up": once the play is the case's rod, the axle
  // turned to the case's turn and held there.
  useCheckSetting("slot", (setting) => {
    if (preview || !sameBuild(buildOf(rod, setting), rod)) return false;
    setTurn(settingNumber(setting, "turn_deg", 0) * TO_RAD);
    setRunning(false);
    return true;
  });

  const tight = slot === "arc" && shown.arc_room_m < 0 && held?.shown ? turnAtHeight(rod, -shown.arc_tight_z_m) : null;
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
      <SlantView
        rod={rod}
        slot={slot}
        turn={turn}
        onGrab={() => setRunning(false)}
        onTurn={preview ? undefined : move}
      />
      <FrontView
        rod={rod}
        slot={slot}
        turn={turn}
        guides={guides}
        tight={tight}
        onGrab={() => setRunning(false)}
        onTurn={preview ? undefined : move}
      />
    </div>
  );
  if (preview) return views;

  return (
    <WidgetCard
      title={t("experiments.slot.play.title")}
      hint={t("experiments.slot.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setTurn(START_RAD)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.slot.play.slot")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={slot}
            onChange={(v: Slot) => onSlot?.(v)}
            options={SLOTS.map((s) => ({ value: s, label: t(`experiments.slot.play.slots.${s}`) }))}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.slot.play.caption")}
              {slot === "arc" ? ` ${t("experiments.slot.play.caption_arc")}` : ""}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.slot.play.guides")}
            description={t("experiments.slot.play.guides_hint")}
            checked={guides}
            onCheckedChange={(on: boolean) => onGuides?.(on)}
          />
          <SlotReadings rod={rod} slot={slot} turn={turn} shown={shown} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}
