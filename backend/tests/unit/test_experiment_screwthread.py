"""The screw's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the torques are held to a block
pushed up and down a ramp, its forces balanced one by one.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import screw_thread as screw
from staunlabor.domain.experiments import screwthread_figures as figures

PAGE = screw.Setup()
F = figures(PAGE)

#: From the sources: what 60 dentists reached with a driver in the fingers, N·cm (Singh et al. 2023: 33.6 in the text, 33.728 in its table);
#: how much lower the loosening torque typically is (Eccles 2010), %; the frictions left while the joint slides (Sakai 2001, told there);
#: the range of friction coefficients in NASA's manual, and its more realistic factor K for steel on steel.
FINGERS_NCM, TYPICAL_LOWER, SLIDING, RANGE, STEEL_K = (33.6, 33.728), (15, 20), (0.00, 0.02), (0.04, 1.10), 0.15


def test_finger_tight_an_m6_presses_with_the_weight_of_thirty_kilograms() -> None:
    assert f"{F.clamp_n:.0f}" == "294" and f"{F.clamp_kg:.0f}" == "30"
    assert {f"{ncm / 100:.2f}" for ncm in FINGERS_NCM} == {"0.34"}
    # A person's weight takes about a newton metre, three times as much.
    assert f"{figures(replace(PAGE, torque_nm=1.0)).clamp_kg:.0f}" == "86"
    # Twice the torque, twice the force.
    assert figures(replace(PAGE, torque_nm=0.7)).clamp_n == pytest.approx(2 * F.clamp_n, rel=1e-12)


def test_the_unrolled_thread_is_seventeen_millimetres_long_and_one_high() -> None:
    assert f"{F.round_mm:.1f}" == "16.8" and F.lead_mm == 1.0
    assert f"{F.ramp_deg:.1f}" == "3.4" and f"{F.friction_deg:.1f}" == "9.8"
    assert f"{F.least_friction:.2f}" == "0.05"
    every = [figures(replace(PAGE, size=size)).ramp_deg for size in screw.PITCH_MM]
    assert f"{max(every):.1f}" == "3.6" and f"{min(every):.1f}" == "2.9"


def test_friction_takes_most_of_the_torque_and_a_seventh_climbs_the_ramp() -> None:
    assert f"{100 * F.share:.0f}" == "13"
    assert f"{100 * (F.thread_nm + F.head_nm) / PAGE.torque_nm:.0f}" == "87"
    smooth = figures(replace(PAGE, friction=0.0))
    assert f"{smooth.clamp_n:.0f}" == "2199" and f"{smooth.clamp_kg:.0f}" == "224"
    assert smooth.share == pytest.approx(1, rel=1e-12) and smooth.loosen_nm == pytest.approx(-0.35, rel=1e-12)


def test_loosening_takes_less_than_tightening_the_more_so_the_less_friction() -> None:
    assert f"{F.loosen_nm:.3f}" == "0.254"
    assert f"{100 * (1 - F.loosen_nm / PAGE.torque_nm):.0f}" == "28"
    lower = [1 - figures(replace(PAGE, friction=mu)).loosen_nm / PAGE.torque_nm for mu in (0.1, 0.15, 0.2, 0.3)]
    assert lower == sorted(lower, reverse=True)
    assert 100 * lower[-1] < TYPICAL_LOWER[1] < 100 * lower[1]


def test_what_holds_is_six_times_what_turns_back() -> None:
    assert f"{F.thread_holds_nm + F.head_holds_nm:.3f}" == "0.300" and f"{F.ramp_nm:.3f}" == "0.047"
    assert f"{(F.thread_holds_nm + F.head_holds_nm) / F.ramp_nm:.1f}" == "6.4"
    assert F.loosen_nm == pytest.approx(F.thread_holds_nm + F.head_holds_nm - F.ramp_nm, rel=1e-12)


def test_with_a_head_on_balls_two_threads_hold_and_three_turn_back() -> None:
    bare = [figures(replace(PAGE, starts=n, head="rolls")) for n in range(1, 9)]
    assert [f.loosen_nm > 0 for f in bare] == [True, True] + 6 * [False]
    assert f"{bare[2].ramp_deg:.1f}" == "10.1"
    rubbing = [figures(replace(PAGE, starts=n)).loosen_nm > 0 for n in range(1, 9)]
    assert rubbing == 6 * [True] + 2 * [False]


def test_the_thread_alone_holds_just_where_the_ramp_is_less_steep_than_friction_holds() -> None:
    for size in screw.PITCH_MM:
        for starts in range(1, 9):
            for hundredths in range(31):
                f = figures(screw.Setup(size, starts, hundredths / 100, head="rolls"))
                assert (f.loosen_nm > 0) == (f.ramp_deg < f.friction_deg) == (hundredths / 100 > f.least_friction)


def test_a_joint_that_slides_lets_every_screw_turn_back() -> None:
    f = figures(replace(PAGE, joint="slides"))
    assert f.friction_deg == 0 and f.clamp_n == F.clamp_n
    assert f"{f.loosen_nm:.3f}" == "-0.047" and f.loosen_nm == pytest.approx(-f.ramp_nm, rel=1e-12)
    # At the friction Sakai gives as the most, the ramp still wins, by little.
    for size, pitch in screw.PITCH_MM.items():
        middle = size - 3 * math.sqrt(3) / 8 * pitch
        ramp = math.atan(pitch / (math.pi * middle))
        held = middle / 2 * math.tan(math.atan(SLIDING[1] / math.cos(math.pi / 6)) - ramp) + 0.625 * SLIDING[1] * size
        assert held < 0


def test_half_the_work_is_not_quite_the_edge_of_self_locking() -> None:
    # Wikipedia's "Screw mechanism" says a screw locks if and only if its efficiency is below 50 %: at the edge it is a little less.
    edge = figures(replace(PAGE, starts=3, head="rolls", friction=figures(replace(PAGE, starts=3)).least_friction))
    assert edge.loosen_nm == pytest.approx(0, abs=1e-12)
    assert f"{100 * edge.share:.1f}" == "48.4"


def test_the_sources_ranges_hold_the_page_s_friction() -> None:
    assert RANGE[0] < PAGE.friction < RANGE[1]
    factor = 1 / (1000 * figures(replace(PAGE, torque_nm=1.0)).clamp_n) * 1e6 / PAGE.size
    assert f"{factor:.2f}" == "0.20" and factor > STEEL_K


@pytest.mark.parametrize("size", [4, 6, 8, 12])
@pytest.mark.parametrize("starts", [1, 3, 8])
@pytest.mark.parametrize("friction", [0.0, 0.1, 0.3])
@pytest.mark.parametrize("head", ["rubs", "rolls"])
def test_the_torques_are_those_of_a_block_on_a_ramp(size: int, starts: int, friction: float, head: screw.Head) -> None:
    setup = screw.Setup(size, starts, friction, 0.5, head)
    f = figures(setup)
    ramp = math.radians(f.ramp_deg)
    arm = f.round_mm / (2 * math.pi) / 1000
    under = 0.625 * friction * size / 1000 * f.clamp_n if head == "rubs" else 0.0

    def push(way: int) -> float:
        """The level push that moves the block up (1) or down (-1); friction, stronger by the lean of the flanks, against the way."""
        mu = way * friction / math.cos(math.pi / 6)
        normal = f.clamp_n / (math.cos(ramp) - mu * math.sin(ramp))
        level = normal * (math.sin(ramp) + mu * math.cos(ramp))
        assert normal * math.cos(ramp) - mu * normal * math.sin(ramp) == pytest.approx(f.clamp_n, rel=1e-12)
        return level

    assert push(1) * arm + under == pytest.approx(0.5, rel=1e-9)
    assert -push(-1) * arm + under == pytest.approx(f.loosen_nm, rel=1e-9, abs=1e-12)
    assert f.ramp_nm == pytest.approx(f.clamp_n * f.lead_mm / 1000 / (2 * math.pi), rel=1e-12)
    assert f.ramp_nm + f.thread_nm + f.head_nm == pytest.approx(0.5, rel=1e-12)
    assert f.head_nm == pytest.approx(under, rel=1e-12)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"size": 5}, "M4, M6, M8 or M12"),
        ({"starts": 0}, "1 to 8 threads"),
        ({"starts": 1.5}, "1 to 8 threads"),
        ({"head": "floats"}, "rubs or rolls"),
        ({"joint": "breaks"}, "still or slides"),
        ({"friction": 0.31}, "0 to 0.3"),
        ({"friction": math.nan}, "0 to 0.3"),
        ({"torque_nm": 0.0}, "0.05 to 1 N·m"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict[str, float | str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_page_s_checks_hold() -> None:
    found = {r.key: r for r in results("screwthread")}
    assert list(found) == ["slope", "smooth", "rule", "tenth", "three", "loosen"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    digits = {"slope": 2, "smooth": 0, "rule": 0, "tenth": 3, "three": 4, "loosen": 4}
    shown = {key: f"{r.measured:.{digits[key]}f}" for key, r in found.items()}
    assert shown == {
        "slope": "3.17",
        "smooth": "2199",
        "rule": "633",
        "tenth": "0.097",
        "three": "0.1546",
        "loosen": "0.2537",
    }
    assert f"{found['rule'].expected:.0f}" == "625"
    assert [r.key for r in found.values() if r.derived] == ["three", "loosen"]
