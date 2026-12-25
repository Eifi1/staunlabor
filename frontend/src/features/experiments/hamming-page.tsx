import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Input, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HammingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hamming";
import { ExhibitFrame } from "./exhibit-frame";
import { ChanceChart, LineView } from "./hamming-line-views";
import { HammingComputed, HammingModel, HammingTrick } from "./hamming-sections";
import { VennView, WordView } from "./hamming-views";
import { useRunning } from "./play";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  checkLine,
  cleanText,
  dataBits,
  EXTRA,
  figures,
  MACKAY_NOISE,
  MOST_BYTES,
  play,
  POSITIONS,
  send,
  type HammingFigures,
  type Line,
} from "./simulate/hamming";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the line (message, eighth bit, noise, seed), the
 *  positions flipped on the way, and the text sent, null while it is the
 *  language's sample. */
interface Setup {
  line: Line;
  flips: number[];
  text: string | null;
}

/** The noise slider, in per cent: its ends, step and marks (the page's start and MacKay's tenth). */
const NOISE = { most: 20, step: 0.1 } as const;
/** The preview: a second for each position flipped in turn, after a second with none. */
const PREVIEW_BEAT_S = 1;
const SEEDS = 2 ** 32;

function startOf(start: HammingRequest): Setup {
  checkLine(start);
  return { line: { ...start }, flips: [], text: null };
}

/** The setup a check case asks for, over the reader's: the message, the eighth
 *  bit, the flipped positions ("4,5") and the line's noise. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const extra = settingNumber(setting, "extra", current.line.extra ? 1 : 0) === 1;
  const flips = typeof setting.flips === "string" ? setting.flips.split(",").filter(Boolean).map(Number) : [];
  return {
    ...current,
    line: {
      ...current.line,
      message: Math.round(settingNumber(setting, "message", current.line.message)),
      extra,
      noise: settingNumber(setting, "noise", current.line.noise),
    },
    flips,
  };
}

/**
 * An error that gives itself away (`experiments.hamming`): four bits of a
 * message with Hamming's three check bits in three circles, a bit flipped by a
 * tap and found by the circles that turn odd; and a text sent bare and coded
 * over a noisy line, with the chances beside it, from the browser port
 * (`simulate/hamming.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HammingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hamming as HammingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  const received = setup ? play(setup.line, setup.flips).received : [];
  return (
    <ExhibitFrame
      exhibit="hamming"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hamming.at.circles")}</p>
          <p>{t("experiments.hamming.at.flip")}</p>
          <p>{t("experiments.hamming.at.history")}</p>
        </>
      }
      whatHappens={<HammingModel />}
      computed={<HammingComputed />}
      sweetSpot={<HammingTrick received={received} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <HammingPlay setup={setup} onSetup={setSetup} />
          <LineCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The word in its circles, each bit flipped in turn, for the overview. */
