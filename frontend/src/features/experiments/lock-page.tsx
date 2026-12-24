import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lock";
import { ExhibitFrame } from "./exhibit-frame";
import { LockComputed, LockModel, LockTrick } from "./lock-sections";
import { SceneView, type Motion } from "./lock-views";
import { startsRunning, useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  drawn,
  figures,
  LEAST_DEPTHS,
  LEAST_PINS,
  LEAST_STEP,
  MOST_DEPTHS,
  MOST_PINS,
  type Lock,
  type LockFigures,
} from "./simulate/lock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a key takes to go in and the cylinder to turn, in seconds; how far it turns, and how
 *  far it gives when a pin blocks it (drawn only: in the model a blocked cylinder stands still). */
const PUSH_S = 1;
const TURN_S = 0.6;
const TURN_DEG = 90;
const GIVE_DEG = 4;
/** The preview's loop: the wrong key goes in and is tried, then the right one. */
const PREVIEW = { half: 3.2, loop: 7.4, tried: 1.5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: readonly number[], b: readonly number[]) => a.every((v, i) => v === b[i]);

/** The key at rest in the lock, turned or not. */
const still = (turned: boolean): Motion => ({ into: 1, turn: turned ? TURN_DEG : 0 });
/** A key `t` seconds after it was set to the keyway. */
const pushing = (t: number): Motion => ({ into: clamp(t / PUSH_S, 0, 1), turn: 0 });
/** A hand at the key for `t` seconds: the cylinder turns, or gives a little and springs back. */
function turning(t: number, opens: boolean): Motion {
  const share = clamp(t / TURN_S, 0, 1);
  return { into: 1, turn: opens ? TURN_DEG * share : GIVE_DEG * Math.sin(Math.PI * share) };
}

/** The preview at `clock` seconds: which key is in, and how far. */
function previewAt(lock: Lock, clock: number): { lock: Lock; motion: Motion } {
  const now = clock % PREVIEW.loop;
  const right = now >= PREVIEW.half;
  const t = right ? now - PREVIEW.half : now;
  const motion = t < PREVIEW.tried ? pushing(t) : turning(t - PREVIEW.tried, right);
  return { lock: right ? { ...lock, key: lock.code } : lock, motion };
}

/** A row of cuts as a check case writes it, "2-5-3-6-4". */
function rowOf(setting: CheckSetting, name: string, fallback: readonly number[]): readonly number[] {
  const text = setting[name];
  return typeof text === "string" ? text.split("-").map(Number) : fallback;
}

function lockFrom(current: Lock, setting: CheckSetting): Lock {
  return {
    depths: settingNumber(setting, "depths", current.depths),
    step: settingNumber(setting, "step", current.step),
    code: rowOf(setting, "code", current.code),
    master: rowOf(setting, "master", current.master),
    mastered: setting.mastered === undefined ? current.mastered : setting.mastered === "yes",
    key: rowOf(setting, "key", current.key),
  };
}

/**
 * Five pins and one key (`experiments.lock`): the pin tumbler lock, from the browser port
 * (`simulate/lock.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function LockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lock as LockRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lock.at.pins")}</p>
          <p>{t("experiments.lock.at.key")}</p>
          <p>{t("experiments.lock.at.history")}</p>
        </>
      }
      whatHappens={<LockModel />}
      computed={<LockComputed />}
      sweetSpot={<LockTrick start={start} />}
    >
      {start ? <LockPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** A wrong key tried, then the right one, for the overview. */
export function LockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lock as LockRequest | undefined;
  return start ? <LockPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the key in the lock does, and why. */
function useStatus(lock: Lock, shown: LockFigures): string {
  const { t } = useTranslation();
  const s = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.lock.play.status.${key}`, { pins: String(lock.key.length), ...values });
  if (shown.steep !== null) {
    const [first, second] = [shown.steep, shown.steep + 1];
    return s("steep", {
      first: String(first + 1),
      second: String(second + 1),
      apart: String(Math.abs(lock.key[first] - lock.key[second])),
      step: String(lock.step),
    });
  }
  if (!shown.opens) {
    return s("blocked", {
      at: String(shown.at_line),
      high: String(shown.off.filter((o) => o > 0).length),
      low: String(shown.off.filter((o) => o < 0).length),
    });
  }
  if (!lock.mastered || same(lock.key, lock.code)) return s("fits");
  return s(same(lock.key, lock.master) ? "master" : "mixed");
}

/** Whether the lock has a master key too, and the keys that are cut for it, one press each. */
function LockChoices({
  lock,
  onLock,
  onKey,
}: {
  lock: Lock;
  onLock: (next: Lock) => void;
  onKey: (key: readonly number[]) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lock.play.${key}`);
  const mixed = lock.code.map((c, i) => (i % 2 ? lock.master[i] : c));
  const button = (name: string, key: readonly number[]) => (
    <Button variant="secondary" size="sm" disabled={same(lock.key, key)} onClick={() => onKey(key)}>
      {p(name)}
    </Button>
  );
  return (
    <>
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={lock.mastered ? "master" : "single"}
        onChange={(kind: "single" | "master") => onLock({ ...lock, mastered: kind === "master" })}
        options={(["single", "master"] as const).map((value) => ({ value, label: p(`kinds.${value}`) }))}
      />
      <div role="group" aria-label={p("cut")} className="flex flex-wrap gap-2">
        {button("own", lock.code)}
        {lock.mastered && button("master_key", lock.master)}
        {lock.mastered && button("mixed_key", mixed)}
      </div>
    </>
  );
}

