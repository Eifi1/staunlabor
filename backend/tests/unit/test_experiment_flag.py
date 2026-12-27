"""Why the flag flaps: every figure the page states, the two waves below the threshold and the growing one above it against the
equation itself, the pushes that sum up to the threshold, the refusals."""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flapping_flag as f

pytestmark = pytest.mark.unit

PAGE = f.Flag()


def at(**change: float | str) -> f.FlagFigures:
    return f.figures(replace(PAGE, **change))


def threshold(**change: float | str) -> str:
    return f"{at(**change).threshold_ms:.1f}"


def reduced(speed: float, mass: float, stiff: float, metres: float) -> float:
    """The papers' U* = U·L·√(m/D) back in m/s."""
    return speed * math.sqrt(stiff / mass) / metres


def test_the_paper_sheet_flaps_from_3_9_metres_a_second_and_the_wind_tunnel_s_only_from_6_7():
    assert threshold() == "3.9"
    assert at(wind_ms=3.8).grow == 0 < at(wind_ms=3.9).grow
    # Raynaud and Mulleners: U* = 16.4 at the onset; their 7.5 m/s are U* = 18.3.
    measured = reduced(16.4, 0.08, 3.4e-4, 0.16)
    assert f"{measured:.1f} {16.4 * 7.5 / 18.3:.1f} {measured / at().threshold_ms:.1f}" == "6.7 6.7 1.7"
    # So 7.5 m/s are just above the wind tunnel's threshold and far above the model's.
    assert f"{7.5 / measured:.2f} {7.5 / at().threshold_ms:.1f}" == "1.12 1.9"


def test_a_longer_flag_flaps_in_a_lighter_wind():
    assert [threshold(length_cm=cm) for cm in (10.0, 16.0, 29.7, 40.0)] == ["7.2", "3.9", "1.8", "1.3"]


def test_a_heavier_sheet_as_stiff_flaps_sooner_but_never_below_2_9():
    assert [threshold(mass_g=g) for g in (40.0, 80.0, 160.0, 400.0)] == ["4.7", "3.9", "3.4", "3.1"]
    k = 2 * math.pi / 0.16
    assert f"{math.sqrt(3.4e-4 * k**3 / (2 * f.AIR)):.1f}" == "2.9"


def test_cotton_hardly_resists_and_the_films_do():
    sheets = {name: threshold(sheet=name, mass_g=mass) for name, (_, mass) in f.SHEETS.items()}
    assert sheets == {"paper": "3.9", "film": "4.2", "thick": "9.7", "cotton": "0.6"}
    assert f"{f.SHEETS['paper'][0] / f.SHEETS['cotton'][0]:.0f}" == "35"


def test_at_5_metres_a_second_the_bulge_runs_doubles_and_beats():
    shown = at()
    assert f"{shown.wave_ms:.1f} {shown.beat_hz:.1f} {1000 * math.log(2) / shown.grow:.0f}" == "2.2 13.5 11"
    assert f"{at(wind_ms=10.0).beat_hz / shown.beat_hz:.3f}" == "2.000"
    assert f"{shown.wave_ms / 5:.2f}" == "0.43"
    # From a hundredth of the length to where the drawing stops it.
    assert f"{1000 * math.acosh(f.TOP / f.START) / shown.grow:.0f}" == "52"
    assert f.bulge(shown, 0.0) == f.START
    assert f.bulge(shown, 0.0519) < f.TOP == f.bulge(shown, 0.0521) == f.bulge(shown, 1e6)


def test_the_two_pushes_leave_a_way_out_at_3_and_none_at_5_metres_a_second():
    assert f"{at(wind_ms=3.0).least:.2f} {at().least:.2f}" == "0.59 1.65"
    for wind in (3.0, 5.0):
        flag = replace(PAGE, wind_ms=wind)
        sums = [sum(f.push(flag, n / 1000)) for n in range(1001)]
        assert min(sums) == pytest.approx(f.figures(flag).least, rel=1e-5)
        assert sums.index(min(sums)) == pytest.approx(1000 * at().wave_ms / 5, abs=1)
        # Standing still, and running as fast as the wind, one push stands alone.
        assert f.push(flag, 0)[1] == 0 == f.push(flag, 1)[0]