export function HammingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hamming as HammingRequest | undefined;
  return start ? <HammingPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: nothing flipped, mended, unseen, mended wrong, or two found. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: HammingFigures) {
  const { played } = shown;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.hamming.play.status.${key}`, values);
  const position = String(played.heard.mend ?? 0);
  const binary = played.heard.syndrome.toString(2).padStart(3, "0");
  const flips = played.flips.join(", ");
  if (played.outcome === "clean") return s("clean");
  if (played.outcome === "mended")
    return s(position === String(EXTRA) ? "mended_extra" : "mended", { position, binary });
  if (played.outcome === "unseen") return s("unseen", { flips });
  if (played.outcome === "refused") return s("refused", { flips, binary });
  return s("wrong", { flips, position, binary, wrong: String(played.wrong_bits) });
}

/** The message's four bits as buttons, the eighth bit, what happened and the figures. */
function WordControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: HammingFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hamming.play.${key}`, o);
  const bits = dataBits(setup.line.message);
  const toggle = (i: number) => onSetup({ ...setup, line: { ...setup.line, message: setup.line.message ^ (8 >> i) } });
  const { played } = shown;
  return (
    <>
      <div>
        <p className="mb-1 text-sm font-medium">{p("message")}</p>
        <div className="flex gap-2" role="group" aria-label={p("message")}>
          {bits.map((bit, i) => (
            <Button
              key={i}
              variant="secondary"
              size="sm"
              aria-label={p("message_bit", { i: String(i + 1), bit: String(bit) })}
              onClick={() => toggle(i)}
            >
              <span className="font-mono text-base font-bold">{bit}</span>
            </Button>
          ))}
        </div>
        <p className="mt-1 text-caption text-muted">{p("message_hint")}</p>
      </div>
      <Switch
        label={p("extra")}
        description={p("extra_hint")}
        checked={setup.line.extra}
        onCheckedChange={(on: boolean) =>
          onSetup({ ...setup, line: { ...setup.line, extra: on }, flips: setup.flips.filter((f) => f <= POSITIONS) })
        }
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown)}
      </p>
      <Figures
        tiles={[
          { key: "flips", label: p("flips_tile"), value: played.flips.length, digits: 0 },
          {
            key: "syndrome",
            label: p("syndrome_tile"),
            value: played.heard.syndrome,
            digits: 0,
            note: p("syndrome_note", { binary: played.heard.syndrome.toString(2).padStart(3, "0") }),
          },
          {
            key: "wrong",
            label: p("wrong_tile"),
            value: played.outcome === "refused" ? null : played.wrong_bits,
            digits: 0,
            tone: played.wrong_bits > 0 ? "warning" : "neutral",
          },
          { key: "rate", label: p("rate_tile"), value: shown.chances.rate * 100, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function HammingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const beat = Math.floor(clock / PREVIEW_BEAT_S) % (POSITIONS + 1);
  const flips = preview ? (beat === 0 ? [] : [beat]) : setup.flips;
  const shown = figures(setup.line, flips);

  // A check case's "Set it up": its message, eighth bit, flips and noise.
  useCheckSetting("hamming", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const flip = (position: number) => {
    const next = setup.flips.includes(position)
      ? setup.flips.filter((f) => f !== position)
      : [...setup.flips, position];
    onSetup?.({ ...setup, flips: next });
  };
  const venn = <VennView played={shown.played} onFlip={preview || !onSetup ? undefined : flip} />;
  if (preview || !onSetup) return venn;

  const p = (key: string) => t(`experiments.hamming.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RestartButton
          labels={{ restart: p("unflip") }}
          disabled={setup.flips.length === 0}
          onClick={() => onSetup({ ...setup, flips: [] })}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {venn}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WordView played={shown.played} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hamming.word.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WordControls setup={setup} shown={shown} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** A text over the noisy line, bare and in Hamming's blocks, and the chances beside it. */
function LineCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const q = (key: string, o?: Record<string, string>) => t(`experiments.hamming.line.${key}`, o);
  const text = setup.text ?? cleanText(q("sample"));
  const sent = send(text, setup.line.noise, setup.line.seed);
  const n = (v: number) => formatNumber(v, 0, locale);
  const said = q(sent.characters.length === 0 ? "status_empty" : "status", {
    n: n(sent.characters.length),
    bare: n(sent.bare_wrong.length),
    coded: n(sent.coded_wrong.length),
    mended: n(sent.mended),
  });
  return (
    <WidgetCard
      title={q("title")}
      hint={q("hint")}
      actions={
        <IconAction
          icon={Shuffle}
          label={q("again")}
          onClick={() => onSetup({ ...setup, line: { ...setup.line, seed: (setup.line.seed + 1) % SEEDS } })}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <LineView sent={sent} />
            <figcaption className="text-center text-caption text-muted">{q("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ChanceChart noise={setup.line.noise} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hamming.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Input
            label={q("text")}
            value={text}
            hint={q("text_hint", { most: String(MOST_BYTES) })}
            onChange={(e) => onSetup({ ...setup, text: cleanText(e.target.value) })}
          />
          <SliderField
            label={q("noise")}
            unit="%"
            value={setup.line.noise * 100}
            min={0}
            max={NOISE.most}
            step={NOISE.step}
            digits={1}
            marks={[2, MACKAY_NOISE * 100]}
            hint={q("noise_hint")}
            onChange={(v) =>
              onSetup({ ...setup, line: { ...setup.line, noise: Math.min(NOISE.most, Math.max(0, v)) / 100 } })
            }
          />
          <p className="text-sm font-medium text-primary" role="status">
            {said}
          </p>
          <LineFigures sent={sent} line={setup.line} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line's figures: bits sent and flipped, characters wrong bare and coded, the chances of a block. */
function LineFigures({ sent, line }: { sent: ReturnType<typeof send>; line: Line }) {
  const { t } = useTranslation();
  const q = (key: string, o?: Record<string, string>) => t(`experiments.hamming.line.${key}`, o);
  const c = figures({ ...line, extra: false }, []).chances;
  return (
    <Figures
      tiles={[
        {
          key: "bare_flips",
          label: q("bare_flips_tile"),
          value: sent.bare_flips,
          digits: 0,
          note: q("of_bits", { bits: String(sent.bare_bits) }),
        },
        {
          key: "coded_flips",
          label: q("coded_flips_tile"),
          value: sent.coded_flips,
          digits: 0,
          note: q("of_bits", { bits: String(sent.coded_bits) }),
        },
        { key: "bare_block", label: q("bare_block_tile"), value: c.bare * 100, digits: 1, unit: "%" },
        { key: "coded_block", label: q("coded_block_tile"), value: c.right * 100, digits: 1, unit: "%" },
      ]}
    />
  );
}
