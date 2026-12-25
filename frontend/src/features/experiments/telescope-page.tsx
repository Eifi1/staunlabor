import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TelescopeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/telescope";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  APERTURES_MM,
  EYEPIECES_MM,
  OBJECTIVES_MM,
  PUPILS_MM,
  figures,
  moonDeg,
  type Kind,
  type Telescope,
  type TelescopeFigures,
} from "./simulate/telescope";
import { SIDE } from "./stage";
import { TelescopeComputed, TelescopeModel, TelescopeTrick } from "./telescope-sections";
import { EyepieceView, RaysView } from "./telescope-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's zoom: from and to so many times, there and back in so many seconds. */
const PREVIEW = { from: 20, to: 90, loop: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The telescope a check case asks for, over the reader's. */
function telescopeFrom(current: Telescope, setting: CheckSetting): Telescope {
  const { kind } = setting;
  return {
    kind: kind === "kepler" || kind === "galilei" ? kind : current.kind,
    objective_mm: settingNumber(setting, "objective_mm", current.objective_mm),
    eyepiece_mm: settingNumber(setting, "eyepiece_mm", current.eyepiece_mm),
    aperture_mm: settingNumber(setting, "aperture_mm", current.aperture_mm),
    pupil_mm: settingNumber(setting, "pupil_mm", current.pupil_mm),
  };
}

/**
 * Two lenses and the moon (`experiments.telescope`): a telescope of two lenses the visitor puts together,
 * what the eye sees through it and how fine that is, from the browser port (`simulate/telescope.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TelescopePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.telescope as TelescopeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="telescope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.telescope.at.lenses")}</p>
          <p>{t("experiments.telescope.at.page")}</p>
          <p>{t("experiments.telescope.at.sun")}</p>
        </>
      }
      whatHappens={<TelescopeModel />}
      computed={<TelescopeComputed />}
      sweetSpot={<TelescopeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TelescopePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The moon coming nearer in the eyepiece and going back, for the overview. */
export function TelescopePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.telescope as TelescopeRequest | undefined;
  return start ? <TelescopeZoom start={start} preview paused={paused} /> : <PreviewPending />;
}

function TelescopeZoom({ start, preview, paused }: { start: TelescopeRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const way = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.loop)) / 2;
  const power = PREVIEW.from * (PREVIEW.to / PREVIEW.from) ** way;
  const telescope = { ...start, eyepiece_mm: clamp(start.objective_mm / power, EYEPIECES_MM) };
  return <EyepieceView telescope={telescope} shown={figures(telescope)} />;
}

/** A magnification: whole from ten on, one digit after the point below. */
const powerText = (power: number, locale: string) => formatNumber(power, power < 9.95 ? 1 : 0, locale);

/** What the reader is told: how large and which way up, how fine, and whether more would show more. */
function useStatus(telescope: Telescope, shown: TelescopeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.telescope.play.status.${key}`, values);
  const power = powerText(Math.abs(shown.magnification), locale);
  const values = {
    km: formatNumber(shown.finest_km, 1, locale),
    fit: powerText(shown.fit_power, locale),
    bundle: formatNumber(shown.exit_pupil_mm, 1, locale),
  };
  return `${s(telescope.kind, { power })} ${s(shown.state, values)}`;
}

/** Which kind of eyepiece: one that gathers light, or one that spreads it. */
function TelescopeChoices({ telescope, onChange }: { telescope: Telescope; onChange: (next: Telescope) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.telescope.play.${key}`);
  return (
    <ToggleGroup
      label={p("kind")}
      labelPlacement="above"
      size="sm"
      value={telescope.kind}
      onChange={(kind: Kind) => onChange({ ...telescope, kind })}
      options={[
        { value: "kepler", label: p("kepler") },
        { value: "galilei", label: p("galilei") },
      ]}
    />
  );
}

