import { fireEvent, screen } from "@testing-library/react";
import type { Daily } from "@/features/experiments/daily";
import { EXHIBITS } from "@/features/experiments/exhibits";
import fixtures from "@/features/experiments/test-fixtures.json";
import { mockApi } from "@eifi1/ui-kit/testing";
import { DEFAULT_EQUATION_LABELS } from "@eifi1/ui-kit/math";
import { api } from "@/shared/api/client";
import { EN } from "./catalogue";

/** The exhibits' English words, as the screen shows them. */
export const E = EN.experiments;

/** No exhibit checked yet: what the server answers until an admin checks one.
 *  Every exhibit has cases (each page hands the frame its own). */
export const UNCHECKED = {
  with_cases: EXHIBITS.map((entry) => entry.exhibit).sort(),
  checked: [] as { exhibit: string; checked_on: string }[],
};

/** The experiment of the day as the server answers it (`daily_exhibit.py`), on
 *  Wednesday 7 April 2027. */
export const DAILY: Daily = {
  today: { day: "2027-04-07", exhibit: "cradle" },
  past: [
    { day: "2027-04-06", exhibit: "sky" },
    { day: "2027-04-05", exhibit: "arch" },
  ],
};

/** The engine's answers (`test-fixtures.json`, the API's answers to the
 *  defaults, written by `scripts/write-test-fixtures.py`), at the routes the
 *  backend serves them on; nothing checked yet. `daily: null` for a server that
 *  has no exhibit of the day: a route left out is refused. */
export function mockExperiments({ daily = DAILY }: { daily?: Daily | null } = {}) {
  mockApi(api, {
    ...(daily && { "GET /experiments/daily": daily }),
    "GET /experiments/checks": UNCHECKED,
    "GET /experiments/chair": fixtures.chair,
    "GET /experiments/chladni": fixtures.chladni,
    "GET /experiments/defaults": fixtures.defaults,
    "POST /experiments/coil": fixtures.coil,
    "POST /experiments/sphere": fixtures.sphere,
    "POST /experiments/platform": fixtures.platform,
    "POST /experiments/race": fixtures.race,
    "POST /experiments/elephant": fixtures.elephant,
    "POST /experiments/smoke": fixtures.smoke,
    "POST /experiments/cannon": fixtures.cannon,
    "POST /experiments/wave": fixtures.wave,
  });
}

/** Asks a play card for the answer it holds back until the exhibit is tried
 *  (`held.tsx`). */
export const showAnswer = () => fireEvent.click(screen.getByRole("button", { name: E.frame.show }));

/** What a slider says it is set to: its `aria-valuetext`, value and unit. */
export const sliderText = (name: string) => screen.getByRole("slider", { name }).getAttribute("aria-valuetext");

/** Moves a slider to `value`, as a reader's drag ends there. */
export const setSlider = (name: string, value: string | number) =>
  fireEvent.change(screen.getByRole("slider", { name }), { target: { value: String(value) } });

/** Every equation's legend on the page: each `Equation` has one, so the count
 *  says how many equations are drawn. */
export const legends = () => screen.getAllByLabelText(DEFAULT_EQUATION_LABELS.symbols);
