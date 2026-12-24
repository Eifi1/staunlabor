"""The satellite that lay down: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Explorer I's 75 times and its round in 6.8 s, the
1.3 per cent of the energy left; the tilt after half an hour, one, one and a half and two; the same leak from 5°
and from 0.1°; Explorer III's day and 3.3 days; the can's 0.87; the tilt's formula against Euler's equations with the
double bracket, stepped here, whose angular momentum keeps its length while its energy only falls; and what
the sources measured, as constants.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from datetime import date
from itertools import pairwise
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import explorer_figures, major_axis

pytestmark = pytest.mark.unit

e = major_axis
PAGE = e.Setup()
#: "tumbling" with a period of 7 seconds (James Van Allen's laboratory journal, 6 March 1958).
SEEN_ROUND_S = 7.0
#: "about 75" times the inertia across; a cone of "about 60°" within an orbit of about 90 minutes; Explorer III:
#: less than 10° at first, doubled in about a day, "a full week" to 60° (P. Likins, JPL TR 32-860, appendix A).
SEEN_RATIO, SEEN_MIN, SEEN_WEEK_MIN = 75, 90, 7 * 1440
#: "By March 26, 1958, when Explorer III was launched … The whip antennas were removed" (the same); Explorer I went up on
#: 31 January 1958 (Wikipedia, "Explorer 1").
FIRST_UP, THIRD_UP = date(1958, 1, 31), date(1958, 3, 26)
#: Syncom's damper, "a … straight tube, filled 30% with mercury" (the same, §II.C); the later Explorers' angular momentum
#: "changed orientation as much as 10 deg per day" (appendix A).
SYNCOM_FULL_PERCENT, TURNED_DEG_A_DAY = 30, 10
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
THIRD = e.Setup(tilt_deg=10.0, doubles_min=1440.0)
CAN = e.Setup(slender=0.5, tilt_deg=40.0)

Vector = tuple[float, float, float]


def _words(language: str) -> dict[str, Any]:
    return json.loads((_LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]["explorer"]


def at(minutes: float, s: e.Setup = PAGE) -> e.ExplorerFigures:
    return explorer_figures(replace(s, minutes=minutes))


def cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def stepped(ratio: float, tilt: float, alpha: float, minutes: float, steps: int) -> list[Vector]:
    """Euler's equations with the double bracket, L = 1 and I_a = 1, the length along the third axis; fourth-order steps."""

    def rate(m: Vector) -> Vector:
        w = (m[0] / ratio, m[1] / ratio, m[2])
        torque = cross(m, w)
        leak = cross(m, torque)
        return (torque[0] + alpha * leak[0], torque[1] + alpha * leak[1], torque[2] + alpha * leak[2])

    def on(m: Vector, k: Vector, h: float) -> Vector:
        return (m[0] + h * k[0], m[1] + h * k[1], m[2] + h * k[2])

    first = math.radians(tilt)
    m, h, way = (math.sin(first), 0.0, math.cos(first)), minutes / steps, []
    for _ in range(steps):
        way.append(m)
        k1 = rate(m)
        k2 = rate(on(m, k1, h / 2))
        k3 = rate(on(m, k2, h / 2))
        k4 = rate(on(m, k3, h))
        m = on(on(on(on(m, k1, h / 6), k2, h / 3), k3, h / 3), k4, h / 6)
    return [*way, m]


def test_explorer_i_is_75_times_as_hard_to_turn_across_and_equal_at_087():
    assert f"{at(0).ratio:.0f}" == str(SEEN_RATIO) == "75"
    assert e.ratio(math.sqrt(3) / 2) == pytest.approx(1)
    assert f"{math.sqrt(3) / 2:.2f}" == "0.87"
    # The moments themselves, for a radius and a mass of one.
    for slender in (0.1, 0.5, 1.0, 10.57):
        across, along = (3 + (2 * slender) ** 2) / 12, 1 / 2
        assert e.ratio(slender) == pytest.approx(across / along)


def test_lying_it_turns_once_in_6_8_seconds_and_has_1_3_per_cent_of_the_energy():
    end = at(150)
    assert f"{end.round_s:.1f}" == "6.8" and end.round_s == pytest.approx(SEEN_ROUND_S, rel=0.05)
    assert f"{100 * end.energy_end:.1f}" == "1.3"
    assert end.round_s == at(0).round_s, "the length goes round as often at every tilt"
    assert end.round_s * PAGE.spin_hz == pytest.approx(end.ratio), "75 times more slowly than at the start"
    assert at(e.MOST_MIN).energy_left == pytest.approx(end.energy_end)


def test_from_one_degree_it_comes_to_60_within_the_orbit():
    tilts = {30: "4.6", 60: "20", 90: "60", 120: "83"}
    for minutes, tilt in tilts.items():
        assert f"{at(minutes).tilt_deg:.{1 if '.' in tilt else 0}f}" == tilt
    assert at(0).seen_min == pytest.approx(SEEN_MIN, abs=0.5)
    assert f"{at(0, replace(PAGE, tilt_deg=5.0)).seen_min:.0f}" == "58"
    assert f"{at(0, replace(PAGE, tilt_deg=0.1)).seen_min:.0f}" == "135"


