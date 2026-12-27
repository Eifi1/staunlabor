import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FingerprintRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fingerprint";
import { ExhibitFrame } from "./exhibit-frame";
import { FingerprintComputed, FingerprintModel, FingerprintTrick } from "./fingerprint-sections";
import { ErrorsChart, FingerView } from "./fingerprint-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  attempt,
  errors,
  MOST_SEED,
  NEEDED,
  ownersFinger,
  READ,
  scores,
  TRIES,
  type Setup,
} from "./simulate/fingerprint";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Who = "owner" | "stranger";

/** How many tries of each sort stand there at first, how many a step of the run adds, and how long a step lasts, s. */
const FIRST = 10;
const RUN = { tries: 5, step_s: 0.5 } as const;
/** How long the preview shows a finger, s, and how many tries it goes through. */
const PREVIEW = { finger_s: 2.5, tries: 12 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The finger made of points (`experiments.fingerprint`): a drawn finger on a sensor, its lines' ends and forks compared with the
 * stored ones, and how many must agree, from the browser port (`simulate/fingerprint.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. No finger of the reader's is read or stored.
 */
export function FingerprintPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fingerprint as FingerprintRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fingerprint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fingerprint.at.lines")}</p>
          <p>{t("experiments.fingerprint.at.sensor")}</p>
          <p>{t("experiments.fingerprint.at.drawn")}</p>
        </>
      }
      whatHappens={<FingerprintModel />}
      computed={<FingerprintComputed />}
      sweetSpot={<FingerprintTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FingerprintPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The owner's finger and a stranger's in turn, for the overview. */
export function FingerprintPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fingerprint as FingerprintRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (PREVIEW.finger_s * PREVIEW.tries)));
  const step = Math.floor(clock / PREVIEW.finger_s);
  return <Fingers setup={start} who={step % 2 === 0 ? "owner" : "stranger"} number={step} />;
}

/** One try, drawn. */
function Fingers({ setup, who, number }: { setup: Setup; who: Who; number: number }) {
  const owner = useMemo(() => ownersFinger(setup), [setup]);
  const tried = useMemo(() => attempt(setup, who === "stranger", number), [setup, who, number]);
  return <FingerView owner={owner} finger={who === "owner" ? owner : tried.finger} tried={tried} />;
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.fingerprint.play.${key}`, o),
    n: (value: number) => formatNumber(value, 0, locale),
  };
}

function FingerprintPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The counting waits, so that the reader can look at the first finger.
  const { running, setRunning } = useRunning({ initially: false });
  const [needed, setNeeded] = useState(start.needed);
  /** What the fingers and tries hang on: the points needed do not change them. */
  const [drawn, setDrawn] = useState<Setup>(start);
  const [who, setWho] = useState<Who>("owner");
  /** How many tries of each sort were made; the last of them is drawn. */
  const [tries, setTries] = useState(FIRST);
  const waited = useRef(0);

  const owner = scores(drawn, false, tries);
  const strangers = scores(drawn, true, tries);
  const mistakes = errors(needed, owner, strangers);
  const agree = (who === "owner" ? owner : strangers)[tries - 1];
  const done = tries >= TRIES;

  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < RUN.step_s) return;
    waited.current = 0;
    const next = Math.min(TRIES, tries + RUN.tries);
    setTries(next);
    if (next >= TRIES) setRunning(false);
  });

  /** Other fingers, or the same read otherwise: the counting begins again. */
  const draw = (change: Partial<Setup>) => {
    setRunning(false);
    setDrawn((was) => ({ ...was, ...change }));
    setTries(FIRST);
  };

  /** Counts on, from the beginning again once all are made; at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setTries(TRIES);
      return;
    }
    if (on && done) setTries(FIRST);
    waited.current = 0;
    setRunning(on);
  };

  // A check case's "Set it up": its fingers and its try, at rest.
  useCheckSetting("fingerprint", (setting) => {
    setNeeded(settingNumber(setting, "needed", needed));
    draw({ read: settingNumber(setting, "read", drawn.read), seed: settingNumber(setting, "seed", drawn.seed) });
    setTries(settingNumber(setting, "tries", tries));
    setWho(setting.who === "stranger" ? "stranger" : "owner");
    return true;
  });

  const outcome = agree >= needed ? "open" : "shut";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={tries > FIRST && !done} onRunningChange={run} />
          <RestartButton onClick={() => setTries(FIRST)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => draw({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <Fingers setup={drawn} who={who} number={tries - 1} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fingerprint.finger.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <ErrorsChart needed={needed} owner={owner} strangers={strangers} mistakes={mistakes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fingerprint.errors.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={p("who")}
            labelPlacement="above"
            size="sm"
            value={who}
            onChange={(v: Who) => setWho(v)}
            options={[
              { value: "owner", label: p("owner") },
              { value: "stranger", label: p("stranger") },
            ]}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {`${p("status.count", { agree: n(agree), needed: n(needed) })} ${p(`status.${who}_${outcome}`)}`}
          </p>
          <SliderField
            label={p("needed")}
            unit=""
            value={needed}
            min={NEEDED[0]}
            max={NEEDED[1]}
            step={1}
            digits={0}
            hint={p("needed_hint")}
            onChange={(v) => setNeeded(clamp(Math.round(v), NEEDED))}
          />
          <SliderField
            label={p("read")}
            unit="%"
            value={Math.round(drawn.read * 100)}
            min={READ[0] * 100}
            max={READ[1] * 100}
            step={5}
            digits={0}
            hint={p("read_hint")}
            onChange={(v) => draw({ read: clamp(Math.round(v) / 100, READ) })}
          />
          {/* The run stops once the reader is in its field, or its next step would undo what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("tries")}
              unit=""
              value={tries}
              min={1}
              max={TRIES}
              step={1}
              digits={0}
              hint={p("tries_hint")}
              onChange={(v) => {
                setRunning(false);
                setTries(clamp(Math.round(v), [1, TRIES]));
              }}
            />
          </div>
          <Figures
            tiles={[
              { key: "agree", label: p("agree_tile"), value: agree, digits: 0, unit: "" },
              { key: "needed", label: p("needed_tile"), value: needed, digits: 0, unit: "" },
              { key: "strangers", label: p("strangers_tile"), value: mistakes[0], digits: 0, unit: "" },
              { key: "owner", label: p("owner_tile"), value: mistakes[1], digits: 0, unit: "" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
