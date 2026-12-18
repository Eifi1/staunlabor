/**
 * The controls every twin's play card shares: the kit's Run/Pause and Restart
 * (`RunPauseButton`, `RestartButton`, 0.68, which began here) as every page
 * takes them, an action whose icon speaks, the sound switch and the speed
 * choice, on the shared `experiments.play.*` keys.
 *
 * Each exhibit used to write these out with keys of its own, and the copies
 * drifted: the same Pause was "Anhalten" on most pages and "Pause" on two, a
 * quarter speed was "Zeitlupe (¼)", "¼" or "4× langsamer", and four schemes
 * turned a factor into a catalogue key. One control per job, one wording per
 * control. What stays per exhibit is what is said only there: a sound's hint,
 * a restart that redraws, Foucault's time-lapse.
 *
 * On a phone a card's row of buttons is one line (Marcel, 2026-12-17, on
 * /stirling's three: "Das ist zu viel", then "Bei allen"; `docs/page.md`):
 * Run/Pause, Restart and an `IconAction` show their glyph alone there, their
 * words staying their name. This does not shorten an action's words; a row
 * that still wraps gets a shorter word in the catalogue.
 */

import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";
import {
  Button,
  IconButton,
  RestartButton as KitRestartButton,
  RunPauseButton as KitRunPauseButton,
  Switch,
  ToggleGroup,
  usePhoneLayout,
  type ButtonVariant,
  type RestartButtonProps,
  type RunPauseButtonProps,
} from "@eifi1/ui-kit";

/**
 * The kit's Run/Pause, its glyph alone in the phone layout (the kit's
 * `usePhoneLayout`, below `md`, the one phone answer the kit gives), the kit's
 * words its name and its tooltip; the words on the button from `md` up. Every
 * page takes it from here, never from the kit (`play-controls.test.tsx`), or
 * its row would wrap again on a phone.
 */
export function RunPauseButton(props: Omit<RunPauseButtonProps, "iconOnly">) {
  const phone = usePhoneLayout();
  return <KitRunPauseButton {...props} iconOnly={phone} />;
}

/** The kit's Restart, as {@link RunPauseButton}: ↺ alone in the phone layout,
 *  a page's own words for it (`labels`) its name there. */
export function RestartButton(props: Omit<RestartButtonProps, "iconOnly">) {
  const phone = usePhoneLayout();
  return <KitRestartButton {...props} iconOnly={phone} />;
}

/**
 * An action in a card's row whose icon speaks for itself: a shuffle for a new
 * random draw, ↻ and ↺ for a turn this way or that, ↺ for back to the start, a
 * die for a throw, an eraser for wiping, a download for saving. In the phone
 * layout the icon alone, in the kit's square, its words its name and its
 * tooltip; icon and words from `md` up. An action whose icon does not say what
 * it does (a hand: push, hold or let go? ⏭: to the end, or all at once?) stays a
 * kit `Button` with its words.
 */
export function IconAction({
  icon: Icon,
  label,
  onClick,
  variant = "default",
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  /** As the kit `Button`'s, which may be left out. */
  onClick?: () => void;
  /** The kit `Button`'s, which the icon-only square takes too (the kit's
   *  `IconButton` would be a bare glyph by default). */
  variant?: ButtonVariant;
  disabled?: boolean;
}) {
  const phone = usePhoneLayout();
  if (phone) {
    return (
      <IconButton size="sm" variant={variant} label={label} disabled={disabled} onClick={onClick}>
        <Icon aria-hidden />
      </IconButton>
    );
  }
  return (
    <Button size="sm" variant={variant} disabled={disabled} onClick={onClick}>
      <Icon className="size-4" aria-hidden />
      {label}
    </Button>
  );
}

/** The sound switch: off until the reader turns it on, and greyed out, with
 *  the reason in place of the hint, where the browser cannot make a sound. */
export function SoundSwitch({
  checked,
  onChange,
  available,
  hint,
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  available: boolean;
  /** What the sound is, on this exhibit. */
  hint: string;
}) {
  const { t } = useTranslation();
  return (
    <Switch
      label={t("experiments.play.sound")}
      description={available ? hint : t("experiments.play.no_sound")}
      checked={checked}
      disabled={!available}
      onCheckedChange={onChange}
    />
  );
}

/** A speed's catalogue key: the factor with its point written as `_`, which
 *  i18next would read as a nesting (0.25 → `0_25`). */
function speedKey(speed: number): string {
  return String(speed).replace(".", "_");
}

/**
 * How fast the twin's clock runs against real time, as factors. The labels
 * are the shared `experiments.play.speeds.<factor>` set, so a factor reads
 * the same on every exhibit; `labelOf` and `label` only where an exhibit says
 * something else (Foucault's time-lapse, a minute a second).
 */
export function SpeedToggle<S extends number>({
  speeds,
  value,
  onChange,
  label,
  labelOf,
}: {
  speeds: readonly S[];
  value: S;
  onChange: (speed: S) => void;
  label?: string;
  labelOf?: (speed: S) => string;
}) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={label ?? t("experiments.play.speed")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={String(value)}
      onChange={(v: string) => onChange(speeds.find((s) => String(s) === v) ?? value)}
      options={speeds.map((s) => ({
        value: String(s),
        label: labelOf ? labelOf(s) : t(`experiments.play.speeds.${speedKey(s)}`),
      }))}
    />
  );
}
