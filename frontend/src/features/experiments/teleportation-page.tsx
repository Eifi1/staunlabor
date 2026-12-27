import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TeleportationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/teleportation";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  attempt,
  CLASSICAL,
  FARTHEST_KM,
  figures,
  MOST_ATOMS,
  MOST_TILT_DEG,
  MOST_TURN_DEG,
  NEAREST_KM,
  tally,
  type Sending,
  type Tally,
  type TeleportationFigures,
} from "./simulate/teleportation";
import { SIDE } from "./stage";
import { TeleportationComputed, TeleportationModel, TeleportationTrick } from "./teleportation-sections";
import { ResultsView, SceneView, type Moment, type Step } from "./teleportation-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The year of the proposal: the first atoms' seed, a new one after every restart. */
const FIRST_SEED = 1993;
/** How long each step of one atom's sending is shown, seconds. */
const STEPS: readonly (readonly [Step, number])[] = [
  ["bring", 1.2],
  ["measured", 0.9],
  ["call", 1.6],
  ["turn", 0.9],
  ["answer", 1.2],
];
const CYCLE = STEPS.reduce((total, [, seconds]) => total + seconds, 0);
/** The overview's twin begins at the measurement and starts over after this many atoms. */
const PREVIEW = { phase: 1.7, loop: 40 } as const;

