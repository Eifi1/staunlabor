"""The bay that swings with the tide: the engine against what its page states.

Every figure in the page's sentences is asserted here: the page's bay of 375 km
and 100 m, its slosh of 13.3 h beside the tide's 12.4 h, the 5.0 m at its head for
1 m outside and what the sources measured; the bay alone; the quarter wavelength
of 350 km; the tide that comes once a day; Lake Geneva; the trick's three bays;
the equations put back into themselves; the refusals; and the checks' words.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fundy_figures, tidal_bay

pytestmark = pytest.mark.unit

PAGE = tidal_bay.Setup()

#: Read in the sources, stated in the prose.
#: German Wikipedia, "Bay of Fundy": the range at the head in ordinary tides and at spring tide, m.
ORDINARY_M, SPRING_M = 13, 16
#: English Wikipedia, "Bay of Fundy": "averaging about 16 m due to tidal resonance".
AVERAGE_ELSEWHERE_M = 16
#: Wikipedia, "Seiche": "the longitudinal period to have a 73-minute cycle".
FOREL_MIN = 73


def test_the_page_s_bay_sloshes_in_13_3_hours_and_the_tide_knocks_every_12_4():
    f = fundy_figures(PAGE)
    assert (PAGE.length_km, PAGE.depth_m, PAGE.fade_h, PAGE.tide) == (375.0, 100.0, 21.0, "twice")
    assert f"{f.own_h:.1f}" == "13.3" and f"{f.tide_h:.1f}" == "12.4" and f"{f.tide_h:.2f}" == "12.42"
    # Garrett's Q "of about 5".
    assert f"{f.quality:.1f}" == "5.0"
    assert f"{f.speed_ms:.0f}" == "31" and f"{f.speed_ms * 3.6:.0f}" == "113"
    assert f"{4 * f.quarter_km:.0f}" == "1400"
    assert f"{f.quarters:.2f}" == "1.07"


def test_one_metre_outside_becomes_5_at_the_head_far_under_the_13_and_16_measured():
    f = fundy_figures(PAGE)
    assert tidal_bay.OUTSIDE_M == 1.0 and f"{f.head_m:.1f}" == "5.0"
    assert f"{f.lag_h:.1f}" == "4.4"
    assert f.head_m < ORDINARY_M / 2 < SPRING_M / 2
    # The page: "some sources even give 16 m as the average".
    assert ORDINARY_M < AVERAGE_ELSEWHERE_M


def test_without_friction_the_page_s_bay_would_raise_the_tide_9_0_times():
    f = fundy_figures(PAGE)
    assert f"{1 / abs(math.cos(math.pi / 2 * f.own_h / f.tide_h)):.1f}" == "9.0"


def test_the_bay_without_the_gulf_sloshes_in_9_hours_and_only_doubles_the_tide():
    f = fundy_figures(tidal_bay.Setup(length_km=255.0))
    assert f"{f.own_h:.1f}" == "9.0" and f"{f.head_m:.1f}" == "2.4"


def test_the_quarter_wavelength_of_350_km_lifts_it_most():
    quarter = tidal_bay.figures(PAGE).quarter_km
    assert f"{quarter:.0f}" == "350"
    tuned = fundy_figures(tidal_bay.Setup(length_km=quarter))
    assert tuned.own_h == pytest.approx(tuned.tide_h, rel=1e-12) and f"{tuned.head_m:.1f}" == "6.8"
    # Friction moves the very highest a little: 345 km, by less than a hundredth.
    best = max(range(50, 801), key=lambda km: fundy_figures(tidal_bay.Setup(length_km=float(km))).head_m)
    assert best == 345
    assert fundy_figures(tidal_bay.Setup(length_km=345.0)).head_m < 1.01 * tuned.head_m
    # Less friction, a sharper swing.
    assert fundy_figures(tidal_bay.Setup(length_km=quarter, fade_h=60.0)).head_m > 2 * tuned.head_m


def test_the_trick_s_three_bays_too_short_right_and_too_long():
    heads = [f"{fundy_figures(tidal_bay.Setup(length_km=km)).head_m:.1f}" for km in (150.0, 350.0, 550.0)]
    assert heads == ["1.3", "6.8", "1.2"]


def test_the_tide_that_comes_once_a_day_is_raised_only_one_and_a_half_times():
    f = fundy_figures(tidal_bay.Setup(tide="once"))
    assert f"{f.tide_h:.1f}" == "23.9" and f"{f.head_m:.1f}" == "1.5"


def test_lake_geneva_as_a_box_sloshes_in_63_minutes():
    f = fundy_figures(tidal_bay.Setup(length_km=73.0, depth_m=153.4))
    assert f"{60 * f.lake_h:.0f}" == "63"
    assert 60 * f.lake_h < FOREL_MIN
    assert f.own_h == pytest.approx(2 * f.lake_h, rel=1e-15)


def test_the_profile_solves_the_two_equations():
    """``η`` from :func:`tidal_bay.profile` put into ``c²·η″ = −ω²(1 − iλ/ω)·η``."""
    for setup in (PAGE, tidal_bay.Setup(620.0, 60.0, 9.0, "once")):
        omega = 2 * math.pi / (tidal_bay.TIDES_H[setup.tide] * 3600)
        damping = 2 / (setup.fade_h * 3600)

        def level(share: float, bay: tidal_bay.Setup = setup) -> complex:
            place = tidal_bay.profile(bay, share)
            return place.times * cmath.exp(-1j * place.lag)

        step = 1e-3
        dx = step * setup.length_km * 1000
        for share in (0.1, 0.4, 0.8):
            bend = (level(share + step) - 2 * level(share) + level(share - step)) / dx**2
            pull = -(omega**2) * (1 - 1j * damping / omega) * level(share) / tidal_bay.speed_ms(setup.depth_m) ** 2
            assert abs(bend - pull) < 1e-5 * abs(pull)
        # The sea sets the mouth; no slope, so no current, at the head.
        assert level(0.0) == pytest.approx(1.0, abs=1e-15)
        assert abs(level(1.0) - level(1.0 - 1e-6)) < 1e-10


def test_left_alone_the_bay_fades_to_1_over_e_in_the_time_given():
    """The free slosh ``η″ + λη′ + ω₀²η = 0`` with ``λ = 2/τ`` falls as ``e^(−t/τ)``, and ``Q = ω₀/λ``."""
    f = fundy_figures(PAGE)
    damping = 2 / PAGE.fade_h
    root = cmath.sqrt(damping**2 - 4 * (2 * math.pi / f.own_h) ** 2)
    assert math.exp(((-damping + root) / 2).real * PAGE.fade_h) == pytest.approx(math.exp(-1), rel=1e-12)
    assert f.quality == pytest.approx(2 * math.pi / f.own_h / damping, rel=1e-12)


def test_the_level_swings_once_a_tide_and_lags_at_the_head():
    mouth, head = tidal_bay.profile(PAGE, 0.0), tidal_bay.profile(PAGE, 1.0)
    f = fundy_figures(PAGE)
    assert mouth.times == 1.0 and mouth.lag == 0.0
    assert tidal_bay.level_m(PAGE, mouth, 0.0) == 0.5
    assert tidal_bay.level_m(PAGE, head, f.lag_h) == pytest.approx(f.head_m / 2, rel=1e-12)
    assert tidal_bay.level_m(PAGE, head, 3.0 + f.tide_h) == pytest.approx(tidal_bay.level_m(PAGE, head, 3.0), rel=1e-9)


def test_no_setting_brings_the_tide_near_the_bottom():
    """The linear model holds only while the water stays much deeper than its swing is high."""
    worst = 0.0
    for depth in (20.0, 40.0, 100.0, 300.0):
        for tide in tidal_bay.TIDES_H:
            for km in range(50, 801, 5):
                setup = tidal_bay.Setup(float(km), depth, 60.0, tide)
                worst = max(worst, fundy_figures(setup).head_m / 2 / depth)
    assert worst < 0.5


def test_the_engine_refuses_what_no_bay_here_is():
    with pytest.raises(ValueError, match="50 to 800 km long"):
        tidal_bay.Setup(length_km=40.0)
    with pytest.raises(ValueError, match="20 to 300 m deep"):
        tidal_bay.Setup(depth_m=math.nan)
    with pytest.raises(ValueError, match="5 to 60 h"):
        tidal_bay.Setup(fade_h=0.0)
    with pytest.raises(ValueError, match="twice or once a day"):
        tidal_bay.Setup(tide="thrice")
    with pytest.raises(ValueError, match="between the mouth and the head"):
        tidal_bay.profile(PAGE, 1.1)


def test_the_six_checks_hold_and_are_the_figures_their_words_state():
    found = {r.key: r for r in results("fundy")}
    assert list(found) == ["shelf", "own", "geneva", "alone", "echoes", "once"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['shelf'].expected:.0f}" == "350"
    # Wikipedia's own rounding: 30 m/s for 12 hours, "about 300 km".
    assert 30 * 12 * 3600 / 4 / 1000 == 324
    assert f"{found['own'].expected:.2f}" == "12.67" and 12.5 < found["own"].expected < 13.4
    assert f"{60 * found['geneva'].expected:.0f}" == "63" and f"{found['geneva'].expected:.2f}" == "1.05"
    assert found["alone"].expected == 2.5 and f"{found['alone'].measured:.2f}" == "2.41"
    assert f"{100 * found['alone'].deviation:.0f}" == "4"
    assert f"{tidal_bay.figures(tidal_bay.Setup(length_km=255.0)).own_h:.2f}" == "9.05"
    assert f"{found['echoes'].expected:.2f}" == "5.05"
    assert f"{found['once'].expected:.2f}" == "1.54"
