"""The crack before the shot: the engine against the numbers its page states and against the shot its source measured.

Every figure in the page's sentences is asserted here: the two arrivals and the time between; the distance worked out with 800 m/s and the
one reckoned wrongly; where the crack comes from; what a hundred metres cost; how far the bullet is faster than sound; the paper's three
distances; the refusals; the check cases.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gunshot_figures as figures
from staunlabor.domain.experiments import gunshot_moment as moment
from staunlabor.domain.experiments.bullet_crack import ASSUMED_M_S, BRAKE, FITTED_M, FITTED_M_S, PIECES, Setup

pytestmark = pytest.mark.unit

PAGE = Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/gunshot"
#: How slow the bullet may be for the drag's law: "from a muzzle velocity of Mach 2.5 down to Mach 1.2" (Boatright, arXiv 1205.2071).
LAW_DOWN_TO_MACH = 1.2
SOUND = 331.3 * math.sqrt(293.15 / 273.15)


def even(along: float, beside: float, speed: float, celsius: float = 20.0) -> Setup:
    return Setup(along, beside, speed, celsius, "even")


def speed_after(x: float, start: float = 840.0) -> float:
    return (math.sqrt(start) - BRAKE * x) ** 2


def test_the_pages_shot_cracks_549_milliseconds_before_the_gun_is_heard():
    f = figures(PAGE)
    assert round(f.sound_m_s) == 343
    assert (round(f.crack_s, 2), round(f.blast_s, 2), round(1000 * f.gap_s)) == (0.62, 1.17, 549)
    assert f.gap_s == pytest.approx(f.blast_s - f.crack_s)
    assert round(f.gun_m) == 400
    assert round(f.passing_m_s) == 584


def test_the_distance_comes_out_at_330_metres_with_800_metres_a_second_and_at_188_with_sound_alone():
    f = figures(PAGE)
    assert (round(f.estimate_m), round(f.shortcut_m)) == (330, 188)
    assert f.shortcut_m == pytest.approx(f.gap_s * SOUND)
    # Close to the path the mean speed gives the distance exactly.
    near = figures(replace(PAGE, beside_m=0))
    mean = 400 / near.crack_s
    assert near.gap_s / (1 / SOUND - 1 / mean) == pytest.approx(400)
    assert mean < ASSUMED_M_S


def test_a_hundred_metres_cost_sound_291_and_the_bullet_125_milliseconds():
    sound, bullet = 100_000 / SOUND, 100_000 / ASSUMED_M_S
    assert (round(sound), round(bullet), round(sound - bullet)) == (291, 125, 166)
    assert round(1 / (1 / SOUND - 1 / ASSUMED_M_S)) == 601
    assert 1000 * figures(even(100, 0, 800)).gap_s == pytest.approx(sound - bullet)
    # Thunder: some three seconds a kilometre.
    assert round(1000 / SOUND) == 3


def test_the_papers_217_milliseconds_stand_for_135_182_or_124_metres_by_the_bullets_speed():
    for speed, distance in ((800, 135), (600, 182), (900, 124)):
        f = figures(even(distance, 0, speed, 31.7))
        assert round(f.sound_m_s) == 350
        assert round(1000 * f.gap_s) == 217
        assert f.estimate_m == pytest.approx(135, abs=0.5)


def test_the_first_bang_comes_from_386_metres_ahead_of_the_gun_and_52_degrees_beside_it():
    f = figures(PAGE)
    assert (round(f.sent_m), round(f.apart_deg)) == (386, 52)
    # There the crack leaves at the angle whose cosine is sound's speed over the bullet's.
    ahead = 400 - f.sent_m
    assert ahead / math.hypot(ahead, 20) == pytest.approx(SOUND / speed_after(f.sent_m))


@pytest.mark.parametrize("setup", [PAGE, Setup(250, 90, 700, 0), Setup(950, 40), even(300, 150, 900), Setup(900, 0)])
def test_no_piece_of_the_crack_arrives_earlier_than_the_one_found(setup):
    f = figures(setup)
    reach = min(setup.along_m, f.reach_m or math.inf)
    brake = BRAKE if setup.air == "brakes" else 0.0
    # The flight by small steps, dx/v, with the speed of the drag's law stepped too: d√v = −κ dx.
    steps = 20_000
    root, flown, first = math.sqrt(setup.muzzle_m_s), 0.0, math.inf
    for i in range(steps + 1):
        x = reach * i / steps
        first = min(first, flown + math.hypot(setup.along_m - x, setup.beside_m) / f.sound_m_s)
        flown += reach / steps / (root - brake * reach / steps / 2) ** 2
        root -= brake * reach / steps
    assert f.crack_s == pytest.approx(first, rel=1e-6)


def test_the_brake_is_the_one_bullets_of_the_paper():
    assert FITTED_M_S == (841, 749.5)
    assert round(BRAKE, 4) == 0.0120
    assert speed_after(FITTED_M, 841) == pytest.approx(749.5)
    # √v falling evenly along the way is a drag that goes with the 3/2-power of the speed: dv/dt = v·dv/dx = −2κ·v^1.5.
    step = 1e-3
    for x in (0.0, 300.0, 800.0):
        v = speed_after(x)
        slope = (speed_after(x + step) - speed_after(x - step)) / (2 * step)
        assert v * slope == pytest.approx(-2 * BRAKE * v**1.5, rel=1e-6)


def test_after_870_metres_the_bullet_is_as_slow_as_sound_and_the_time_between_stays_at_914_milliseconds():
    near = [figures(Setup(along, 0)) for along in (400, 800, 870, 900, 1000)]
    assert round(near[0].reach_m) == 870
    gaps = [1000 * f.gap_s for f in near]
    assert gaps[0] < gaps[1] < gaps[2]
    assert [round(g) for g in gaps[2:]] == [914, 914, 914]
    assert gaps[3] == pytest.approx(gaps[4])
    assert near[3].passing_m_s is None
    # Beside the path it hardly grows either: 7 ms over the last hundred metres.
    beside = [1000 * figures(Setup(along)).gap_s for along in (900, 1000)]
    assert 0 < beside[1] - beside[0] < 8
    # The check's step by hand.
    way = near[0].reach_m
    assert (round(1000 * way / SOUND), round(1000 * way / math.sqrt(840 * SOUND))) == (2534, 1620)


def test_the_crack_leaves_at_66_degrees_and_whoever_stands_further_aside_hears_only_the_gun():
    f = figures(PAGE)
    assert (round(f.cone_deg), round(90 - f.cone_deg)) == (24, 66)
    inside, outside = (figures(Setup(80, 80 * math.tan(math.radians(90 - f.cone_deg + d)))) for d in (-0.1, 0.1))
    assert inside.gap_s > 0
    assert (outside.crack_s, outside.gap_s, outside.sent_m, outside.estimate_m) == (None, None, None, None)
    assert outside.reach_m > 0


def test_a_bullet_slower_than_sound_makes_no_crack():
    f = figures(replace(PAGE, muzzle_m_s=340))
    assert (f.crack_s, f.cone_deg, f.passing_m_s, f.reach_m) == (None, None, None, 0)
    assert f.blast_s == figures(PAGE).blast_s
    now = moment(replace(PAGE, muzzle_m_s=340), 0.5)
    assert (now.bullet_m, now.front) == (170, ())
    assert now.blast_m > now.bullet_m


def test_a_bullet_that_starts_slower_than_sound_is_drawn_unbraked():
    slow = replace(PAGE, muzzle_m_s=300)
    assert slow.air == "brakes"
    assert [moment(slow, t).bullet_m for t in (1, 3)] == pytest.approx([300, 900])


def test_every_language_says_how_far_down_the_law_of_braking_is_supported():
    files = sorted(LOCALES.glob("*.json"))
    assert len(files) == 7
    for path in files:
        limit = json.loads(path.read_text(encoding="utf-8"))["experiments"]["gunshot"]["computed"]["limit"]
        assert str(LAW_DOWN_TO_MACH) in limit.replace(",", "."), path.name


def test_the_front_starts_on_the_guns_circle_ends_at_the_bullet_and_is_at_the_microphone_with_the_crack():
    f = figures(PAGE)
    now = moment(PAGE, f.crack_s)
    assert len(now.front) == PIECES + 1
    assert math.hypot(*now.front[0]) == pytest.approx(now.blast_m)
    assert now.front[-1] == pytest.approx((now.bullet_m, 0), abs=1e-6)
    below, above = next((a, b) for a, b in zip(now.front, now.front[1:], strict=False) if a[1] >= 20 >= b[1])
    share = (below[1] - 20) / (below[1] - above[1])
    assert below[0] + share * (above[0] - below[0]) == pytest.approx(400, abs=1)
    # Slower than sound the bullet no longer leads its front, which runs on at the speed of sound.
    late = [moment(PAGE, t) for t in (2.0, 3.0)]
    assert late[1].front[-1][0] - late[0].front[-1][0] == pytest.approx(SOUND)
    assert moment(PAGE, 0).blast_m == 0


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"along_m": 4.9}, "5 to 1000"),
        ({"beside_m": 201}, "0 to 200"),
        ({"muzzle_m_s": 299}, "300 to 1000"),
        ({"temperature_c": math.nan}, "-20 to 40"),
        ({"air": "thick"}, "brakes the bullet"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong, says):
    with pytest.raises(ValueError, match=says):
        Setup(**wrong)


def test_it_refuses_a_time_before_the_shot():
    for t in (-0.1, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            moment(PAGE, t)


def test_the_check_cases_hold():
    found = results("gunshot")
    assert [r.key for r in found] == ["cone", "recorded", "sent", "estimate", "brake", "longest"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["longest"]
    longest = found[-1]
    assert round(longest.measured) == 914
    assert round(1000 * 135 / 795, 1) == 169.8