/** The key's cuts, one slider a pin. */
function KeySliders({ lock, onKey }: { lock: Lock; onKey: (key: readonly number[]) => void }) {
  const { t } = useTranslation();
  return lock.key.map((cut, i) => (
    <SliderField
      key={i}
      label={t("experiments.lock.play.cut_at", { pin: String(i + 1) })}
      unit=""
      value={cut}
      min={1}
      max={lock.depths}
      step={1}
      digits={0}
      hint={i === 0 ? t("experiments.lock.play.cut_hint") : undefined}
      onChange={(v) => onKey(lock.key.map((a, j) => (j === i ? Math.round(clamp(v, 1, lock.depths)) : a)))}
    />
  ));
}

/** The maker's choices: pins, depths and the rule for neighbours. Each makes another lock. */
function MakerSliders({ lock, onSize }: { lock: Lock; onSize: (pins: number, depths: number, step: number) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lock.play.${key}`);
  const pins = lock.code.length;
  const slider = (name: string, value: number, min: number, max: number, onChange: (v: number) => void) => (
    <SliderField
      label={p(name)}
      unit=""
      value={value}
      min={min}
      max={max}
      step={1}
      digits={0}
      hint={p(`${name}_hint`)}
      onChange={(v) => onChange(Math.round(clamp(v, min, max)))}
    />
  );
  return (
    <>
      {slider("pins", pins, LEAST_PINS, MOST_PINS, (v) => onSize(v, lock.depths, lock.step))}
      {slider("depths", lock.depths, LEAST_DEPTHS, MOST_DEPTHS, (v) => onSize(pins, v, Math.min(lock.step, v - 1)))}
      {slider("step", lock.step, LEAST_STEP, lock.depths - 1, (v) => onSize(pins, lock.depths, v))}
    </>
  );
}

function LockTiles({ shown }: { shown: LockFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.lock.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "keys",
          label: p("keys"),
          value: shown.keys,
          digits: 0,
          note: p("of_all", { all: formatNumber(shown.all_keys, 0, locale) }),
        },
        { key: "opening", label: p("opening"), value: shown.opening, digits: 0 },
        { key: "one_in", label: p("one_in"), value: 1 / shown.chance, digits: 0 },
        { key: "bits", label: p("bits"), value: shown.bits, digits: 1, unit: p("bit") },
      ]}
    />
  );
}

function LockPlay({ start, preview = false, paused = false }: { start: LockRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [lock, setLock] = useState<Lock>(start);
  const [clock, setClock] = useState(0);
  const [moving, setMoving] = useState<{ kind: "push" | "turn"; t: number } | null>(null);
  const [turned, setTurned] = useState(false);
  const [draws, setDraws] = useState(0);
  const shown = useMemo(() => figures(lock), [lock]);
  const status = useStatus(lock, shown);

  useFrameLoop(preview ? running : moving !== null, (dt) => {
    if (preview) return setClock((c) => c + dt);
    if (!moving) return;
    const next = moving.t + dt;
    if (next < (moving.kind === "push" ? PUSH_S : TURN_S)) return setMoving({ ...moving, t: next });
    setMoving(null);
    setTurned(moving.kind === "turn" && shown.opens);
  });

  /** Another lock or key; with `push`, a whole new key, which goes in from outside. */
  const put = (next: Lock, push: boolean) => {
    setLock(next);
    setTurned(false);
    setMoving(push && startsRunning() ? { kind: "push", t: 0 } : null);
  };
  const turn = () => {
    if (startsRunning()) setMoving({ kind: "turn", t: 0 });
    else setTurned(shown.opens);
  };
  /** The next lock from the generator: its size, with the choice of a master key kept. */
  const make = (pins: number, depths: number, step: number) => {
    setDraws(draws + 1);
    put({ ...drawn(pins, depths, step, draws + 1), mastered: lock.mastered }, true);
  };
  const stranger = () => {
    setDraws(draws + 1);
    put({ ...lock, key: drawn(lock.code.length, lock.depths, lock.step, draws + 1).key }, true);
  };

  // A check case's "Set it up": its lock with its key in it.
  useCheckSetting("lock", (setting) => {
    if (preview) return false;
    put(lockFrom(lock, setting), false);
    return true;
  });

  if (preview) {
    const now = previewAt(start, clock);
    return <SceneView lock={now.lock} shown={figures(now.lock)} motion={now.motion} />;
  }
  const motion = !moving ? still(turned) : moving.kind === "push" ? pushing(moving.t) : turning(moving.t, shown.opens);
  const p = (key: string) => t(`experiments.lock.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moving !== null || turned} onClick={turn}>
            {p("turn")}
          </Button>
          <IconAction icon={Shuffle} variant="secondary" label={p("stranger")} onClick={stranger} />
          <IconAction
            icon={Dices}
            variant="secondary"
            label={p("other_lock")}
            onClick={() => make(lock.code.length, lock.depths, lock.step)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LockChoices lock={lock} onLock={(next) => put(next, false)} onKey={(key) => put({ ...lock, key }, true)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView lock={lock} shown={shown} motion={motion} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <KeySliders lock={lock} onKey={(key) => put({ ...lock, key }, false)} />
          <MakerSliders lock={lock} onSize={make} />
          <LockTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
