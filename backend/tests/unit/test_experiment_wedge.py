"""The wedge that splits: the engine against the numbers its page states.

Every figure in the page's sentences is asserted here: the push sideways of the slender wedge and of the maul with and without friction, the angle up
to which a wedge stays in, what it takes to pull it out, the gap, the share of the work that opens it, the most that friction leaves; the sources'
friction coefficients and angles; that the forces balance and the energy adds up; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wedge_figures as figures
from staunlabor.domain.experiments.wedge_split import (
    ANGLE,
    DEPTH,
    FRICTION,
    MAUL_DEG,
    PUSH,
    THIN_DEG,
    Setup,
    side_share,
)

pytestmark = pytest.mark.unit

THIN = Setup()
MAUL = replace(THIN, angle_deg=MAUL_DEG)
#: Wood Handbook, FPL-GTR-190, chapter 4: smooth, dry wood on hard, smooth surfaces; near fibre saturation.
DRY, GREEN = (0.3, 0.5), (0.7, 0.9)
#: Ennos and Ventura Oliveira 2017: a splitting maul's included angle; the wedges they tested.
MAUL_ANGLES, TESTED = (30, 35), (7, 10, 15, 20, 25, 30, 40)
CORNERS = [Setup(*c) for c in itertools.product(ANGLE, FRICTION, PUSH, DEPTH)]


def test_the_slender_wedge_loses_most_of_its_push_sideways_to_friction():
    f = figures(THIN)
    assert (THIN.angle_deg, THIN.friction, THIN.push_n, THIN.depth_mm) == (15, 0.4, 4000, 40)
    assert f"{f.side_n / 1000:.1f} {f.smooth_side_n / 1000:.1f}" == "3.6 15.2"
    # Without friction 3.8 times the push, with it less than the push itself.
    assert f"{f.smooth_side_n / THIN.push_n:.1f} {f.side_n / THIN.push_n:.1f}" == "3.8 0.9"
    assert f"{f.opening_mm:.1f} {100 * f.opens:.0f}" == "10.5 23"


def test_the_maul_pushes_less_and_opens_wider_and_wastes_less():
    f, thin = figures(MAUL), figures(THIN)
    assert f"{f.side_n / 1000:.1f} {f.smooth_side_n / 1000:.1f}" == "2.4 6.3"
    assert f"{f.opening_mm:.1f} {100 * f.opens:.0f}" == "25.2 39"
    # A third less sideways, a gap 2.4 times as wide, a fifth of the pull to free it.
    assert f"{f.side_n / thin.side_n:.2f} {f.opening_mm / thin.opening_mm:.1f}" == "0.69 2.4"
    assert f"{thin.pull_n:.0f} {f.pull_n:.0f} {thin.pull_n / f.pull_n:.0f}" == "1817 368 5"


def test_how_steep_a_wedge_may_be_and_still_stay_in():
    assert f"{figures(THIN).stick_deg:.1f}" == "43.6"
    assert figures(THIN).holds and figures(MAUL).holds
    # Dry wood: 33 to 53 degrees, so a maul of 35 may stay or may not.
    assert [f"{figures(replace(MAUL, friction=mu)).stick_deg:.1f}" for mu in DRY] == ["33.4", "53.1"]
    assert [figures(replace(MAUL, friction=mu)).holds for mu in DRY] == [False, True]
    assert [round(figures(replace(MAUL, friction=mu)).stick_deg) for mu in GREEN] == [70, 84]
    out = figures(replace(MAUL, friction=0.3))
    assert f"{-out.pull_n:.0f}" == "82"


def test_friction_caps_the_push_sideways_however_thin_the_wedge():
    assert 1 / (2 * THIN.friction) == 1.25
    assert side_share(1e-6, THIN.friction) == pytest.approx(1.25)
    assert f"{side_share(ANGLE[0], THIN.friction):.2f} {side_share(ANGLE[0], 0):.1f}" == "1.11 11.5"
    for mu in (0.1, 0.4, 0.9):
        shares = [side_share(a, mu) for a in range(5, 61)]
        assert shares == sorted(shares, reverse=True) and shares[0] < 1 / (2 * mu)


@pytest.mark.parametrize("s", [THIN, MAUL, *CORNERS])
def test_the_forces_balance_and_the_work_adds_up(s: Setup):
    f, half = figures(s), math.radians(s.angle_deg) / 2
    rubs = s.friction * f.normal_n
    assert 2 * (f.normal_n * math.sin(half) + rubs * math.cos(half)) == pytest.approx(s.push_n)
    assert f.normal_n * math.cos(half) - rubs * math.sin(half) == pytest.approx(f.side_n)
    # Per unit of depth: what opens the crack and what rubs away is what was pushed in.
    assert f.opens == pytest.approx(2 * f.side_n * math.tan(half) / s.push_n)
    assert f.opens * s.push_n + 2 * rubs / math.cos(half) == pytest.approx(s.push_n)
    assert f.holds == (f.pull_n > 0) == (s.angle_deg < f.stick_deg)
    assert 0 < f.side_n <= f.smooth_side_n and 0 < f.opens <= 1 + 1e-12


@pytest.mark.parametrize("mu", [0.1, 0.4, 0.9])
def test_the_thinner_the_wedge_the_harder_it_is_to_pull_out(mu: float):
    pulls = [figures(replace(THIN, angle_deg=float(a), friction=mu)).pull_n for a in range(5, 61)]
    assert pulls == sorted(pulls, reverse=True)


def test_without_friction_nothing_is_lost_and_nothing_stays_in():
    f = figures(replace(THIN, friction=0.0))
    assert f.side_n == f.smooth_side_n
    assert f.opens == pytest.approx(1)
    assert not f.holds
    # The wood squeezes the wedge out with the whole push that drove it in.
    assert -f.pull_n == pytest.approx(THIN.push_n)


def test_the_page_s_angles_are_those_the_sources_have():
    assert THIN_DEG in TESTED
    assert MAUL_ANGLES[1] == MAUL_DEG
    assert DRY[0] < THIN.friction < DRY[1]


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"angle_deg": 4.0}, "5 to 60"),
        ({"angle_deg": math.nan}, "5 to 60"),
        ({"friction": 1.0}, "0 to 0.9"),
        ({"push_n": 0.0}, "500 to 10000"),
        ({"depth_mm": 81.0}, "10 to 80"),
    ],
)
def test_a_wedge_beyond_the_sliders_is_refused(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(THIN, **change)


def test_the_check_cases_hold():
    held = {r.key: r for r in results("wedge")}
    assert list(held) == ["length", "sticks", "balance", "pull", "gap", "work"]
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['length'].expected:.0f} {held['sticks'].expected:.1f}" == "11518 61.9"
    assert f"{held['balance'].expected:.0f} {held['pull'].expected:.0f}" == "3225 1817"
    assert f"{held['gap'].expected:.1f} {held['work'].expected:.3f}" == "25.2 0.385"


def test_the_steps_of_the_derived_cases_come_out_as_their_words_say():
    ten, maul = math.radians(10), math.radians(17.5)
    assert f"{math.sin(ten):.4f} {math.cos(ten):.4f}" == "0.1736 0.9848"
    assert f"{figures(Setup(angle_deg=20.0)).normal_n:.0f}" == "3524"
    lean = math.atan(0.4) - math.radians(7.5)
    assert f"{math.degrees(lean):.1f} {figures(THIN).side_n:.0f}" == "14.3 3564"
    assert f"{figures(THIN).side_n / math.cos(lean):.0f}" == "3678"
    rubs = 0.4 * figures(MAUL).normal_n
    assert f"{figures(MAUL).normal_n:.0f} {rubs:.0f} {1 / math.cos(maul):.3f}" == "2932 1173 1.049"
    assert f"{2 * rubs / math.cos(maul) / 4000:.3f}" == "0.615"
    assert f"{math.degrees(math.atan(0.6)):.2f}" == "30.96"


def test_a_kilonewton_is_about_the_weight_of_a_hundred_kilograms():
    assert round(1000 / 9.80665) == 102
