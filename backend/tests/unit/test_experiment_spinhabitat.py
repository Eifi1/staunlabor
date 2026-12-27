"""Weight made by turning: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the page's ring of 10 m at 9.5 turns a minute, the Earth's weight
at the floor and 17.5 % less at the head; a ball let go from 1.5 m, 65 cm behind the feet after 0.62 s, whatever the
turning; 24 cm in a ring of 56 m, 12 cm in one of 224 m; the rings that give the Earth's weight at 1, 2, 3, 4 and 6 turns
a minute; the five proposals; the ball that hangs still; the straight line against the two forces of the turning ring,
stepped; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rotating_habitat as habitat
from staunlabor.domain.experiments import spinhabitat_figures

pytestmark = pytest.mark.unit

PAGE = habitat.Setup()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/spinhabitat"


def _offset(s: habitat.Setup) -> float:
    landed = spinhabitat_figures(s).offset_m
    assert landed is not None
    return landed


def test_the_page_s_ring_of_10_m_gives_the_earth_s_weight_at_9_5_turns_a_minute():
    assert (PAGE.radius_m, PAGE.rpm, PAGE.height_m, PAGE.throw) == (10.0, 9.5, 1.5, "drop")
    f = spinhabitat_figures(PAGE)
    assert f"{f.feet_g:.2f}" == "1.01" and f"{f.head_g:.2f}" == "0.83"
    assert f"{100 * f.head_less:.1f}" == "17.5"
    assert f"{f.rim_m_s:.1f}" == "9.9" and f"{f.hand_m_s:.1f}" == "8.5"
    assert f"{f.one_g_rpm:.1f}" == "9.5"
    # A person of 1.75 m, as the page says.
    assert habitat.PERSON_M == 1.75


def test_a_ball_let_go_lands_65_cm_against_the_turning_after_0_62_s():
    f = spinhabitat_figures(PAGE)
    assert f.lands_s is not None and f"{f.lands_s:.2f}" == "0.62"
    assert f"{100 * _offset(PAGE):.0f}" == "-65"
    assert f.drop_m == pytest.approx(-_offset(PAGE), rel=1e-12)


@pytest.mark.parametrize("radius", [8.0, 10.0, 56.0, 224.0, 1000.0])
def test_how_far_behind_it_lands_does_not_depend_on_the_turning(radius: float):
    offsets = [_offset(replace(PAGE, radius_m=radius, rpm=rpm)) for rpm in (0.5, 2.0, 9.5, 15.0)]
    assert offsets == pytest.approx([-habitat.drop_offset_m(radius, 1.5)] * 4, rel=1e-9)
    # Only the time does: twice the turning, half the time.
    slow, fast = (spinhabitat_figures(replace(PAGE, radius_m=radius, rpm=rpm)).lands_s for rpm in (2.0, 4.0))
    assert slow is not None and fast is not None and slow == pytest.approx(2 * fast, rel=1e-12)


def test_only_a_larger_ring_brings_the_ball_nearer_four_times_as_large_about_half_as_far():
    behind = {r: habitat.drop_offset_m(r, 1.5) for r in (8.0, 10.0, 25.0, 56.0, 99.0, 224.0, 1000.0)}
    assert {r: f"{100 * d:.0f}" for r, d in behind.items()} == {
        8.0: "76",
        10.0: "65",
        25.0: "37",
        56.0: "24",
        99.0: "18",
        224.0: "12",
        1000.0: "5",
    }
    assert behind[56.0] / behind[224.0] == pytest.approx(2, rel=0.03)
    assert list(behind.values()) == sorted(behind.values(), reverse=True)


def test_the_ring_that_gives_the_earth_s_weight_grows_as_the_turning_slows():
    rings = {n: spinhabitat_figures(replace(PAGE, rpm=float(n))).one_g_radius_m for n in (1, 2, 3, 4, 6)}
    assert {n: f"{r:.0f}" for n, r in rings.items()} == {1: "894", 2: "224", 3: "99", 4: "56", 6: "25"}
    # Half the turning, four times the ring.
    assert rings[2] == pytest.approx(4 * rings[4], rel=1e-12)
    # Set to it, the ring does give it.
    turns = spinhabitat_figures(PAGE).one_g_rpm
    assert spinhabitat_figures(replace(PAGE, rpm=turns)).feet_g == pytest.approx(1, rel=1e-12)
    # Every ring of the page can be set so.
    assert all(
        habitat.RPM[0] < spinhabitat_figures(replace(PAGE, radius_m=r)).one_g_rpm < habitat.RPM[1]
        for r in habitat.RADIUS_M
    )


def test_five_proposals_allow_between_3_and_6_turns_a_minute():
    # Hall's SpinCalc: whose, the year, the most turns a minute.
    proposals = (
        ("Hill and Schnitzer", 1962, 4),
        ("Gilruth", 1969, 6),
        ("Gordon and Gervais", 1969, 6),
        ("Stone", 1973, 6),
        ("Cramer", 1985, 3),
    )
    assert tuple(most for _, _, most in proposals) == habitat.PROPOSALS_RPM
    years = [year for _, year, _ in proposals]
    words = json.loads((WORDS / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["spinhabitat"]
    assert f"Fünf Vorschläge von {min(years)} bis {max(years)}" in words["model"]["proposals"].replace("\u00a0", " ")
    assert sorted(habitat.PROPOSALS_RPM) == [3, 4, 6, 6, 6]
    allowed = {n: spinhabitat_figures(replace(PAGE, rpm=n)).allowed_by for n in (3.0, 3.1, 4.0, 4.1, 6.0, 6.1, 9.5)}
    assert allowed == {3.0: 5, 3.1: 4, 4.0: 4, 4.1: 3, 6.0: 3, 6.1: 0, 9.5: 0}


def test_the_head_is_lighter_by_its_height_over_the_radius():
    less = {r: spinhabitat_figures(replace(PAGE, radius_m=r)).head_less for r in (8.0, 56.0, 224.0)}
    assert less == pytest.approx({r: 1.75 / r for r in less}, rel=1e-12)
    assert f"{100 * less[56.0]:.0f}" == "3" and f"{100 * less[224.0]:.1f}" == "0.8"


def test_thrown_back_as_fast_as_the_hand_goes_round_the_ball_hangs_still_and_never_lands():
    hand = spinhabitat_figures(PAGE).hand_m_s
    still = replace(PAGE, throw="against", speed_m_s=hand)
    f = spinhabitat_figures(still)
    assert f.lands_s is None and f.offset_m is None and f.still
    assert habitat.velocity(still) == (0.0, 0.0)
    assert habitat.outside(still, 5.0) == (0.0, 1.5)
    # In the ring it goes round, once a turn, always as high above the floor.
    x, y = habitat.riding(still, 60 / PAGE.rpm / 2)
    assert (x, y) == (pytest.approx(0, abs=1e-12), pytest.approx(2 * 10 - 1.5, rel=1e-12))
    # A little slower or faster, it lands all the same.
    assert spinhabitat_figures(replace(still, speed_m_s=hand - 0.1)).lands_s is not None
    assert spinhabitat_figures(replace(still, speed_m_s=hand + 0.1)).lands_s is not None


@pytest.mark.parametrize(("radius", "height", "speed"), [(400.0, 5.0, 20.5), (300.0, 5.0, 15.3), (100.0, 5.0, 5.0)])
def test_thrown_back_almost_as_fast_it_drifts_and_lands_after_more_than_five_minutes(radius, height, speed):
    s = habitat.Setup(radius, 0.5, height, "against", speed)
    f = spinhabitat_figures(s)
    assert habitat.LONGEST_S == 300 and f.lands_s is None and not f.still
    drift = abs(f.hand_m_s - speed)
    assert 0 < drift < 0.2
    # Above the floor after five minutes, and on it when the straight line has got there.
    x, y = habitat.outside(s, 300.0)
    assert math.hypot(x, radius - y) < radius
    lands = math.sqrt(radius**2 - (radius - height) ** 2) / drift
    assert lands > 300
    x, y = habitat.outside(s, lands)
    assert math.hypot(x, radius - y) == pytest.approx(radius, rel=1e-12)


def test_thrown_with_the_turning_it_lands_ahead_against_it_behind_and_up_near_the_feet():
    where = {throw: _offset(replace(PAGE, throw=throw)) for throw in ("up", "with", "against")}
    assert f"{100 * where['up']:.0f}" == "4"
    assert f"{where['with']:.2f}" == "0.97" and f"{where['against']:.2f}" == "-4.06"


def _stepped(s: habitat.Setup, seconds: float, steps: int = 4000) -> tuple[float, float]:
    """The ball in the turning ring, from the feet, under ``Ω²ρ`` outward and ``−2Ω × v``, by the midpoint rule."""
    w = habitat.rate(s.rpm)
    x, y = 0.0, s.height_m - s.radius_m
    out_x, out_y = habitat.velocity(s)
    vx, vy = out_x + w * y, out_y - w * x
    dt = seconds / steps
    for _ in range(steps):
        ax, ay = w * w * x + 2 * w * vy, w * w * y - 2 * w * vx
        mx, my, mvx, mvy = x + vx * dt / 2, y + vy * dt / 2, vx + ax * dt / 2, vy + ay * dt / 2
        ax, ay = w * w * mx + 2 * w * mvy, w * w * my - 2 * w * mvx
        x, y, vx, vy = x + mvx * dt, y + mvy * dt, vx + ax * dt, vy + ay * dt
    return x, y + s.radius_m


@pytest.mark.parametrize("throw", habitat.THROWS)
def test_the_straight_line_turned_back_is_the_path_the_two_forces_draw(throw: habitat.Throw):
    s = replace(PAGE, throw=throw)
    lands = spinhabitat_figures(s).lands_s
    assert lands is not None
    assert habitat.riding(s, lands) == pytest.approx(_stepped(s, lands), abs=1e-5)
    # It lands on the floor, and was above it all the way.
    x, y = habitat.outside(s, lands)
    assert math.hypot(x, s.radius_m - y) == pytest.approx(s.radius_m, rel=1e-12)
    assert all(
        math.hypot(a, s.radius_m - b) < s.radius_m for a, b in (habitat.outside(s, lands * k / 9) for k in range(9))
    )


def test_a_ball_let_go_never_falls_behind_by_half_the_ring_so_the_shorter_way_is_the_true_one():
    smallest, highest = habitat.RADIUS_M[0], habitat.HEIGHT_M[1]
    behind = habitat.drop_offset_m(smallest, highest)
    assert behind < math.pi * smallest
    assert _offset(replace(PAGE, radius_m=smallest, height_m=highest)) == pytest.approx(-behind, rel=1e-12)


def test_it_refuses_what_the_page_cannot_set():
    for change, words in (
        ({"radius_m": 7.9}, "radius, m, must be 8 to 1000"),
        ({"radius_m": math.nan}, "radius"),
        ({"rpm": 0.4}, "turns a minute must be 0.5 to 15"),
        ({"height_m": 5.1}, "hand's height, m, must be 0.5 to 5"),
        ({"speed_m_s": -0.1}, "speed, m/s, must be 0 to 25"),
        ({"throw": "down"}, "let go or thrown"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_checks_agree_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("spinhabitat")}
    assert list(by_key) == ["four_turns", "two_turns", "wheel", "hopping", "forces", "head"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert f"{by_key['four_turns'].measured:.3f}" == "1.002"
    assert f"{by_key['two_turns'].measured:.1f}" == "223.6"
    # Von Braun's wheel: 0.38 of the Earth's weight, not the third its accounts give.
    assert f"{by_key['wheel'].measured:.2f}" == "3.75"
    assert f"{by_key['wheel'].measured / habitat.G0:.2f}" == "0.38"
    # Ten falls: 0.154 of a revolution, between a sixth and a seventh.
    assert f"{by_key['hopping'].measured:.3f}" == "0.154" and 1 / 7 < by_key["hopping"].measured < 1 / 6
    assert f"{by_key['forces'].measured:.2f}" == "-4.06"
    assert f"{by_key['head'].measured:.1f}" == "17.5"
