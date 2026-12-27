"""The warm water that sloshes back: the engine against what its page states.

Every figure in the page's sentences is asserted here: the echo's 261 and 88 days;
the clockwork of 3.5 years, 2 °C high; the page's weather with gaps of 2.2 to 7.5
years, 3.6 on average; the sea without an echo, stuck at 1.7 °C or tipped by chance
every 25 years; a wider and a narrower ocean; the source's own numbers, and how the
real Pacific differs; the generator's draws; and the refusals.
"""

from __future__ import annotations

import math
from dataclasses import replace
from statistics import fmean, pstdev

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import elnino_figures
from staunlabor.domain.experiments import enso_oscillator as e

pytestmark = pytest.mark.unit

PAGE = e.Sea()
A_YEAR = 12 * e.STEPS
#: Boutle, Taylor and Römer 2006: 29 events since 1899, one every 3.7 years; a spread of 5 °C a year.
OBSERVED_YEARS = 3.7
#: Wikipedia, "El Niño–Southern Oscillation": "irregular intervals of two to seven years"; "Close to half of all years
#: are within neutral periods."
NEUTRAL_REAL = 0.5


def sea(**changes: float) -> e.Sea:
    return replace(PAGE, **changes)


def counted(s: e.Sea) -> list[float]:
    return e.course(s)[e.SETTLE_YEARS * A_YEAR :]


def test_the_echo_is_away_for_349_days():
    way = PAGE.shore_km * 1000 / 86400
    assert f"{way / e.ROSSBY_M_S:.0f}" == "261" and f"{way / e.KELVIN_M_S:.0f}" == "88"
    assert f"{elnino_figures(PAGE).delay_days:.1f}" == "348.7"
    assert abs(e.KELVIN_M_S / e.ROSSBY_M_S - 3) < 0.03
    assert PAGE.shore_km == 10600
    # With the source's growth the echo's time without a unit is its δ = 3.
    assert e.GROWTH * elnino_figures(PAGE).delay_days / e.DAYS == pytest.approx(3, abs=0.005)


def test_without_weather_it_swings_like_clockwork_every_three_and_a_half_years_two_degrees_high():
    f = elnino_figures(sea(weather=0.0))
    assert f.mean_years and f.shortest_years and f.longest_years
    assert f"{f.mean_years:.2f}" == "3.55" and f"{f.longest_years - f.shortest_years:.2f}" == "0.00"
    # The page gives one digit.
    assert f"{f.mean_years:.1f}" == "3.5"
    assert f"{f.highest_c:.1f}" == "2.0" and f.lowest_c == pytest.approx(-f.highest_c, abs=1e-6)
    # Much longer than the echo.
    assert f.mean_years > 3 * f.delay_days / e.DAYS


def test_with_weather_the_gaps_are_irregular_and_nearly_all_of_two_to_seven_years():
    f = elnino_figures(PAGE)
    assert f.mean_years and f.usual_percent
    assert f"{f.shortest_years:.1f}" == "2.2" and f"{f.longest_years:.1f}" == "7.5"
    assert f"{f.mean_years:.1f}" == "3.6" and f"{f.mean_years:.2f}" == "3.62"
    assert f.mean_years == pytest.approx(OBSERVED_YEARS, rel=0.05)
    assert f"{f.usual_percent:.0f}" == "99" and sum(f.by_year) == f.gaps
    # Not this one weather's luck: others do nearly the same.
    for seed in range(1, 6):
        other = elnino_figures(sea(seed=seed))
        assert other.mean_years and other.usual_percent
        assert 3.5 < other.mean_years < 3.7 and other.usual_percent > 95


def test_without_an_echo_nothing_turns_it_but_chance():
    still = elnino_figures(sea(echo=0.0, weather=0.0))
    assert still.gaps == 0 and still.mean_years is None and still.usual_percent is None
    assert f"{still.highest_c:.1f}" == "1.7" == f"{still.lowest_c:.1f}"
    # It stays too warm because it begins at +0.2 °C; from −0.2 it stays as much too cold.
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(e, "START_C", -e.START_C)
        cold = elnino_figures(sea(echo=0.0, weather=0.0))
    assert e.START_C == 0.2 and cold.highest_c == pytest.approx(-still.highest_c, abs=1e-12)
    tipped = elnino_figures(sea(echo=0.0))
    assert tipped.mean_years and f"{tipped.mean_years:.0f}" == "25"


def test_a_wider_ocean_swings_more_slowly_and_a_narrow_one_not_at_all():
    wide = elnino_figures(sea(shore_km=16000.0, weather=0.0))
    assert f"{wide.delay_days:.0f}" == "526" and wide.mean_years and f"{wide.mean_years:.1f}" == "4.4"
    narrow = elnino_figures(sea(shore_km=5000.0, weather=0.0))
    assert narrow.gaps == 0 and f"{narrow.highest_c:.1f}" == "0.9" == f"{narrow.lowest_c:.1f}"


def test_the_model_is_less_often_in_between_than_the_real_pacific():
    temps = counted(PAGE)
    share = sum(abs(t) <= e.MARK_C for t in temps) / len(temps)
    assert f"{100 * share:.0f}" == "13" and share < NEUTRAL_REAL


def test_the_weather_is_a_bell_curve_of_the_spread_asked_for():
    draw = e._mulberry(8)
    pushes = [sum(draw() for _ in range(12)) - 6 for _ in range(7440)]
    assert fmean(pushes) == pytest.approx(0, abs=0.05) and pstdev(pushes) == pytest.approx(1, abs=0.03)
    assert PAGE.weather == 5


def test_the_counts_are_the_course_s():
    temps = counted(sea(seed=3))
    begins, cold = [], False
    for i, t in enumerate(temps):
        if cold and t > 0.5:
            begins.append(i)
        cold = t < -0.5 or (cold and t <= 0.5)
    f = elnino_figures(sea(seed=3))
    assert f.gaps == len(begins) - 1
    assert f.mean_years == pytest.approx((begins[-1] - begins[0]) / A_YEAR / f.gaps)


def test_a_sea_out_of_bounds_is_refused():
    for change in ({"shore_km": 3999.0}, {"echo": -0.1}, {"echo": 1.1}, {"weather": 10.1}, {"seed": 0}):
        with pytest.raises(ValueError, match=" is "):
            sea(**change)
    with pytest.raises(ValueError, match="western shore"):
        sea(shore_km=math.nan)


def test_every_check_case_agrees():
    found = {r.key: r for r in results("elnino")}
    assert set(found) == {"delay", "period", "height", "rests", "stepped", "observed"}
    assert [k for k, r in found.items() if r.derived] == ["rests"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['rests'].expected:.3f}" == "1.420" and f"{found['stepped'].expected:.4f}" == "2.1545"
    assert f"{found['period'].expected:.2f}" == "3.54"