def test_explorer_iii_doubles_in_a_day_but_the_steady_leak_is_too_quick_for_its_week():
    assert at(1440, THIRD).tilt_deg == pytest.approx(20, rel=0.05)
    assert f"{at(0, THIRD).seen_min / 1440:.1f}" == "3.3"
    assert at(0, THIRD).seen_min < SEEN_WEEK_MIN / 2
    assert round((THIRD_UP - FIRST_UP).days / 30.4) == 2, "two months later"


def test_a_shorter_or_longer_doubling_time_gives_another_tilt_after_a_day():
    """Why the check `day` tries the shape of the growth only: its leak is read from the sentence it is held to."""
    tilts = [at(1440, replace(THIRD, doubles_min=minutes)).tilt_deg for minutes in (720.0, 1440.0, 2000.0)]
    assert [f"{tilt:.1f}" for tilt in tilts] == ["34.7", "19.3", "16.1"]


def test_the_page_tells_of_syncom_and_the_later_explorers_what_likins_says():
    for language in ("de-CH", "en"):
        words = _words(language)
        assert f"{SYNCOM_FULL_PERCENT} %" in words["sweet"]["use"]
        assert f"{TURNED_DEG_A_DAY}°" in words["computed"]["left_out"]


def test_the_flat_can_rights_itself_and_a_body_near_087_hardly_tips():
    can = at(30, CAN)
    assert can.fate == "stands" and can.seen_min is None and can.tilt_deg < 40
    assert at(e.MOST_MIN, CAN).tilt_deg == pytest.approx(0, abs=1e-9)
    assert at(can.span_min, CAN).tilt_deg == pytest.approx(4), "its run ends at a tenth of the first tilt"
    fates = [at(0, replace(PAGE, slender=h)).fate for h in (0.86, 0.87, 0.88)]
    assert fates == ["stands", "even", "lies"]
    near = replace(PAGE, slender=0.87)
    rod = math.log(2) / PAGE.doubles_min
    assert abs(rod / e.pace_per_min(near)) > 200
    assert rod * e.EVEN / (1 + e.EVEN) == pytest.approx(rod / 201), "the quickest that still counts as even"


def test_a_small_tilt_doubles_in_the_given_time_and_the_run_ends_at_89():
    slender = e.Setup(slender=12.0, tilt_deg=0.1)
    assert at(slender.doubles_min, slender).tilt_deg == pytest.approx(0.2, rel=0.01)
    assert at(at(0).span_min).tilt_deg == pytest.approx(e.LAIN_DEG)
    assert at(0, replace(PAGE, tilt_deg=70.0)).seen_min is None
    assert at(0, replace(PAGE, slender=0.87)).span_min == e.MOST_MIN
    assert at(0, replace(PAGE, slender=0.9, doubles_min=3000.0)).span_min == e.MOST_MIN


@pytest.mark.parametrize(("slender", "tilt"), [(2.0, 1.0), (10.57, 5.0), (0.5, 40.0)])
def test_the_formula_is_the_solution_of_eulers_equations_with_the_double_bracket(slender, tilt):
    lam, alpha = e.ratio(slender), 0.05
    way = stepped(lam, tilt, alpha, 60.0, 6000)
    body = e.Setup(slender=slender, tilt_deg=tilt, doubles_min=math.log(2) / alpha)
    for minutes in (20, 60):
        m = way[100 * minutes]
        seen = math.degrees(math.atan2(math.hypot(m[0], m[1]), m[2]))
        assert at(minutes, body).tilt_deg == pytest.approx(seen, rel=1e-6)
    energies = [(m[0] ** 2 + m[1] ** 2) / lam + m[2] ** 2 for m in way]
    assert all(math.hypot(*m) == pytest.approx(1, abs=1e-9) for m in way), "the angular momentum keeps its length"
    assert all(b < a for a, b in pairwise(energies)), "the energy only falls"
    assert at(60, body).energy_left == pytest.approx(energies[-1] / energies[0], rel=1e-6)


def test_the_energy_is_likins_equation_eight():
    lam = e.ratio(10.57)
    for tilt in (1.0, 45.0, 89.0):
        # I_a = L = 1, so 2 I_a E / L² is the share itself.
        square = lam * (e.energy_share(lam, tilt) - 1) / (1 - lam)
        assert math.sin(math.radians(tilt)) ** 2 == pytest.approx(square)


def test_every_check_case_holds():
    found = {r.key: r for r in results("explorer")}
    assert set(found) == {"tumble", "day", "square", "lying", "halfway", "drift"}
    assert [key for key, r in found.items() if r.deviation > r.tolerance] == []


@pytest.mark.parametrize(
    "change",
    [
        {"slender": 0.09},
        {"slender": 12.1},
        {"spin_hz": 0.9},
        {"tilt_deg": 0.0},
        {"tilt_deg": 81.0},
        {"doubles_min": 1.0},
        {"minutes": -1.0},
        {"minutes": 43_201.0},
        {"slender": math.nan},
    ],
)
def test_a_setup_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError):
        replace(PAGE, **change)
