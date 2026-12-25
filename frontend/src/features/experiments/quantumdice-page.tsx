import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuantumdiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quantumdice";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { QuantumdiceComputed, QuantumdiceModel, QuantumdiceTrick } from "./quantumdice-sections";
import { BetsView, PairsView, SceneView } from "./quantumdice-views";
import {
  figures,
  LEARNING,
  mirror,
  MIRROR_BITS,
  MOST_BITS,
  SEED_BITS,
  TEST_BITS,
  TEST_LEVEL,
  THROUGH,
  watch,
  type QuantumdiceFigures,
  type Setup,
  type Source,
} from "./simulate/quantumdice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Bits a second, on the page and in the preview; the preview's first bit and its last. */
const RATE = 2.5;
const PREVIEW = { from: 10, to: 60 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const isSource = (value: unknown): value is Source => value === "computer" || value === "photon" || value === "pi";

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, asked: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "source">) => settingNumber(asked, key, current[key]);
  return {
    source: isSource(asked.source) ? asked.source : current.source,
    seed_bits: n("seed_bits"),
    seed: n("seed"),
    photon_seed: n("photon_seed"),
    bits: n("bits"),
    through: n("through"),
  };
}

/**
 * The dice nobody can know (`experiments.quantumdice`): a machine strikes out one seed after another and foretells a
 * computer's bits, but wins only half its bets on a photon's; and an uneven mirror made even by von Neumann's pairs. All
 * of it from the browser port (`simulate/quantumdice.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function QuantumdicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.quantumdice as QuantumdiceRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup: Setup | null = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="quantumdice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quantumdice.at.sources")}</p>
          <p>{t("experiments.quantumdice.at.machine")}</p>
          <p>{t("experiments.quantumdice.at.stand_in")}</p>
        </>
      }
      whatHappens={<QuantumdiceModel />}
      computed={<QuantumdiceComputed />}
      sweetSpot={<QuantumdiceTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BetsCard setup={setup} onSetup={setSetup} />
          <MirrorCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What the reader is told: how many seeds still fit, and how the machine's bets go. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: QuantumdiceFigures,
  bits: number,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.quantumdice.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  if (bits === 0) return s("start", { seeds: n(2 ** setup.seed_bits) });
  const seeds =
    shown.only !== null
      ? s("one", { n: n(bits), seed: n(shown.only) })
      : shown.left === 0
        ? s("none", { n: n(bits) })
        : s("many", { n: n(bits), left: n(shown.left) });
  if (shown.counted === 0) return seeds;
  return `${seeds} ${s("won", { from: n(LEARNING + 1), won: n(shown.won), counted: n(shown.counted) })}`;
}

/** Whose bits fall, and for the photon another draw. */
function Sources({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quantumdice.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("source")}
        labelPlacement="above"
        size="sm"
        value={setup.source}
        onChange={(source: Source) => onChange({ ...setup, source })}
        options={(["computer", "photon", "pi"] as const).map((value) => ({ value, label: p(`sources.${value}`) }))}
      />
      {setup.source === "photon" && (
        <IconAction
          icon={Shuffle}
          label={p("other_photons")}
          variant="secondary"
          onClick={() => onChange({ ...setup, photon_seed: (setup.photon_seed + 1) >>> 0 })}
        />
      )}
    </div>
  );
}