/** The atoms sent, and how far the next one is, seconds; 0 while none is under way. */
interface Clock {
  sent: number;
  phase: number;
}
const START: Clock = { sent: 0, phase: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The step `phase` seconds into a sending, and how much of it is over. */
function momentAt(phase: number): Moment {
  let left = phase;
  for (const [step, seconds] of STEPS) {
    if (left < seconds) return { step, part: left / seconds };
    left -= seconds;
  }
  return { step: "answer", part: 1 };
}

/** The clock `dt` seconds on: the next atom begins where the last one ended. */
function ticked({ sent, phase }: Clock, dt: number): Clock {
  return phase + dt < CYCLE ? { sent, phase: phase + dt } : { sent: Math.min(MOST_ATOMS, sent + 1), phase: 0 };
}

/**
 * Sent, not copied (`experiments.teleportation`): one atom's state goes over to another by an
 * entangled pair, a measurement and a call of two bits, from the browser port
 * (`simulate/teleportation.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function TeleportationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.teleportation as TeleportationRequest | undefined) ?? null;
  const [chosen, setSending] = useState<Sending | null>(null);
  const sending = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="teleportation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.teleportation.at.labs")}</p>
          <p>{t("experiments.teleportation.at.arrow")}</p>
          <p>{t("experiments.teleportation.at.page")}</p>
        </>
      }
      whatHappens={<TeleportationModel />}
      computed={<TeleportationComputed />}
      sweetSpot={<TeleportationTrick />}
    >
      {defaults.isPending || !sending ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TeleportationPlay sending={sending} onSending={setSending} />
      )}
    </ExhibitFrame>
  );
}

/** Atom after atom with the call made, for the overview. */
export function TeleportationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.teleportation as TeleportationRequest | undefined;
  return start ? <TeleportationPlay sending={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how often atom 3 answers as atom 1 would, and the atoms so far. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  sending: Sending,
  shown: TeleportationFigures,
  counted: Tally,
  sent: number,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.teleportation.play.status.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  // Compared as printed, so "more than 66.7 %" never stands beside 66.7 %.
  const tenths = Math.round(1000 * shown.fidelity);
  const better = tenths > Math.round(1000 * CLASSICAL);
  const call = tenths === 1000 ? "perfect" : better ? "better" : "no_better";
  const says = s(sending.phone === "silent" ? "silent" : call, {
    share: n(100 * shown.fidelity, 1),
    limit: n(100 * CLASSICAL, 1),
  });
  return sent === 0 ? says : `${says} ${s("count", { n: n(sent), same: n(counted.same) })}`;
}

/** The state's direction, the pair and the way. */
function SendingControls({ sending, onSending }: { sending: Sending; onSending: (next: Sending) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.teleportation.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={sending.tilt_deg}
        min={0}
        max={MOST_TILT_DEG}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onSending({ ...sending, tilt_deg: clamp(v, 0, MOST_TILT_DEG) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={sending.turn_deg}
        min={0}
        max={MOST_TURN_DEG}
        step={1}
        digits={0}
        onChange={(v) => onSending({ ...sending, turn_deg: clamp(v, 0, MOST_TURN_DEG) })}
      />
      <SliderField
        label={p("purity")}
        unit="%"
        value={100 * sending.purity}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[33]}
        hint={p("purity_hint")}
        onChange={(v) => onSending({ ...sending, purity: clamp(v / 100, 0, 1) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={sending.distance_km}
        min={NEAREST_KM}
        max={FARTHEST_KM}
        step={1}
        digits={0}
        marks={[143]}
        hint={p("distance_hint")}
        onChange={(v) => onSending({ ...sending, distance_km: clamp(v, NEAREST_KM, FARTHEST_KM) })}
      />
    </>
  );
}

/** The settings, what the reader is told and the figures, in the column beside the views. */
function TeleportationControls({
  sending,
  onSending,
  shown,
  counted,
  sent,
}: {
  sending: Sending;
  onSending: (next: Sending) => void;
  shown: TeleportationFigures;
  counted: Tally;
  sent: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.teleportation.play.${key}`);
  const calls = sending.phone === "call";
  return (
    <>
      <SendingControls sending={sending} onSending={onSending} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, sending, shown, counted, sent, locale)}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share"), value: sent ? (100 * counted.same) / sent : null, digits: 1, unit: "%" },
          { key: "called", label: p("called"), value: 100 * shown.called, digits: 1, unit: "%" },
          { key: "silent", label: p("silent_share"), value: 100 * shown.silent, digits: 1, unit: "%" },
          { key: "unheard", label: p("unheard"), value: Math.hypot(...shown.unheard), digits: 1 },
          {
            key: "light",
            label: p("light"),
            value: calls ? shown.call_ms : null,
            digits: 2,
            unit: "ms",
            note: calls ? undefined : p("no_call"),
          },
        ]}
      />
    </>
  );
}

function TeleportationPlay({
  sending,
  onSending,
  preview = false,
  paused = false,
}: { sending: Sending; onSending?: (next: Sending) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<Clock>(preview ? { sent: 0, phase: PREVIEW.phase } : START);
  const [seed, setSeed] = useState(FIRST_SEED);
  const { sent, phase } = clock;
  const shown = useMemo(() => figures(sending), [sending]);
  const counted = useMemo(() => tally(sending, seed, sent), [sending, seed, sent]);
  const done = sent >= MOST_ATOMS;

  useFrameLoop(running && !done, (dt) =>
    setClock((c) => {
      const next = ticked(c, dt);
      return preview && next.sent >= PREVIEW.loop ? START : next;
    }),
  );

  // Between two atoms the scene stands at the last one's answer.
  const resting = phase === 0 && sent > 0;
  const scene = (
    <SceneView
      sending={sending}
      shown={shown}
      moment={momentAt(resting ? CYCLE : phase)}
      atom={attempt(sending, seed, resting ? sent - 1 : sent)}
      same={counted.same}
      count={sent}
    />
  );

  /** Another state, pair or call: its count begins anew, with the same draws. */
  const change = (next: Sending) => {
    setClock(START);
    onSending?.(next);
  };

  // A check case's "Set it up": its state, its pair, its way and whether anyone calls.
  useCheckSetting("teleportation", (setting) => {
    if (preview || !onSending) return false;
    const n = (key: "tilt_deg" | "turn_deg" | "purity" | "distance_km") => settingNumber(setting, key, sending[key]);
    setRunning(false);
    change({
      tilt_deg: n("tilt_deg"),
      turn_deg: n("turn_deg"),
      purity: n("purity"),
      distance_km: n("distance_km"),
      phone: setting.phone === "silent" ? "silent" : "call",
    });
    return true;
  });

  if (preview || !onSending) return scene;

  const p = (key: string) => t(`experiments.teleportation.play.${key}`);
  const send = (more: number) => setClock({ sent: Math.min(MOST_ATOMS, sent + more), phase: 0 });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            onRunningChange={setRunning}
            started={sent > 0 || phase > 0}
            disabled={done}
          />
          <Button variant="secondary" size="sm" disabled={done} aria-label={p("one")} onClick={() => send(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" disabled={done} aria-label={p("hundred")} onClick={() => send(100)}>
            +{formatNumber(100, 0, locale)}
          </Button>
          <RestartButton
            labels={{ restart: p("again") }}
            onClick={() => {
              setClock(START);
              setSeed((s) => s + 1);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("phone")}
            labelPlacement="above"
            size="sm"
            value={sending.phone}
            onChange={(phone: Sending["phone"]) => change({ ...sending, phone })}
            options={[
              { value: "call", label: p("with_call") },
              { value: "silent", label: p("without_call") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ResultsView tally={counted} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.teleportation.results.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TeleportationControls sending={sending} onSending={change} shown={shown} counted={counted} sent={sent} />
        </div>
      </div>
    </WidgetCard>
  );
}
