"""The plucked string's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the string's
metre, 121 N and 2.5 g a metre, its 220 m/s and 110 Hz; four times the
tension, a quarter of the mass or half the length an octave; the fret's
fifth, fourth, octave and two octaves, in hertz and cents; the first pluck's
swings, 3.72, 1.51 and 0.67 mm, its fifth and tenth harmonics missing; the
middle's even ones missing, 8h/π² and a ninth, the pulls 1 : 1/3 : 1/5; a
third's 3, 6, 9 and 12; a tenth's pulls, 95 % and 87 %; half a period, 4.5 ms,
the triangle mirrored; the drawing against the series and the pull against
the drawn string's slope; the ring-down; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    pluck_corners,
    pluck_figures,
    pluck_heard,
    pluck_ring_down,
    plucked_string,
)

pytestmark = pytest.mark.unit

STRING = plucked_string.PluckedString()
FIRST = plucked_string.Pluck()
MIDDLE = plucked_string.Pluck(at=0.5)


def _tone(stop: float, string: plucked_string.PluckedString = STRING) -> float:
    return plucked_string.fundamental_hz(string, plucked_string.Pluck(stop=stop))


def _triangle(pluck: plucked_string.Pluck, xi: float) -> float:
    beta, h = pluck.at, pluck.height_m
    return h * xi / beta if xi <= beta else h * (1 - xi) / (1 - beta)


def _series(pluck: plucked_string.Pluck, xi: float, cycles: float, terms: int = 4000) -> float:
    return sum(
        plucked_string.swing_m(pluck, n) * math.sin(n * math.pi * xi) * math.cos(2 * math.pi * n * cycles)
        for n in range(1, terms + 1)
    )


def _drawn(pluck: plucked_string.Pluck, xi: float, cycles: float) -> float:
    """The straight line through the corners the page draws, read at ``xi``."""
    points = pluck_corners(pluck, cycles)
    for (x0, y0), (x1, y1) in itertools.pairwise(points):
        if x0 <= xi <= x1:
            return y0 + (y1 - y0) * (xi - x0) / (x1 - x0)
    raise AssertionError("off the string")


def test_the_page_s_string_is_a_metre_pulled_with_121_n_at_2_5_g_a_metre_sounding_110_hz():
    assert (STRING.length_m, STRING.tension_n, STRING.density_kg_m) == (1.0, 121.0, 0.0025)
    assert plucked_string.wave_speed_m_s(STRING) == 220.0
    assert _tone(1.0) == 110.0
    # The A two octaves below 440 Hz.
    assert 440.0 / _tone(1.0) == 4.0
    assert (FIRST.at, FIRST.height_m, FIRST.stop) == (0.2, 0.005, 1.0)


def test_four_times_the_tension_a_quarter_of_the_mass_or_half_the_length_is_an_octave():
    tighter = plucked_string.PluckedString(tension_n=4 * 121.0)
    lighter = plucked_string.PluckedString(density_kg_m=0.0025 / 4)
    heavier = plucked_string.PluckedString(density_kg_m=4 * 0.0025)
    assert _tone(1.0, tighter) == pytest.approx(220.0, rel=1e-15)
    assert _tone(1.0, lighter) == pytest.approx(220.0, rel=1e-15)
    assert _tone(1.0, heavier) == pytest.approx(55.0, rel=1e-15)
    assert _tone(0.5) == 220.0


def test_the_fret_at_two_thirds_is_a_fifth_three_quarters_a_fourth_half_an_octave_a_quarter_two():
    fifth = pluck_figures(STRING, plucked_string.Pluck(stop=2 / 3))
    assert fifth.fundamental_hz == pytest.approx(165.0, rel=1e-15)
    assert fifth.ratio == pytest.approx(1.5, rel=1e-15)
    assert f"{fifth.cents:.1f}" == "702.0"
    fourth = pluck_figures(STRING, plucked_string.Pluck(stop=3 / 4))
    assert f"{fourth.fundamental_hz:.1f}" == "146.7"
    assert fourth.ratio == pytest.approx(4 / 3, rel=1e-15)
    assert f"{fourth.cents:.1f}" == "498.0"
    octave = pluck_figures(STRING, plucked_string.Pluck(stop=0.5))
    assert (octave.fundamental_hz, octave.ratio, octave.cents) == (220.0, 2.0, 1200.0)
    assert pluck_figures(STRING, plucked_string.Pluck(stop=0.25)).fundamental_hz == 440.0
    assert pluck_figures(STRING, FIRST).sounding_m == 1.0
    assert pluck_figures(STRING, plucked_string.Pluck(stop=0.5)).sounding_m == 0.5


def test_the_first_pluck_swings_3_72_1_51_and_0_67_mm_its_fifth_and_tenth_missing():
    shown = pluck_figures(STRING, FIRST)
    assert [f"{a * 1000:.2f}" for a in shown.swings_m[:3]] == ["3.72", "1.51", "0.67"]
    assert shown.missing == (5, 10)
    assert shown.swings_m[4] == 0.0 and shown.swings_m[9] == 0.0
    # Each harmonic gets its own shape's height at the pluck point, over n².
    for n in range(1, plucked_string.HARMONICS + 1):
        ratio = shown.swings_m[n - 1] / shown.swings_m[0]
        assert ratio == pytest.approx(math.sin(n * math.pi * 0.2) / (n * n * math.sin(math.pi * 0.2)), abs=1e-15)


def test_plucked_in_the_middle_every_even_harmonic_is_missing_the_first_8h_over_pi_squared():
    shown = pluck_figures(STRING, MIDDLE)
    assert shown.missing == (2, 4, 6, 8, 10, 12)
    assert all(shown.swings_m[n - 1] == 0.0 for n in shown.missing)
    assert shown.swings_m[0] == pytest.approx(8 * 0.005 / math.pi**2, rel=1e-15)
    assert f"{shown.swings_m[0] * 1000:.2f}" == "4.05"
    # The odd ones as the triangle wave's, a ninth, a twenty-fifth, alternating.
    assert shown.swings_m[2] == pytest.approx(-shown.swings_m[0] / 9, rel=1e-14)
    assert shown.swings_m[4] == pytest.approx(shown.swings_m[0] / 25, rel=1e-14)
    # The pulls on the bridge: 1 : 1/3 : 1/5.
    pulls = pluck_heard(STRING, MIDDLE, 5)
    assert pulls == pytest.approx((1.0, 0.0, 1 / 3, 0.0, 1 / 5), abs=1e-15)


def test_plucked_at_a_third_the_third_sixth_ninth_and_twelfth_are_missing():
    assert plucked_string.missing(plucked_string.Pluck(at=1 / 3)) == (3, 6, 9, 12)
    assert plucked_string.missing(plucked_string.Pluck(at=40 / 120)) == (3, 6, 9, 12)
    assert plucked_string.missing(plucked_string.Pluck(at=0.25)) == (4, 8, 12)
    # Between the grid's simple points, none of the first twelve.
    assert plucked_string.missing(plucked_string.Pluck(at=0.23)) == ()


def test_near_the_bridge_at_a_tenth_the_second_pulls_95_and_the_third_87_percent_of_the_first():
    pulls = pluck_heard(STRING, plucked_string.Pluck(at=0.1), plucked_string.HARMONICS)
    assert [f"{100 * p:.0f}" for p in pulls[1:3]] == ["95", "87"]
    assert plucked_string.missing(plucked_string.Pluck(at=0.1)) == (10,)
    # No harmonic pulls harder than the first: |sin nx| ≤ n·|sin x|.
    assert max(pulls) == pulls[0] == 1.0


def test_the_pull_on_the_bridge_is_the_tension_times_the_drawn_string_s_slope_there():
    """Fₙ against the cosine coefficients of T·∂y/∂x at the bridge, read off
    the drawn string a period long."""
    points = 2000
    dx = 1e-7
    for pluck in (FIRST, MIDDLE, plucked_string.Pluck(at=0.35, height_m=-0.003, stop=0.6)):
        length = plucked_string.sounding_m(STRING, pluck)
        pull = [
            STRING.tension_n * plucked_string.place_m(pluck, dx, (j + 0.5) / points) / (dx * length)
            for j in range(points)
        ]
        for n in range(1, 6):
            coefficient = (
                2 / points * sum(p * math.cos(2 * math.pi * n * (j + 0.5) / points) for j, p in enumerate(pull))
            )
            assert coefficient == pytest.approx(plucked_string.pull_n(STRING, pluck, n), abs=2e-3), (pluck, n)


def test_after_half_a_period_4_5_ms_the_string_is_the_triangle_turned_over_and_mirrored():
    assert f"{1000 / (2 * _tone(1.0)):.1f}" == "4.5"
    for pluck in (FIRST, MIDDLE, plucked_string.Pluck(at=0.07, height_m=-0.0005)):
        for k in range(101):
            xi = k / 100
            assert plucked_string.place_m(pluck, xi, 0.5) == pytest.approx(-_triangle(pluck, 1 - xi), abs=1e-17)
    # The first pluck's peak, 0.8 m from the bridge and 5 mm under the line.
    corners = pluck_corners(FIRST, 0.5)
    assert corners[1][0] == pytest.approx(0.8, abs=1e-15)
    assert corners[1][1] == pytest.approx(-0.005, rel=1e-14)
    # A whole period on, the triangle again.
    assert pluck_corners(FIRST, 1.0) == pluck_corners(FIRST, 0.0) == ((0.0, 0.0), (0.2, 0.005), (1.0, 0.0))


def test_the_drawn_string_is_the_series_of_harmonics():
    """Summed to 4000 terms: at a kink the series closes in only as 1/n, some
    10⁻⁶ of the height there; elsewhere far closer."""
    for pluck in (FIRST, MIDDLE, plucked_string.Pluck(at=0.83, height_m=0.002)):
        for cycles in (0.0, 0.13, 0.3, 0.5, 0.77):
            for xi in (0.05, 0.35, 0.5, 0.91):
                assert plucked_string.place_m(pluck, xi, cycles) == pytest.approx(
                    _series(pluck, xi, cycles), abs=3e-6 * abs(pluck.height_m) / 0.005
                ), (pluck, cycles, xi)


def test_the_line_through_the_corners_is_the_string_everywhere():
    for pluck in (FIRST, MIDDLE, plucked_string.Pluck(at=0.06, height_m=-0.0004)):
        for cycles in (0.0, 0.05, 0.1, 0.25, 0.4, 0.5, 0.62, 0.9, 3.7, -0.2):
            for k in range(201):
                xi = k / 200
                assert _drawn(pluck, xi, cycles) == pytest.approx(plucked_string.place_m(pluck, xi, cycles), abs=1e-17)
    # Two kinks running apart from the pluck point, the ends held.
    early = pluck_corners(FIRST, 0.05)
    assert [x for x, _ in early] == pytest.approx([0.0, 0.1, 0.3, 1.0], abs=1e-15)
    assert early[0][1] == 0.0 and early[-1][1] == 0.0
    # The kinks run round the parallelogram of the triangle and its mirror image.
    for cycles in (0.05, 0.15, 0.35, 0.6, 0.85):
        for xi, y in pluck_corners(FIRST, cycles)[1:-1]:
            upper = _triangle(FIRST, xi)
            lower = -_triangle(FIRST, 1 - xi)
            assert y == pytest.approx(upper, abs=1e-17) or y == pytest.approx(lower, abs=1e-17)


def test_the_ring_down_is_assumed_the_first_in_2_s_the_tenth_in_0_2_s():
    assert plucked_string.DECAY_S == 2.0
    assert pluck_ring_down(1, 2.0) == pytest.approx(math.exp(-1), rel=1e-15)
    assert pluck_ring_down(10, 0.2) == pytest.approx(math.exp(-1), rel=1e-15)
    assert pluck_ring_down(3, 0.0) == 1.0
    assert plucked_string.PLAYED == 16 and plucked_string.HARMONICS == 12


def test_the_pluck_is_held_under_a_tenth_s_slope_and_a_centimetre():
    assert plucked_string.sounding_m(STRING, plucked_string.Pluck(at=0.05, height_m=0.005)) == 1.0
    with pytest.raises(ValueError, match="steeper"):
        plucked_string.sounding_m(STRING, plucked_string.Pluck(at=0.05, height_m=0.0051))
    with pytest.raises(ValueError, match="steeper"):
        plucked_string.fundamental_hz(STRING, plucked_string.Pluck(at=0.1, height_m=0.003, stop=0.25))
    with pytest.raises(ValueError, match=r"at most 0\.01"):
        plucked_string.Pluck(height_m=0.011)


def test_the_engine_refuses_what_no_string_can_be():
    with pytest.raises(ValueError, match="30 cm to 2 m"):
        plucked_string.PluckedString(length_m=3.0)
    with pytest.raises(ValueError, match="10 to 500 N"):
        plucked_string.PluckedString(tension_n=5.0)
    with pytest.raises(ValueError, match=r"0\.2 to 50 g"):
        plucked_string.PluckedString(density_kg_m=0.1)
    with pytest.raises(ValueError, match="from the bridge"):
        plucked_string.Pluck(at=0.02)
    with pytest.raises(ValueError, match="more than nothing"):
        plucked_string.Pluck(height_m=0.0)
    with pytest.raises(ValueError, match="sounding"):
        plucked_string.Pluck(stop=0.2)
    with pytest.raises(ValueError, match="whole number"):
        plucked_string.swing_m(FIRST, 0)
    with pytest.raises(ValueError, match="whole number"):
        pluck_heard(STRING, FIRST, 2.5)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="between the bridge"):
        plucked_string.place_m(FIRST, 1.1, 0.0)
    with pytest.raises(ValueError, match="finite"):
        plucked_string.place_m(FIRST, 0.5, math.nan)
    with pytest.raises(ValueError, match="from the pluck on"):
        pluck_ring_down(1, -1.0)


def test_the_six_checks_hold():
    found = results("pluck")
    assert [r.key for r in found] == ["open", "fifth", "swing", "young", "mirror", "series"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("pluck")}
    assert found["open"].expected == 110.0
    assert found["fifth"].measured == pytest.approx(1.5, rel=1e-15)
    assert found["fifth"].setting["stop"] == pytest.approx(2 / 3)
    assert f"{found['swing'].measured:.2f}" == "1.51"
    assert found["young"].measured == 0.0
    assert found["young"].setting["at"] == 0.5
    assert found["mirror"].expected == -5.0
    assert found["mirror"].setting["cycles"] == 0.5
    assert f"{found['series'].measured:.4f}" == "-2.1875"
    assert found["series"].deviation < 6e-11
    assert found["series"].setting["cycles"] == 0.3
    for r in found.values():
        assert (r.setting["height_m"], r.setting["at"] in (0.2, 0.5)) == (0.005, True)