/** The sliders: the secret seed, its length and the bits so far. */
function BetsControls({
  setup,
  bits,
  onChange,
  onBits,
}: {
  setup: Setup;
  bits: number;
  onChange: (next: Setup) => void;
  onBits: (bits: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quantumdice.play.${key}`);
  const most = 2 ** setup.seed_bits;
  return (
    <>
      {setup.source === "computer" && (
        <SliderField
          label={p("seed")}
          unit=""
          value={setup.seed}
          min={1}
          max={most}
          step={1}
          digits={0}
          hint={p("seed_hint")}
          onChange={(v) => onChange({ ...setup, seed: Math.round(clamp(v, [1, most])) })}
        />
      )}
      <SliderField
        label={p("seed_bits")}
        unit="bit"
        value={setup.seed_bits}
        min={SEED_BITS[0]}
        max={SEED_BITS[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("seed_bits_hint")}
        onChange={(v) => {
          const seed_bits = Math.round(clamp(v, SEED_BITS));
          onChange({ ...setup, seed_bits, seed: Math.min(setup.seed, 2 ** seed_bits) });
        }}
      />
      <SliderField
        label={p("bits")}
        unit=""
        value={bits}
        min={0}
        max={MOST_BITS}
        step={1}
        digits={0}
        marks={[LEARNING + 1, TEST_BITS]}
        onChange={(v) => onBits(Math.round(clamp(v, [0, MOST_BITS])))}
      />
    </>
  );
}

/** The figures: the seeds and the bets first, then what NIST's tests say of the row. */
function BetsTiles({ shown, bits }: { shown: QuantumdiceFigures; bits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string, o?: Record<string, string>) => t(`experiments.quantumdice.figures.${key}`, o);
  const verdict = (p: number | null) =>
    p === null
      ? f("too_short", { n: formatNumber(TEST_BITS, 0, locale) })
      : f(p < TEST_LEVEL ? "failed" : "passed", { level: formatNumber(TEST_LEVEL, 2, locale) });
  return (
    <Figures
      tiles={[
        {
          key: "won",
          label: f("won"),
          value: shown.counted ? (100 * shown.won) / shown.counted : null,
          digits: 1,
          unit: "%",
          note: shown.counted ? undefined : f("from", { n: formatNumber(LEARNING + 1, 0, locale) }),
        },
        { key: "usual", label: f("usual"), value: shown.usual_bits, digits: 1 },
        { key: "ones", label: f("ones"), value: bits ? (100 * shown.ones) / bits : null, digits: 1, unit: "%" },
        {
          key: "frequency",
          label: f("frequency"),
          value: shown.frequency_p,
          digits: 3,
          note: verdict(shown.frequency_p),
        },
        { key: "runs", label: f("runs"), value: shown.runs_p, digits: 3, note: verdict(shown.runs_p) },
      ]}
    />
  );
}

/** The bits falling, the machine's bets on them, and the figures. */
function BetsCard({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState<number>(setup.bits);
  const bits = Math.floor(clock);
  const turns = useMemo(() => watch(setup), [setup]);
  const shown = useMemo(() => figures({ ...setup, bits }, turns), [setup, bits, turns]);

  useFrameLoop(running, (dt) => {
    const next = Math.min(MOST_BITS, clock + dt * RATE);
    setClock(next);
    if (next >= MOST_BITS) setRunning(false);
  });

  /** Another source or another seed: the search begins anew. */
  const change = (next: Setup) => {
    setClock(0);
    onSetup(next);
  };
  const hold = (at: number) => {
    setRunning(false);
    setClock(at);
  };

  // A check case's "Set it up": its source, its seeds, its mirror and its bits.
  useCheckSetting("quantumdice", (asked) => {
    const next = setupFrom(setup, asked);
    onSetup(next);
    hold(next.bits);
    return true;
  });

  const p = (key: string) => t(`experiments.quantumdice.play.${key}`);
  const done = bits >= MOST_BITS;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={bits > 0} disabled={done} />
          <Button variant="secondary" size="sm" disabled={done} aria-label={p("one")} onClick={() => hold(bits + 1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <RestartButton onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <Sources setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <SceneView
              source={setup.source}
              seedBits={setup.seed_bits}
              turns={turns}
              bits={bits}
              left={shown.left}
              only={shown.only}
              flight={clock - bits}
            />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.quantumdice.scene.caption_${setup.source}`)}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <BetsView turns={turns} bits={bits} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.quantumdice.bets.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BetsControls setup={setup} bits={bits} onChange={change} onBits={hold} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, shown, bits, locale)}
          </p>
          <BetsTiles shown={shown} bits={bits} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The uneven mirror and von Neumann's pairs. */
function MirrorCard({ setup, onSetup }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const b = (key: string, o?: Record<string, string>) => t(`experiments.quantumdice.bent.${key}`, o);
  const shown = useMemo(() => mirror(setup), [setup]);
  const level = formatNumber(TEST_LEVEL, 2, locale);
  const verdict = (p: number) => b(p < TEST_LEVEL ? "failed" : "passed", { level });
  return (
    <WidgetCard title={b("title")} hint={b("hint", { n: formatNumber(MIRROR_BITS, 0, locale) })}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            <PairsView raw={shown.raw} />
            <figcaption className="text-center text-caption text-muted">{b("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={b("through")}
            unit="%"
            value={100 * setup.through}
            min={100 * THROUGH[0]}
            max={100 * THROUGH[1]}
            step={1}
            digits={0}
            marks={[50]}
            onChange={(v) => onSetup({ ...setup, through: clamp(v / 100, THROUGH) })}
          />
          <Figures
            tiles={[
              {
                key: "raw",
                label: b("raw"),
                value: (100 * shown.raw_ones) / MIRROR_BITS,
                digits: 1,
                unit: "%",
                note: verdict(shown.raw_p),
              },
              {
                key: "clean",
                label: b("clean"),
                value: shown.kept ? (100 * shown.kept_ones) / shown.kept : null,
                digits: 1,
                unit: "%",
                note: verdict(shown.kept_p),
              },
              { key: "kept", label: b("kept"), value: shown.kept, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The machine finding the computer's seed, from bit 10 on, again and again, for the overview. */
export function QuantumdicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quantumdice as QuantumdiceRequest | undefined;
  return start ? <QuantumdicePreviewPlay setup={start} paused={paused} /> : <PreviewPending />;
}

function QuantumdicePreviewPlay({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const turns = useMemo(() => watch(setup), [setup]);
  const bits = Math.floor(clock);
  useFrameLoop(running, (dt) => {
    const next = clock + dt * RATE;
    setClock(next >= PREVIEW.to ? PREVIEW.from : next);
  });
  const shown = figures({ ...setup, bits }, turns);
  return (
    <SceneView
      source={setup.source}
      seedBits={setup.seed_bits}
      turns={turns}
      bits={bits}
      left={shown.left}
      only={shown.only}
      flight={clock - bits}
    />
  );
}
