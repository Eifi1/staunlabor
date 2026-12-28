"""The wire that remembers: the engine against the numbers its page states and against the sources' formulas.

Every figure in the page's sentences is asserted here: the bend that stays, the water that takes it back, the shares of the layers warm, cold and
bent, the two temperatures the change needs, the springy alloy, the sources' own numbers the page names, the refusals, the check cases.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import memorywire_figures as figures
from staunlabor.domain.experiments import memorywire_moment as moment
from staunlabor.domain.experiments.shape_memory import (
    ANGLE_DEG,
    BATH_C,
    BEND_C,
    BEND_MPA_K,
    COOL_END_C,
    COOL_START_C,
    LEANING_MPA,
    LENGTH_MM,
    SHIFT_K,
    STRAIN_MOST,
    THICK_MM,
    TURN_END_MPA,
    TURN_START_MPA,
    UPRIGHT_MPA,
    WARM_END_C,
    WARM_MPA_K,
    WARM_START_C,
    Setup,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
CORNERS = [Setup(*corner) for corner in itertools.product(ANGLE_DEG, BEND_C, BATH_C, SHIFT_K)]
#: Wikipedia, "Nickel titanium": strain the leaning crystal takes, %; hysteresis, K; how far above A_f the springiness reaches, K; shape setting, °C.
TAKES_PERCENT, HYSTERESIS_K, REACH_K, SETTING_C = (6, 8), (20, 50), 40, 500
#: Wikipedia, "Pseudoelasticity": where an ordinary metal's elastic strain ends for many, %.
ORDINARY_PERCENT = 0.2
#: X. Huang and others' springs (Sensors 19, 50, 2019, table 3): A_f of two of their alloys, K.
SPRINGS_AF_K = (290, 288)


def test_the_page_bends_a_wire_to_a_u_and_most_of_it_stays():
    shown = figures(PAGE)
    assert (PAGE.angle_deg, PAGE.bend_c, PAGE.bath_c) == (180, 20, 60)
    assert f"{100 * shown.strain:.1f} {shown.radius_mm:.1f} {100 * shown.turned:.0f}" == "3.9 12.7 54"
    assert f"{shown.start_mpa:.0f} {shown.stress_mpa:.0f} {shown.freed_deg:.0f}" == "113 149 165"
    assert shown.left_deg == 0
    assert (LENGTH_MM, THICK_MM) == (40, 1)


def test_at_room_temperature_the_unbent_wire_is_upright_and_near_freezing_all_of_it_leans_to_and_fro():
    assert moment(PAGE, 0).twinned == 0
    assert moment(replace(PAGE, bend_c=5.0), 0).twinned == 1
    assert (COOL_START_C, COOL_END_C, WARM_START_C, WARM_END_C) == (18.4, 9, 34.5, 49)


def test_between_the_two_changes_both_forms_last():
    """At 20 °C the upright wire stays upright and the bent one bent: the gap the page speaks of, 28 K from middle to middle."""
    gap = (WARM_START_C + WARM_END_C - COOL_START_C - COOL_END_C) / 2
    assert f"{gap:.0f}" == "28"
    assert HYSTERESIS_K[0] < gap < HYSTERESIS_K[1]
    assert COOL_START_C < PAGE.bend_c < WARM_START_C


@pytest.mark.parametrize(("bath", "left"), [(30, 165), (35, 164), (40, 113), (45, 29), (49, 0), (80, 0)])
def test_the_warmer_the_water_the_less_of_the_bend_is_left(bath: float, left: int):
    assert round(figures(replace(PAGE, bath_c=bath)).left_deg) == left


def test_a_small_bend_only_springs():
    """Before the layers turn, the wire is as springy as any metal: up to 0.17 % at 20 °C."""
    assert figures(replace(PAGE, angle_deg=5.0)).freed_deg == pytest.approx(0, abs=1e-9)
    most = 100 * figures(PAGE).start_mpa / UPRIGHT_MPA
    assert f"{most:.2f}" == "0.17"
    assert most < ORDINARY_PERCENT


def test_an_alloy_that_straightens_below_room_temperature_springs_back_from_a_u():
    shown = figures(replace(PAGE, shift_k=-32.0))
    assert (shown.warm_start_c, shown.warm_end_c, round(shown.freed_deg, 9)) == (2.5, 17, 0)
    assert f"{shown.stress_mpa:.0f}" == "402"
    assert f"{SPRINGS_AF_K[0] - 273.15:.0f} {SPRINGS_AF_K[1] - 273.15:.0f}" == "17 15"
    assert figures(replace(PAGE, bend_c=37.0, shift_k=-32.0)).freed_deg == pytest.approx(0, abs=1e-9)


def test_the_springy_alloy_bent_in_the_cold_stays_bent_until_the_water():
    """What the page says of it holds at room temperature only."""
    shown = figures(replace(PAGE, shift_k=-32.0, bend_c=0.0))
    assert (round(shown.freed_deg), shown.left_deg) == (156, 0)


@pytest.mark.parametrize("bath", [35.0, 36.0, 38.0, 40.0])
def test_water_no_warmer_than_the_wire_was_changes_nothing_within_the_range_either(bath: float):
    shown = figures(replace(PAGE, bend_c=40.0, bath_c=bath))
    assert shown.warm_start_c < bath < shown.warm_end_c
    assert shown.left_deg == shown.freed_deg


def test_a_small_bend_hardly_goes_back_just_above_the_start_of_the_range():
    shown = figures(replace(PAGE, angle_deg=20.0, bath_c=35.0))
    assert round(shown.left_deg) == round(shown.freed_deg) == 11
    assert shown.left_deg < shown.freed_deg


def test_a_wire_bent_in_a_warm_hand_goes_part_of_the_way_by_itself():
    assert round(figures(replace(PAGE, bend_c=40.0)).freed_deg) == 103


def test_the_strain_never_passes_what_the_turning_gives():
    """All layers turned is a bend of 307 degrees; the slider ends before it, and within the 6 to 8 % Wikipedia gives."""
    assert f"{math.degrees(2 * LENGTH_MM / THICK_MM * STRAIN_MOST):.0f}" == "307"
    assert 100 * figures(replace(PAGE, angle_deg=ANGLE_DEG[1])).strain < 100 * STRAIN_MOST
    assert TAKES_PERCENT[0] < 100 * STRAIN_MOST < TAKES_PERCENT[1]
    assert all(0 <= figures(s).turned < 1 for s in CORNERS)
    assert BATH_C[1] < SETTING_C


def test_every_wire_is_bent_within_the_temperatures_where_the_springiness_reaches():
    assert BEND_C[1] - SHIFT_K[0] < WARM_END_C + REACH_K


@pytest.mark.parametrize("s", CORNERS)
def test_the_stress_answers_the_sources_equation_and_the_wire_unbends_only(s: Setup):
    bent = moment(s, 1)
    leaning = bent.turned + bent.twinned
    modulus = UPRIGHT_MPA + leaning * (LEANING_MPA - UPRIGHT_MPA)
    assert bent.stress_mpa == pytest.approx(modulus * (bent.strain - STRAIN_MOST * bent.turned), rel=1e-6)
    assert bent.angle_deg == pytest.approx(s.angle_deg, rel=1e-9)
    own = s.bend_c - s.shift_k
    middle = (TURN_START_MPA + TURN_END_MPA) / 2 + BEND_MPA_K * max(0.0, own - COOL_START_C)
    assert (bent.turned > 0.5) == (bent.stress_mpa > middle)
    # Bent, no wire is straightening already: the stress holds the leaning form.
    assert bent.turned == 0 or own - bent.stress_mpa / WARM_MPA_K < WARM_START_C
    way = [moment(s, 1 + i / 50).angle_deg for i in range(101)]
    assert all(later <= before + 1e-9 for before, later in itertools.pairwise(way))
    ends = moment(s, 3)
    assert (ends.stress_mpa, ends.celsius) == (0, s.bath_c)
    assert ends.strain == pytest.approx(STRAIN_MOST * ends.turned)


def test_cooler_water_changes_nothing():
    warm = replace(PAGE, bend_c=40.0, bath_c=20.0)
    assert figures(warm).left_deg == figures(warm).freed_deg


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"angle_deg": 4.0}, "5 to 270"),
        ({"bend_c": 41.0}, "0 to 40"),
        ({"bath_c": float("nan")}, "20 to 80"),
        ({"shift_k": 1.0}, "-32 to 0"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)


@pytest.mark.parametrize("step", [-0.1, 3.1, float("nan")])
def test_a_step_there_is_not_is_refused(step: float):
    with pytest.raises(ValueError, match="0 to 3"):
        moment(PAGE, step)


def test_every_check_case_holds():
    held = {r.key: r for r in results("memorywire")}
    assert set(held) == {"cooled", "start", "half", "pull", "stays", "springy"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    said = " ".join(f"{held[key].expected:.1f}" for key in ("cooled", "start", "half", "pull", "stays"))
    assert said == "85.4 272.8 50.0 147.8 153.6"
    angle = float(held["pull"].setting["angle_deg"])
    assert f"{angle:.1f} {angle - held['stays'].expected:.1f} {math.radians(angle):.3f}" == "168.1 14.5 2.933"


def test_half_way_through_the_change_82_of_165_degrees_are_left():
    shown = figures(replace(PAGE, bath_c=41.75))
    assert f"{shown.left_deg:.0f} {shown.freed_deg:.0f}" == "82 165"
