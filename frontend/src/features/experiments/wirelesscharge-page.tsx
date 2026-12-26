import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { WirelesschargeRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wirelesscharge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { LEAST_SHARE, PHONE_W, figures, type ChargeFigures, type Setup } from "./simulate/wirelesscharge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WirelesschargeComputed, WirelesschargeModel, WirelesschargeTrick } from "./wirelesscharge-sections";
import { ASIDE_MM, ShareChart, TableView } from "./wirelesscharge-views";

/** The sliders' ends: aside and apart, mm, and the coils' quality. */
const OFFSET_MM = [0, ASIDE_MM] as const;
const GAP_MM = [3, 20] as const;
const QUALITY = [10, 300] as const;
/** The button's two centimetres. */
const SHIFTED_MM = 20;
/** The preview: how far the phone goes aside, mm, and how long there and back, s. */
const PREVIEW = { reach_mm: 36, period_s: 6 } as const;

type Capacitor = "with" | "without";

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.wirelesscharge.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Charging without a plug (`experiments.wirelesscharge`): a phone's coil over a charger's, shifted, lifted, with a capacitor and without,
 * from the browser port (`simulate/wirelesscharge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function WirelesschargePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wirelesscharge as WirelesschargeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wirelesscharge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wirelesscharge.at.device")}</p>
          <p>{t("experiments.wirelesscharge.at.you")}</p>
        </>
      }
      whatHappens={<WirelesschargeModel />}
      computed={<WirelesschargeComputed />}
      sweetSpot={<WirelesschargeTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WirelesschargePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The phone going aside and back over the charger, for the overview. */
export function WirelesschargePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wirelesscharge as WirelesschargeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const setup = { ...start, offset_mm: PREVIEW.reach_mm * Math.sin((Math.PI * clock) / PREVIEW.period_s) ** 2 };
  return <TableView setup={setup} shown={figures(setup)} />;
}

/** What arrives here, in one sentence: nothing at the dead spot, little, much in the middle, less aside, something beyond the spot. */
function StatusLine({ setup, shown }: { setup: Setup; shown: ChargeFigures }) {
  const { p, n } = useWords();
  const says = () => {
    const spot = n(shown.null_mm, 1);
    if (shown.share < LEAST_SHARE) {
      return Math.abs(setup.offset_mm - shown.null_mm) < 2 ? p("status.dead", { spot }) : p("status.little");
    }
    const share = n(100 * shown.share, 1);
    if (setup.offset_mm === 0) return p("status.middle", { share });
    const aside = n(setup.offset_mm, 1);
    if (shown.coupling < 0) return p("status.beyond", { aside, share, spot });
    return p("status.aside", { aside, share, middle: n(100 * shown.middle_share, 1) });
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {says()}
    </p>
  );
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("offset")}
        unit="mm"
        value={setup.offset_mm}
        min={OFFSET_MM[0]}
        max={OFFSET_MM[1]}
        step={0.5}
        digits={1}
        hint={p("offset_hint")}
        onChange={(v) => onChange({ offset_mm: clamp(v, OFFSET_MM) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        min={GAP_MM[0]}
        max={GAP_MM[1]}
        step={0.5}
        digits={1}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_mm: clamp(v, GAP_MM) })}
      />
      <SliderField
        label={p("quality")}
        unit=""
        value={setup.quality}
        min={QUALITY[0]}
        max={QUALITY[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("quality_hint")}
        onChange={(v) => onChange({ quality: clamp(v, QUALITY) })}
      />
    </>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: ChargeFigures }) {
  const { p, n } = useWords();
  const other = n(100 * shown.other_share, 1);
  return (
    <Figures
      tiles={[
        {
          key: "share",
          label: p("share_tile"),
          value: 100 * shown.share,
          digits: 1,
          unit: "%",
          note: setup.tuned ? p("share_note_without", { other }) : p("share_note_with", { other }),
        },
        {
          key: "heat",
          label: p("heat_tile"),
          value: shown.heat_w,
          digits: 1,
          unit: "W",
          note: shown.heat_w === null ? p("heat_none") : p("heat_note", { watts: n(PHONE_W, 0) }),
        },
        { key: "held", label: p("held_tile"), value: 100 * shown.held, digits: 1, unit: "%", note: p("held_note") },
        {
          key: "coupling",
          label: p("coupling_tile"),
          value: shown.coupling,
          digits: 3,
          note: p("coupling_note", { middle: n(shown.middle_coupling, 3) }),
        },
        { key: "merit", label: p("merit_tile"), value: shown.merit, digits: 1, note: p("merit_note") },
        { key: "spot", label: p("spot_tile"), value: shown.null_mm, digits: 1, unit: "mm", note: p("spot_note") },
      ]}
    />
  );
}

/** A check case's phone and coils. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    offset_mm: clamp(settingNumber(setting, "offset_mm", was.offset_mm), OFFSET_MM),
    gap_mm: clamp(settingNumber(setting, "gap_mm", was.gap_mm), GAP_MM),
    quality: clamp(settingNumber(setting, "quality", was.quality), QUALITY),
    tuned: setting.capacitor === "with" || (setting.capacitor !== "without" && was.tuned),
  };
}

function WirelesschargePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  const shift = (offset_mm: number) => change({ offset_mm: clamp(offset_mm, OFFSET_MM) });

  useCheckSetting("wirelesscharge", (setting) => {
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => shift(0)}>
            {p("to_middle")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => shift(SHIFTED_MM)}>
            {p("to_shifted")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => shift(shown.null_mm)}>
            {p("to_spot")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("capacitor")}
            labelPlacement="above"
            size="sm"
            value={setup.tuned ? "with" : "without"}
            onChange={(capacitor: Capacitor) => change({ tuned: capacitor === "with" })}
            options={[
              { value: "with", label: p("with") },
              { value: "without", label: p("without") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TableView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_table")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ShareChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_share")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          <Controls setup={setup} onChange={change} />
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
