"""The mirror that wobbles against what its page says.

Every figure in the page's catalogue sentences is asserted here: the page's telescope with its 1129 pushers, how wide a calm
patch of air is in the infrared and how many fewer there are, what is left of the wave and of the star's width, few
pushers, a slow mirror, visible light; that the mirror takes back what it follows and nothing else, and moves by half; the
drawn star against the formula, and why it stands above it; the refusals; and the sources' figures held to their words.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.adaptivemirror import CASES
from staunlabor.domain.experiments import adaptive_optics as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()

#: ESO Supernova, "Super-thin mirror under test at ESO" (https://supernova.eso.org/exhibition/images/0802_A_potw1307a-CCfinal/):
#: "It measured 1 120 millimetres across, but just 2 millimetres in thickness"; "a set of 1170 actuators"; "up to a thousand times
#: per second".
VLT_ACROSS_MM, VLT_THICK_MM, VLT_PUSHERS, VLT_A_SECOND = 1120, 2, 1170, 1000
#: Wikipedia, "Adaptive optics", §Artificial guide stars: "Sodium guide stars use laser light at 589 nanometer".
SODIUM_NM = 589
#: The largest whirls at Paranal, their median: P. Martinez et al. 2010, §3.5, arXiv:1003.4593: "median outer scale value (L0 = 22 m".
OUTER_SCALE_M = 22.0


def percent(share: float | None) -> str:
    assert share is not None
    return f"{100 * share:.0f}"


def of(**changes: float) -> engine.AdaptiveFigures:
    return engine.figures(replace(PAGE, **changes))


def peak(setup: engine.Setup, front: list[list[float]]) -> float:
    return max(max(row) for row in engine.star(setup, front))


def variance(front: list[list[float]]) -> float:
    values = [value for row in front for value in row]
    mean = sum(values) / len(values)
    return sum((value - mean) ** 2 for value in values) / len(values)


def test_the_page_s_mirror_leaves_95_per_cent_in_the_infrared_and_34_in_visible_light():
    assert (PAGE.diameter_m, PAGE.fried_m, PAGE.wind_m_s, PAGE.across, PAGE.rate_hz) == (8.2, 0.12, 10, 39, 1000)
    f = of()
    assert (percent(f.strehl), percent(f.visible)) == ("95", "34")
    assert f.pushers == 1129
    assert f"{100 * f.gap_m:.0f}" == "22"
    assert (f"{f.bent_nm:.0f}", f"{f.left_nm:.0f}") == ("2729", "83")
    # The prose rounds it.
    assert round(f.bent_nm, -2) == 2700
    assert (f"{f.sharp_arcsec:.3f}", f"{f.blurred_arcsec:.2f}") == ("0.055", "0.64")


def test_a_calm_patch_of_air_is_wider_in_the_infrared_and_there_are_35_times_fewer():
    f = of()
    assert f"{100 * f.calm_m:.0f}" == "71"
    wider = f.calm_m / PAGE.fried_m
    assert (f"{wider:.1f}", f"{wider**2:.0f}") == ("5.9", "35")
    # The trick's drawing: 68 patches across the telescope in visible light, 12 in the infrared.
    assert (f"{PAGE.diameter_m / PAGE.fried_m:.0f}", f"{PAGE.diameter_m / f.calm_m:.0f}") == ("68", "12")


def bessel_1(x: float) -> float:
    turns = [(k + 0.5) * math.pi / 200 for k in range(200)]
    return sum(math.cos(a - x * math.sin(a)) for a in turns) / 200


def bent_nm(outer_m: float) -> float:
    """The wave's bend over the opening, its mean taken off, summed over von Kármán's spectrum."""
    calm, steps, total = of().calm_m, 1500, 0.0
    low, high = math.log(1e-5), math.log(100)
    step = (high - low) / steps
    for i in range(steps):
        f = math.exp(low + (i + 0.5) * step)
        y = math.pi * PAGE.diameter_m * f
        # What the opening's mean does not take off; a narrow opening's series where the quotient would cancel.
        seen = y * y / 4 if y < 1e-3 else 1.0 if y > 150 else 1 - (2 * bessel_1(y) / y) ** 2
        power = engine.SPECTRUM * calm ** (-5 / 3) * (f * f + outer_m**-2) ** (-11 / 6)
        total += 2 * math.pi * f * f * power * seen * step
    return math.sqrt(total) * engine.LAMBDA_M / (2 * math.pi) * 1e9


def test_with_whirls_of_22_m_the_wave_is_bent_less_than_half_as_much_and_the_star_is_narrower():
    assert bent_nm(math.inf) == pytest.approx(of().bent_nm, rel=0.03)
    assert 0.4 < bent_nm(OUTER_SCALE_M) / of().bent_nm < 0.5
    # Martinez et al., eq. 4: the blurred star's width against the one for whirls without a limit.
    assert f"{math.sqrt(1 - 2.183 * (of().calm_m / OUTER_SCALE_M) ** 0.356):.1f}" == "0.6"


def test_few_pushers_leave_what_is_too_fine_and_a_slow_mirror_what_the_wind_changed():
    few = of(across=10)
    assert (percent(few.strehl), few.fine > few.lag, few.visible) == ("64", True, None)
    slow = of(rate_hz=100.0)
    assert (percent(slow.strehl), slow.lag > slow.fine) == ("42", True)
    assert (f"{1000 * of().late_s:.0f}", f"{1000 * slow.late_s:.0f}") == ("2", "20")
    assert f"{1000 * of().steady_s:.0f}" == "22"
    # After that time the mirror that came so late would leave a squared phase of one.
    late = replace(PAGE, rate_hz=engine.ROUNDS / of().steady_s)
    assert engine.figures(late).lag == pytest.approx(1.0, rel=1e-12)


def test_no_sharpness_is_given_where_the_formula_does_not_hold():
    assert of(across=2).strehl is None
    assert of(across=2).pushers == 4
    assert of(rate_hz=50.0).strehl is None
    assert engine.LEAST_STREHL == 0.1


def test_a_telescope_narrower_than_a_calm_patch_is_blurred_by_its_own_width_only():
    small = of(diameter_m=1.0, fried_m=0.25)
    assert small.calm_m > 1
    assert small.blurred_arcsec == small.sharp_arcsec


def test_the_drawn_air_is_4704_waves_with_the_spectrum_s_strength():
    air = engine.waves(PAGE)
    assert len(air) == 4704
    assert engine.GRID == 48
    one = next(w for w in air if (w.m, w.n) == (3, 4))
    f = 5 / (2 * PAGE.diameter_m)
    power = 0.023 * of().calm_m ** (-5 / 3) * f ** (-11 / 3)
    assert one.height**2 / 2 == pytest.approx(2 * power / (2 * PAGE.diameter_m) ** 2, rel=1e-12)
    # Beyond the pushers' reach the spectrum leaves what the lecture's 0.28 says, to two hundredths.
    gap, calm = 0.4, 0.7
    beyond = 2 * math.pi * 0.023 * calm ** (-5 / 3) * 3 / 5 * (2 * gap) ** (5 / 3)
    assert beyond == pytest.approx(engine.FITTING * (gap / calm) ** (5 / 3), rel=0.02)


def test_the_mirror_takes_a_wave_it_follows_and_leaves_a_finer_one_whole():
    setup = replace(PAGE, across=10, rate_hz=2000.0)
    broad, fine = engine.Wave(4, 0, 1.0, 0.3), engine.Wave(10, 0, 1.0, 0.3)
    bent, left = engine.fronts(setup, (broad,), 0.0)
    assert variance(left) < 1e-3 * variance(bent)
    # The wave as the engine writes it, at the section's first point.
    x = (0.5 - engine.GRID / 2) / engine.GRID
    assert bent[24][0] == pytest.approx(math.cos(0.3 + math.pi * 4 * x), abs=1e-12)
    bent, left = engine.fronts(setup, (fine,), 0.0)
    assert left == bent


def test_the_late_mirror_shows_the_air_as_it_was_two_rounds_ago():
    setup = replace(PAGE, rate_hz=100.0)
    air = tuple(w for w in engine.waves(setup) if w.m**2 + w.n**2 <= (setup.across - 1) ** 2)
    bent, left = engine.fronts(setup, air, 0.5)
    before = engine.fronts(setup, air, 0.5 - engine.figures(setup).late_s)[0]
    for j in (0, 17, 40):
        for i in (0, 24, 47):
            assert bent[j][i] - left[j][i] == pytest.approx(before[j][i], abs=1e-9)


def test_an_unbent_wave_makes_the_star_as_bright_as_can_be_in_the_middle():
    flat = [[0.7] * engine.GRID for _ in range(engine.GRID)]
    picture = engine.star(PAGE, flat)
    middle = engine.PIXELS // 2
    assert picture[middle][middle] == pytest.approx(1.0, rel=1e-12)
    assert peak(PAGE, flat) == picture[middle][middle]


def test_the_star_drawn_at_the_start_stands_at_98_per_cent_a_little_above_the_formula():
    air = engine.waves(PAGE)
    bent, left = engine.fronts(PAGE, air, 0.0)
    assert percent(peak(PAGE, left)) == "98"
    assert peak(PAGE, bent) < 0.1
    # The two reasons: the waves finer than the grid are missing, and in the band the mirror follows the wind changes less
    # than the formula, which counts every wave, puts down to it.
    f = of()
    fine = sum(w.height**2 / 2 for w in air if w.m**2 + w.n**2 > 38**2)
    assert fine < f.fine
    speed = math.pi / PAGE.diameter_m * PAGE.wind_m_s
    lag = sum(
        w.height**2 / 2 * abs(1 - cmath.exp(1j * f.late_s * speed * (w.m * math.cos(0.3) + w.n * math.sin(0.3)))) ** 2
        for w in air
        if w.m**2 + w.n**2 <= 38**2
    )
    assert 0 < lag < f.lag


def test_the_drawn_air_has_nothing_longer_than_two_telescope_widths():
    # So its bends are smaller than the formula's for all lengths.
    bent = engine.fronts(PAGE, engine.waves(PAGE), 0.0)[0]
    assert math.sqrt(variance(bent)) * engine.LAMBDA_M / (2 * math.pi) * 1e9 < of().bent_nm


@pytest.mark.parametrize("name", list(engine.BOUNDS))
def test_it_refuses_what_lies_outside_its_bounds(name):
    low, high = engine.BOUNDS[name]
    for value in (low - 0.01, high + 0.01, math.nan):
        with pytest.raises(ValueError, match=name):
            replace(PAGE, **{name: value})


def test_it_refuses_half_a_pusher():
    with pytest.raises(ValueError, match="whole number"):
        replace(PAGE, across=9.5)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("adaptivemirror")}
    assert list(found) == ["calm", "fine", "late", "sharp", "limit", "drawn"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["drawn"]
    assert f"{found['calm'].measured:.2f}" == "1.18"
    assert f"{found['fine'].measured:.3f}" == "0.122"
    assert (f"{found['late'].measured:.3f}", f"{found['late'].expected:.3f}") == ("0.262", "0.262")
    assert percent(found["sharp"].measured) == "95"
    assert f"{found['limit'].measured:.3f}" == "0.055"
    assert (percent(found["drawn"].measured), percent(found["drawn"].expected)) == ("67", "67")
    # The case's delay of a millisecond hardly counts beside what is too fine.
    drawn = of(across=10, rate_hz=2000.0)
    assert drawn.late_s == 0.001
    assert drawn.lag < drawn.fine / 50


def test_the_sources_figures_on_the_page_stand_in_the_quotes():
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for said in (
        "r0 is typically 10–20 cm",
        "Valid when Strehl > 10% or so",
        "8–10-metre",
        "30–60 milliarcsecond",
    ):
        assert said in quotes


def test_the_model_s_mirror_has_about_as_many_pushers_as_the_vlt_s():
    assert of().pushers == pytest.approx(VLT_PUSHERS, rel=0.05)
    assert PAGE.rate_hz == VLT_A_SECOND
    assert (f"{VLT_ACROSS_MM / 1000:.2f}", VLT_THICK_MM, SODIUM_NM) == ("1.12", 2, 589)
