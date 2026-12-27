import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VulcaniseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vulcanise";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHAINS,
  DRAWN,
  figures,
  LEAST_MASS,
  MOST_ATOMS,
  MOST_BRIDGES,
  MOST_MASS,
  type Rubber,
  type RubberFigures,
} from "./simulate/vulcanise";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VulcaniseComputed, VulcaniseModel, VulcaniseTrick } from "./vulcanise-sections";
import { RubberView, ShareChart } from "./vulcanise-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.vulcanise",
  widest: {
    "bars.each": { bridges: "0.00" },
    "play.status.loose": { share: "00" },
    "play.status.holds": { share: "000", times: "00.00" },
  },
};

/** The most bridges a chain the picture holds, how long they take to come one by one, and how long the preview then
 *  shows them all, s. */
const FULL = DRAWN / CHAINS;
const JOIN_S = 12;
const HOLD_S = 3;
/** The slider's left end above naught; the page's soft rubber (Wikipedia's common number of bridges, 4·10¹⁹ a cubic
 *  centimetre), and Wood's most bridged one. */
const LEAST = 0.1;
const SOFT = 14;
const DENSE = 168;
/** Below this limit of stretch the status calls the rubber short. */
const SHORT = 3;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Sulphur makes the tyre (`experiments.vulcanise`): forty long chains get bridges one by one, until they hang together
 * in one piece and that piece carries, from the browser port (`simulate/vulcanise.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VulcanisePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vulcanise as VulcaniseRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="vulcanise"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vulcanise.at.chains")}</p>
          <p>{t("experiments.vulcanise.at.play")}</p>
        </>
      }
      whatHappens={start ? <VulcaniseModel rubber={start} /> : null}
      computed={<VulcaniseComputed />}
      sweetSpot={start ? <VulcaniseTrick rubber={start} /> : null}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VulcanisePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The net complete, then raw rubber and bridge by bridge again, over and over, for the overview. */
export function VulcanisePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  const start = defaults.data?.vulcanise as VulcaniseRequest | undefined;
  if (!start) return <PreviewPending />;
  const into = (clock % (HOLD_S + JOIN_S)) - HOLD_S;
  const now = { ...start, bridges: into < 0 ? FULL : (FULL * into) / JOIN_S };
  return <RubberView rubber={now} shown={figures(now)} />;
}

/** What the reader is told: whether it still flows, and if not, how it carries the kilogram. */
function statusOf(p: Say, rubber: Rubber, shown: RubberFigures, locale: string): string {
  if (rubber.bridges === 0) return p("status.raw");
  const b = rubber.bridges;
  const bridges = formatNumber(b, b < 1 ? 2 : b < 100 ? 1 : 0, locale);
  if (shown.share < 0.005 || shown.stretch === null || shown.limit === null) return p("status.pieces", { bridges });
  const share = formatNumber(100 * shown.share, 0, locale);
  const limit = formatNumber(shown.limit, 1, locale);
  if (shown.stretch === shown.limit) return p("status.loose", { bridges, share });
  if (shown.limit < SHORT) return p("status.short", { bridges, limit });
  return p("status.holds", { bridges, share, times: formatNumber(shown.stretch, 2, locale), limit });
}

/** The bridges, the chains' mass and the sulphur atoms in a bridge. */
function RubberSliders({ rubber, onRubber }: { rubber: Rubber; onRubber: (next: Rubber) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vulcanise.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bridges")}
        unit=""
        value={rubber.bridges}
        min={LEAST}
        max={MOST_BRIDGES}
        step={0.1}
        digits={2}
        log
        zeroStop
        marks={[0.5, SOFT]}
        hint={p("bridges_hint")}
        onChange={(v) => onRubber({ ...rubber, bridges: clamp(v, 0, MOST_BRIDGES) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg/mol"
        value={rubber.mass_kg_mol}
        min={LEAST_MASS}
        max={MOST_MASS}
        step={1}
        digits={0}
        marks={[193]}
        hint={p("mass_hint")}
        onChange={(v) => onRubber({ ...rubber, mass_kg_mol: clamp(v, LEAST_MASS, MOST_MASS) })}
      />
      <SliderField
        label={p("atoms")}
        unit=""
        value={rubber.atoms}
        min={1}
        max={MOST_ATOMS}
        step={1}
        digits={0}
        hint={p("atoms_hint")}
        onChange={(v) => onRubber({ ...rubber, atoms: clamp(Math.round(v), 1, MOST_ATOMS) })}
      />
    </>
  );
}

function RubberTiles({ shown }: { shown: RubberFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vulcanise.play.${key}`);
  const none = (value: number | null) => (value === null ? p("none") : undefined);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "loops", label: p("loops_tile"), value: shown.loops, digits: 2 },
        { key: "stiffness", label: p("stiffness_tile"), value: shown.stiffness_pa / 1e6, digits: 3, unit: "MPa" },
        { key: "limit", label: p("limit_tile"), value: shown.limit, digits: 1, unit: "×", note: none(shown.limit) },
        { key: "units", label: p("units_tile"), value: shown.units, digits: 0, note: none(shown.units) },
        { key: "sulphur", label: p("sulphur_tile"), value: shown.sulphur_g, digits: 1, unit: "g/kg" },
      ]}
    />
  );
}

function VulcanisePlay({ start }: { start: Rubber }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [rubber, setRubber] = useState(start);
  const [running, setRunning] = useState(false);
  const joining = running && rubber.bridges < FULL;
  const shown = figures(rubber);

  useFrameLoop(joining, (dt) =>
    setRubber((r) => ({ ...r, bridges: Math.min(FULL, r.bridges + (FULL * dt) / JOIN_S) })),
  );

  /** Another rubber: the bridges stop coming by themselves. */
  const change = (next: Rubber) => {
    setRunning(false);
    setRubber(next);
  };
  /** Bridge by bridge from where it stands; from raw rubber where the picture is full already. */
  const run = (on: boolean) => {
    if (on && rubber.bridges >= FULL) setRubber({ ...rubber, bridges: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its whole rubber.
  useCheckSetting("vulcanise", (setting) => {
    const n = (key: keyof Rubber) => settingNumber(setting, key, rubber[key]);
    change({ bridges: n("bridges"), mass_kg_mol: n("mass_kg_mol"), atoms: n("atoms") });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.vulcanise.play.${key}`, o);
  const presets = [
    ["raw", 0],
    ["soft", SOFT],
    ["dense", DENSE],
  ] as const;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton running={joining} onRunningChange={run} started={rubber.bridges > 0 && rubber.bridges < FULL} />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {presets.map(([key, bridges]) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...rubber, bridges })}>
                {p(key)}
              </Button>
            ))}
          </div>
          <StatusLine room={ROOM} className="min-h-16 text-sm font-medium text-primary">
            {statusOf(p, rubber, shown, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RubberView rubber={rubber} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShareChart rubber={rubber} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vulcanise.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RubberSliders rubber={rubber} onRubber={change} />
          <RubberTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