def test_the_measured_flags_differ_from_the_model_both_ways():
    # Eloy and others' shorter film, M* = 0.74: it starts at little more than half the model's wind.
    metres = 0.74 * 0.14 / f.AIR
    k = 2 * math.pi / metres
    model = k * math.sqrt(0.48e-3 * (1 / 0.14 + k / (2 * f.AIR)))
    assert f"{100 * metres:.1f} {reduced(8.1, 0.14, 0.48e-3, metres):.1f} {model:.1f}" == "8.6 5.5 9.8"
    # The longer one, M* = 1.94.
    assert f"{at(sheet='film', mass_g=140.0, length_cm=22.6).threshold_ms:.1f}" == "2.6"
    assert f"{reduced(10.9, 0.14, 0.48e-3, 0.226):.1f}" == "2.8"
    # The paper's beat at 7.5 m/s.
    assert f"{at(wind_ms=7.5).beat_hz:.0f} {0.53 * 7.5 / 0.16:.0f}" == "20 25"


@pytest.mark.parametrize("wind", [0.0, 1.0, 3.0, 3.8, 3.9, 5.0, 20.0])
@pytest.mark.parametrize(
    ("sheet", "mass", "length"), [("paper", 80.0, 16.0), ("cotton", 138.0, 40.0), ("thick", 40.0, 10.0)]
)
def test_both_frequencies_solve_the_equation(wind: float, sheet: str, mass: float, length: float):
    shown = at(wind_ms=wind, sheet=sheet, mass_g=mass, length_cm=length)
    k, stiff, m = 2 * math.pi / (length / 100), f.SHEETS[sheet][0], mass / 1000
    split = complex(shown.sway, shown.grow)
    for omega in (2 * math.pi * shown.beat_hz + split, 2 * math.pi * shown.beat_hz - split):
        left = m * omega**2 + 2 * f.AIR / k * (omega - wind * k) ** 2 - stiff * k**4
        assert abs(left) < 1e-8 * (stiff * k**4 + m * abs(omega) ** 2)
    # The bulge is the sum of the two waves, seen at the mean of their speeds.
    for t in (0.0, 0.001, 0.01):
        both = f.START * (cmath.exp(-1j * split * t) + cmath.exp(1j * split * t)).real / 2
        assert f.bulge(shown, t) == pytest.approx(min(f.TOP, both), abs=1e-12)


def test_in_still_air_nothing_runs_or_grows():
    shown = at(wind_ms=0.0)
    assert (shown.wave_ms, shown.beat_hz, shown.grow, shown.least) == (0, 0, 0, 0)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"wind_ms": 20.1}, "0 to 20 m/s"),
        ({"wind_ms": -0.1}, "0 to 20 m/s"),
        ({"length_cm": 9.9}, "10 to 40 cm"),
        ({"mass_g": 401.0}, "40 to 400 g"),
        ({"mass_g": math.nan}, "40 to 400 g"),
        ({"sheet": "silk"}, "paper, film"),
    ],
)
def test_it_refuses_what_the_sliders_cannot_set(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        at(**change)


def test_it_refuses_a_time_before_the_start_and_a_bulge_faster_than_the_wind():
    with pytest.raises(ValueError, match="first bulge"):
        f.bulge(at(), -1.0)
    with pytest.raises(ValueError, match="wind's own speed"):
        f.push(PAGE, 1.1)


def test_the_checks_hold():
    rows = {row.key: row for row in results("flag")}
    assert set(rows) == {"threshold", "film", "film_beat", "paper_beat", "least", "grown"}
    assert all(row.deviation <= row.tolerance for row in rows.values())
    said = {key: f"{row.expected:.2f} {row.measured:.2f}" for key, row in rows.items()}
    assert said == {
        "threshold": "3.89 3.89",
        "film": "2.82 2.64",
        "film_beat": "4.93 4.73",
        "paper_beat": "24.84 20.30",
        "least": "0.59 0.59",
        "grown": "3.21 3.21",
    }