function TelescopeSliders({ telescope, onChange }: { telescope: Telescope; onChange: (next: Telescope) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.telescope.play.${key}`);
  const change = (next: Partial<Telescope>) => onChange({ ...telescope, ...next });
  return (
    <>
      <SliderField
        label={p("eyepiece")}
        unit="mm"
        value={telescope.eyepiece_mm}
        min={EYEPIECES_MM[0]}
        max={EYEPIECES_MM[1]}
        step={0.5}
        digits={1}
        hint={p("eyepiece_hint")}
        onChange={(v) => change({ eyepiece_mm: clamp(v, EYEPIECES_MM) })}
      />
      <SliderField
        label={p("aperture")}
        unit="mm"
        value={telescope.aperture_mm}
        min={APERTURES_MM[0]}
        max={APERTURES_MM[1]}
        step={1}
        digits={0}
        hint={p("aperture_hint")}
        onChange={(v) => change({ aperture_mm: clamp(v, APERTURES_MM) })}
      />
      <SliderField
        label={p("objective")}
        unit="mm"
        value={telescope.objective_mm}
        min={OBJECTIVES_MM[0]}
        max={OBJECTIVES_MM[1]}
        step={10}
        digits={0}
        hint={p("objective_hint")}
        onChange={(v) => change({ objective_mm: clamp(v, OBJECTIVES_MM) })}
      />
      <SliderField
        label={p("pupil")}
        unit="mm"
        value={telescope.pupil_mm}
        min={PUPILS_MM[0]}
        max={PUPILS_MM[1]}
        step={0.5}
        digits={1}
        marks={[4, 7]}
        hint={p("pupil_hint")}
        onChange={(v) => change({ pupil_mm: clamp(v, PUPILS_MM) })}
      />
    </>
  );
}

function TelescopeTiles({ shown }: { shown: TelescopeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.telescope.play.${key}`, o);
  const power = Math.abs(shown.magnification);
  const naked = p("naked_note", { deg: formatNumber(moonDeg(), 2, locale) });
  return (
    <Figures
      tiles={[
        { key: "power", label: p("power_tile"), value: power, digits: power < 9.95 ? 1 : 0, unit: "×" },
        { key: "finest", label: p("finest_tile"), value: shown.finest_km, digits: 1, unit: "km" },
        { key: "moon", label: p("moon_tile"), value: shown.moon_seen_deg, digits: 1, unit: "°", note: naked },
        { key: "field", label: p("field_tile"), value: shown.field_deg, digits: 2, unit: "°" },
        { key: "picture", label: p("picture_tile"), value: shown.picture_mm, digits: 1, unit: "mm" },
        { key: "bundle", label: p("bundle_tile"), value: shown.exit_pupil_mm, digits: 1, unit: "mm" },
        { key: "light", label: p("light_tile"), value: shown.light, digits: 0, unit: "×" },
        { key: "bright", label: p("bright_tile"), value: 100 * shown.brightness, digits: 1, unit: "%" },
      ]}
    />
  );
}

function TelescopePlay({ start }: { start: TelescopeRequest }) {
  const { t } = useTranslation();
  const [telescope, setTelescope] = useState<Telescope>(start);
  const shown = figures(telescope);
  const status = useStatus(telescope, shown);

  // A check case's "Set it up": its two lenses, their width and the pupil.
  useCheckSetting("telescope", (setting) => {
    setTelescope(telescopeFrom(telescope, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.telescope.play.${key}`);
  const withEyepiece = (mm: number) => setTelescope({ ...telescope, eyepiece_mm: clamp(mm, EYEPIECES_MM) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => withEyepiece(telescope.objective_mm / shown.fit_power)}>
            {p("fit")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => withEyepiece(EYEPIECES_MM[0])}>
            {p("most")}
          </Button>
          <IconAction icon={RotateCcw} label={p("again")} variant="secondary" onClick={() => setTelescope(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <TelescopeChoices telescope={telescope} onChange={setTelescope} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <EyepieceView telescope={telescope} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <RaysView telescope={telescope} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("rays_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TelescopeSliders telescope={telescope} onChange={setTelescope} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TelescopeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
