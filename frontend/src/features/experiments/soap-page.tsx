import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoapRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soap";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, limitMmol, type Bath, type SoapFigures } from "./simulate/soap";
import { SoapComputed, SoapModel, SoapTrick } from "./soap-sections";
import { SceneView, SplitView } from "./soap-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.soap.play.status",
  widest: {
    forming: { share: "0.0" },
    balls: { inside: "000.0" },
  },
};

/** The sliders' ends: the tail, carbons; the soap, mmol/L. */
const TAIL = { lowest: 10, highest: 14 } as const;
const MOST = 110;
/** The soap runs in so fast, mmol/L a second; the preview stops short of the end and begins again. */
const POUR = 8;
const PREVIEW_MOST = 72;
/** Balls are there, for the words, from this share of the soap in them on; and most of it is, from that one. */
const BEGUN = 0.01;
const MOSTLY = 0.5;
/** So near the limit is at the limit. */
const NEAR = [0.97, 1.08] as const;
/** The tail the grease was measured with. */
const MEASURED_TAIL = 12;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(v * 10) / 10;

/**
 * How soap carries grease into water (`experiments.soap`): soap run into a piece
 * of water forty nanometres wide; up to a limit every molecule swims alone, and
 * from there on nearly all go into balls, their tails inside, and grease with
 * them. From the browser port (`simulate/soap.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SoapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.soap as SoapRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="soap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soap.at.water")}</p>
          <p>{t("experiments.soap.at.soap")}</p>
          <p>{t("experiments.soap.at.window")}</p>
        </>
      }
      whatHappens={<SoapModel />}
      computed={<SoapComputed />}
      sweetSpot={<SoapTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoapPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Soap running into water until a handful of balls swim in it, again and again, for the overview. */
export function SoapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soap as SoapRequest | undefined;
  return start ? <SoapPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: water alone, all single, at the limit, balls forming, or nearly all in balls. */
function statusOf(s: (key: string, o?: Record<string, string>) => string, bath: Bath, f: SoapFigures, locale: string) {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const words = {
    total: n(bath.total_mmol),
    limit: n(f.limit_mmol),
    singles: n(f.singles_mmol),
    inside: n(f.in_balls_mmol),
    share: n(100 * f.share, f.share < 0.1 ? 1 : 0),
  };
  if (bath.total_mmol === 0) return s("water", words);
  const near = bath.total_mmol / f.limit_mmol;
  if (near >= NEAR[0] && near <= NEAR[1]) return s("limit", words);
  if (f.share < BEGUN) return s("below", words);
  const said = s(f.share < MOSTLY ? "forming" : "balls", words);
  // Balls the words speak of and the picture, by its rounding, does not show yet.
  return f.seen_balls < 0.5 ? `${said} ${s("unseen")}` : said;
}

/** The soap and its tail, what is seen and the figures, beside the views. */
function SoapControls({ bath, onBath, shown }: { bath: Bath; onBath: (next: Bath) => void; shown: SoapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.soap.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("total")}
        unit="mmol/L"
        value={bath.total_mmol}
        min={0}
        max={MOST}
        step={0.1}
        digits={1}
        marks={[tenth(shown.limit_mmol)]}
        hint={p("total_hint")}
        onChange={(v) => onBath({ ...bath, total_mmol: clamp(v, 0, MOST) })}
      />
      <SliderField
        label={p("tail")}
        unit=""
        value={bath.tail}
        min={TAIL.lowest}
        max={TAIL.highest}
        step={1}
        digits={0}
        marks={[MEASURED_TAIL]}
        hint={p("tail_hint")}
        onChange={(v) => onBath({ ...bath, tail: Math.round(clamp(v, TAIL.lowest, TAIL.highest)) })}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), bath, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "singles", label: p("singles_tile"), value: shown.singles_mmol, digits: 1, unit: "mmol/L" },
          { key: "inside", label: p("inside_tile"), value: shown.in_balls_mmol, digits: 1, unit: "mmol/L" },
          { key: "limit", label: p("limit_tile"), value: shown.limit_mmol, digits: 1, unit: "mmol/L" },
          { key: "ball", label: p("ball_tile"), value: shown.ball, digits: 0 },
          { key: "soap", label: p("soap_tile"), value: shown.soap_g_l, digits: 1, unit: "g/L" },
          {
            key: "grease",
            label: p("grease_tile"),
            value: shown.grease_g_l,
            digits: 2,
            unit: "g/L",
            note: p(bath.tail === MEASURED_TAIL ? "grease_note" : "grease_note_other"),
          },
        ]}
      />
    </>
  );
}

function SoapPlay({ start, preview = false, paused = false }: { start: Bath } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [bath, setBath] = useState<Bath>(start);
  const shown = figures(bath);

  useFrameLoop(running, (dt) => {
    const next = bath.total_mmol + POUR * dt;
    if (preview) {
      setBath({ ...bath, total_mmol: next > PREVIEW_MOST ? 0 : next });
      return;
    }
    setBath({ ...bath, total_mmol: Math.min(next, MOST) });
    if (next >= MOST) setRunning(false);
  });

  /** A bath set by hand: no more soap runs in. */
  const set = (next: Bath) => {
    setRunning(false);
    setBath(next);
  };

  // A check case's "Set it up": its soap, that much of it.
  useCheckSetting("soap", (setting) => {
    if (preview) return false;
    set({
      tail: Math.round(settingNumber(setting, "tail", bath.tail)),
      total_mmol: settingNumber(setting, "total_mmol", bath.total_mmol),
    });
    return true;
  });

  const scene = <SceneView bath={bath} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.soap.play.${key}`);
  const empty = () => setBath({ ...bath, total_mmol: 0 });
  /** With all the soap in, from clear water again. */
  const run = (on: boolean) => {
    if (on && bath.total_mmol >= MOST) empty();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={bath.total_mmol > 0} />
          <RestartButton onClick={empty} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => set({ ...bath, total_mmol: tenth(limitMmol(bath.tail)) })}>
            {p("to_limit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SplitView bath={bath} shown={shown} most={MOST} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.soap.split.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SoapControls bath={bath} onBath={set} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
