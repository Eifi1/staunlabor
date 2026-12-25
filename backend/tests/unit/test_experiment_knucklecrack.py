"""The cracking joint's engine against the physics and the measurements its page states.

Every figure in the page's sentences is asserted here: the pull that tears the fluid and the pressures on the way, the wide
and the narrow joint, the opening, the bubble's room and how long it lasts, the silent second pull, the paper's own load, and
the cameras' pictures against the ten milliseconds the crack takes; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import knuckle_crack as engine
from staunlabor.domain.experiments import knuckle_figures

pytestmark = pytest.mark.unit

PAGE = engine.Joint()


def _at(**change: float) -> engine.KnuckleFigures:
    return knuckle_figures(engine.Joint(**change))


def test_the_fluid_is_under_tension_from_14_5_n_and_tears_at_80_n():
    f = _at()
    assert f"{f.needed_n:.1f} {f.tension_n:.1f}" == "80.2 14.5"
    assert f.state == "rest" and f.centre_pa == engine.AIR_PA
    assert _at(pull_n=10).state == "sticks" and (_at(pull_n=10).centre_pa or 0) > 0
    pulled = _at(pull_n=40)
    assert pulled.state == "tension" and f"{(pulled.centre_pa or 0) / 1000:.0f}" == "-179"
    assert _at(pull_n=80).state == "tension" and _at(pull_n=81).state == "cracks"
    assert engine.TEAR_PA == -460_000 and engine.SHARE == 0.15


def test_the_wider_the_joint_at_rest_the_harder_the_pull_without_a_sharp_limit():
    pulls = [_at(gap_mm=gap).needed_n for gap in (0.3, 0.93, 1.4, 2.0)]
    assert pulls == sorted(pulls)
    assert [f"{n:.0f}" for n in pulls] == ["41", "80", "95", "107"]
    assert max(pulls) < engine.PULL_N[1]


def test_the_middle_has_the_lowest_pressure_and_the_edge_the_airs():
    drops = [engine.drop_pa(80, 0.93, k * engine.EDGE_RAD / 10) for k in range(11)]
    assert drops == sorted(drops, reverse=True)
    assert drops[-1] == pytest.approx(0, abs=1e-6)


def test_it_opens_by_0_96_mm_from_0_93_to_1_89():
    before, after = 0.93, 1.89
    assert after - before == pytest.approx(engine.JUMP_MM)
    f = _at(pull_n=100)
    assert f.state == "cracks" and f.gap_mm == pytest.approx(after) and f.gas_mm == PAGE.bubble_mm
    assert f.centre_pa is None


def test_the_opened_space_makes_a_ball_of_2_5_mm():
    volume = math.pi * (engine.HEAD_MM * math.sin(engine.EDGE_RAD)) ** 2 * engine.JUMP_MM
    assert f"{volume:.1f}" == "62.5"
    assert f"{math.cbrt(3 * volume / (4 * math.pi)):.1f}" == "2.5" == f"{PAGE.bubble_mm}"


def test_the_bubble_is_gone_after_13_minutes_or_21_if_three_tenths_are_dissolved_already():
    assert f"{_at().life_min:.1f}" == "12.8"
    assert f"{_at(dissolved=0.3).life_min:.0f}" == "21"
    assert _at(bubble_mm=1.25).life_min == pytest.approx(_at().life_min / 4)
    # The sliders' far corner lasts longer than the waiting slider goes.
    assert _at(bubble_mm=3, dissolved=0.6).life_min > engine.MINUTES[1]
    assert f"{_at(minutes=10).gas_mm:.1f}" == "0.8"


def test_the_radius_left_follows_the_epstein_plesset_equation():
    for minutes in (0.01, 1, 5, 10, 12.5):
        h = 1e-5
        left = [engine.left_mm(2.5, 0, minutes + d) for d in (-h, 0, h)]
        rate = (left[2] - left[0]) / (2 * h * 60)
        t = minutes * 60
        d = engine.DIFFUSION_MM2_S
        assert rate == pytest.approx(-0.83 * d * (1 / left[1] + 1 / math.sqrt(math.pi * d * t)), rel=1e-4)
    assert engine.left_mm(2.5, 0, 0) == 2.5
    assert engine.left_mm(2.5, 0, 13) == 0


def test_with_gas_left_the_joint_opens_without_a_crack_to_the_same_width():
    again = [_at(minutes=0, pull_n=n) for n in (0, 40, 80.3, 120)]
    assert [f.state for f in again] == ["gas", "opens", "opens", "opens"]
    assert [f.centre_pa for f in again] == [None] * 4
    assert again[0].gap_mm == 0.93 and 0.93 < again[1].gap_mm < 1.89
    assert again[2].gap_mm == again[3].gap_mm == pytest.approx(1.89)
    assert _at(minutes=10, pull_n=100).state == "opens"
    assert _at(minutes=20, pull_n=100).state == "cracks"


def test_the_papers_load_of_13_n_puts_the_fluid_far_below_naught():
    f = _at(pull_n=13 / engine.SHARE, gap_mm=1.6)
    assert f"{(f.centre_pa or 0) / 1000:.0f}" == "-388"
    # Their eq. 6: p(0) − 6500 Pa + 2S/R₀ with S = 46.7 mN/m and R₀ = 200 µm.
    assert (f.centre_pa or 0) - 6500 + 2 * 0.0467 / 2e-4 < 0


def test_the_cameras_pictures_against_the_cracks_ten_milliseconds():
    # MRI at 3.2 pictures a second, X-rays at 120, ultrasound every 4.3 ms, and the 1200 a second that would be needed.
    crack = 10
    mri, xray, ultrasound, needed = 1000 / 3.2, 1000 / 120, 4.3, 1000 / 1200
    assert mri == pytest.approx(310, rel=0.01) and f"{xray:.1f}" == "8.3" and f"{needed:.1f}" == "0.8"
    assert f"{mri / crack:.0f}" == "31"
    assert needed < ultrasound < xray < crack < mri
    # The ultrasound of 2014 took 15,000 pictures a second (Jones et al., as Evans 2022 reports it), fast enough by far; the
    # flash of the 2016 one came between its first and second picture after the audible crack.
    fastest = 1000 / 15_000
    assert f"{fastest:.2f}" == "0.07" and fastest < needed
    assert f"{2 * ultrasound:.1f}" == "8.6"


@pytest.mark.parametrize(
    ("change", "match"),
    [
        ({"pull_n": -1}, "0 to 120 N"),
        ({"pull_n": math.nan}, "0 to 120 N"),
        ({"gap_mm": 0.1}, "0.3 to 2 mm"),
        ({"bubble_mm": 4}, "0.5 to 3 mm"),
        ({"dissolved": 1}, "0 to 60 %"),
        ({"minutes": 61}, "0 to 60 minutes"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(change: dict[str, float], match: str):
    with pytest.raises(ValueError, match=match):
        engine.Joint(**change)


def test_the_checks_hold():
    found = results("knucklecrack")
    assert [r.key for r in found] == ["centre", "load", "jump", "room", "wait", "half"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
