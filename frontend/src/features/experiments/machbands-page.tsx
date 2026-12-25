import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MachbandsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/machbands";
import { ExhibitFrame } from "./exhibit-frame";
import { MachbandsComputed, MachbandsModel, MachbandsTrick } from "./machbands-sections";
import { StripesView, type Shown } from "./machbands-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  RAMP_MAX,
  REACH_MAX,
  REACH_MIN,
  SHARE_MAX,
  type MachbandsFigures,
  type Picture,
} from "./simulate/machbands";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the meter stands at first, beyond the ramp's upper end, and how far it runs: clear of the axis's words. */
const METER = { start: 0.6, lowest: 0.1, highest: 0.9 } as const;
/** The ramp the button lays after a hard edge. */
const RAMP_BACK = 0.2;
/** Below this width the lines beside the ramp are themselves narrow. */
const NARROW = 0.06;
/** The preview: the ramp swings between these widths, once in so many seconds. */
const PREVIEW = { narrow: 0.1, wide: 0.4, period: 9 } as const;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));

/**
 * Stripes nobody drew (`experiments.machbands`): a ramp between two even greys, with a dark line at
 * its foot and a bright one at its top that only the eye finds; a sheet over the ramp, a meter along
 * the picture, and two calculations of what the eye makes of it, from the browser port
 * (`simulate/machbands.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function MachbandsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.machbands as MachbandsRequest | undefined) ?? null;
  const [chosen, setPicture] = useState<Picture | null>(null);
  const picture = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="machbands"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.machbands.at.picture")}</p>
          <p>{t("experiments.machbands.at.try")}</p>
          <p>{t("experiments.machbands.at.history")}</p>
        </>
      }
      whatHappens={<MachbandsModel />}
      computed={<MachbandsComputed />}
      sweetSpot={<MachbandsTrick picture={start} />}
    >
      {defaults.isPending || !picture ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MachbandsPlay picture={picture} onPicture={setPicture} />
      )}
    </ExhibitFrame>
  );
}

/** The ramp slowly wider and narrower, with the nine filters' curve under it, for the overview. */
export function MachbandsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.machbands as MachbandsRequest | undefined;
  return start ? <PreviewRun start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ start, paused }: { start: Picture; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { narrow, wide, period } = PREVIEW;
  const swing = (1 + Math.cos((2 * Math.PI * clock) / period)) / 2;
  const ramp = Math.round(200 * (narrow + (wide - narrow) * swing)) / 200;
  return <StripesView picture={{ ...start, ramp }} place={null} shown="evened" covered={false} />;
}

/** What to look for, true at every setting: the sheet first, then the hard edge, the narrow ramp, the ramp. */
function useStatus(picture: Picture, covered: boolean): string {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.machbands.play.status.${key}`);
  if (covered) return s("covered");
  if (picture.ramp === 0) return `${s("edge")} ${s(picture.share > 0 ? "edge_subtraction" : "edge_nothing")}`;
  return s(picture.ramp < NARROW ? "narrow" : "ramp");
}

/** The ramp, the meter and the subtraction, in the column beside the view. */
function MachbandsSliders({
  picture,
  place,
  onPicture,
  onPlace,
}: {
  picture: Picture;
  place: number;
  onPicture: (next: Partial<Picture>) => void;
  onPlace: (place: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.machbands.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ramp")}
        unit="%"
        value={picture.ramp * 100}
        min={0}
        max={RAMP_MAX * 100}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("ramp_hint")}
        onChange={(v) => onPicture({ ramp: clamp(v / 100, 0, RAMP_MAX) })}
      />
      <SliderField
        label={p("meter")}
        unit="%"
        value={place * 100}
        min={METER.lowest * 100}
        max={METER.highest * 100}
        step={1}
        digits={0}
        hint={p("meter_hint")}
        onChange={(v) => onPlace(clamp(v / 100, METER.lowest, METER.highest))}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={picture.share * 100}
        min={0}
        max={SHARE_MAX * 100}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("share_hint")}
        onChange={(v) => onPicture({ share: clamp(v / 100, 0, SHARE_MAX) })}
      />
      <SliderField
        label={p("reach")}
        unit="%"
        value={picture.reach * 100}
        min={REACH_MIN * 100}
        max={REACH_MAX * 100}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("reach_hint")}
        onChange={(v) => onPicture({ reach: clamp(v / 100, REACH_MIN, REACH_MAX) })}
      />
    </>
  );
}

/** The meter's reading, and how high each calculation draws the bright line. */
function MachbandsTiles({ shown }: { shown: MachbandsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.machbands.play.${key}`, o);
  const reads = (light: number) => p("reads", { v: formatNumber(100 * light, 1, locale) });
  return (
    <Figures
      tiles={[
        {
          key: "light",
          label: p("light_tile"),
          value: 100 * shown.light,
          digits: 1,
          unit: "%",
          note: p("level", { n: formatNumber(shown.level, 0, locale) }),
        },
        {
          key: "subtraction",
          label: p("subtraction_tile"),
          value: 100 * shown.band_subtraction,
          digits: 1,
          unit: "%",
          note: reads(shown.subtraction),
        },
        {
          key: "evened",
          label: p("evened_tile"),
          value: 100 * shown.band_evened,
          digits: 1,
          unit: "%",
          note: reads(shown.evened),
        },
      ]}
    />
  );
}

function MachbandsPlay({ picture, onPicture }: { picture: Picture; onPicture: (next: Picture) => void }) {
  const { t } = useTranslation();
  const [place, setPlace] = useState<number>(METER.start);
  const [curve, setCurve] = useState<Shown>("light");
  const [covered, setCovered] = useState(false);
  const status = useStatus(picture, covered);
  const change = (next: Partial<Picture>) => onPicture({ ...picture, ...next });

  // A check case's "Set it up": its ramp and subtraction, uncovered.
  useCheckSetting("machbands", (setting) => {
    setCovered(false);
    onPicture({
      ramp: settingNumber(setting, "ramp", picture.ramp),
      share: settingNumber(setting, "share", picture.share),
      reach: settingNumber(setting, "reach", picture.reach),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.machbands.play.${key}`);
  const hard = picture.ramp === 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => setCovered(!covered)}>
            {p(covered ? "uncover" : "cover")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ ramp: hard ? RAMP_BACK : 0 })}>
            {p(hard ? "soften" : "harden")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("curve")}
            labelPlacement="above"
            size="sm"
            value={curve}
            onChange={(v: Shown) => setCurve(v)}
            options={[
              { value: "light", label: p("curve_light") },
              { value: "subtraction", label: p("curve_subtraction") },
              { value: "evened", label: p("curve_evened") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StripesView picture={picture} place={place} shown={curve} covered={covered} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${curve}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MachbandsSliders picture={picture} place={place} onPicture={change} onPlace={setPlace} />
          <MachbandsTiles shown={figures(picture, place)} />
        </div>
      </div>
    </WidgetCard>
  );
}
