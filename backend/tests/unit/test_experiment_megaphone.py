"""A funnel in front of a mouth (the page ``megaphone``): the figures its texts state, the throat against Webster's equation solved
in small steps and against Olson's figure 5.4, energy kept, the limits, the refusals and the check cases."""

import cmath
import math

import pytest

from staunlabor.domain.checks.megaphone import CASES, _cone, _flared, _k, _load
from staunlabor.domain.experiments import horn_loudspeaker as engine
from staunlabor.domain.experiments.horn_loudspeaker import Funnel, figures, gain

PAGE = figures(Funnel())
FLARED = figures(Funnel("flared"))
PITCHES = [100 * 40 ** (i / 24) for i in range(25)]
GRID = [
    (shape, opening, length, pitch)
    for shape in engine.SHAPES
    for opening in (6.0, 12.0, 24.0, 40.0)
    for length in (20.0, 40.0, 100.0)
    for pitch in PITCHES
]


def percent(share: float) -> int:
    return round(100 * share)


def stepped(shape: str, a: float, b: float, length: float, pitch_hz: float) -> tuple[complex, float]:
    """Webster's equation from the wide end to the narrow one by Runge and Kutta: load over ``ρc/S`` and flow out over in."""
    k = 2 * math.pi * pitch_hz / 343

    def area(x: float) -> float:
        return math.pi * ((a + (b - a) * x / length) if shape == "cone" else a * (b / a) ** (x / length)) ** 2

    def slope(x: float, y: tuple[complex, complex]) -> tuple[complex, complex]:
        # Pressure falls by the air's inertia, flow by its springiness (units of ρc).
        return -1j * k * y[1] / area(x), -1j * k * area(x) * y[0]

    y = (_load(k * b) / area(length), 1 + 0j)
    steps = 2000
    h = -length / steps
    for i in range(steps):
        x = length + i * h
        k1 = slope(x, y)
        k2 = slope(x + h / 2, (y[0] + h / 2 * k1[0], y[1] + h / 2 * k1[1]))
        k3 = slope(x + h / 2, (y[0] + h / 2 * k2[0], y[1] + h / 2 * k2[1]))
        k4 = slope(x + h, (y[0] + h * k3[0], y[1] + h * k3[1]))
        y = tuple(y[j] + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) for j in (0, 1))
    return y[0] / y[1] * area(0), 1 / abs(y[1])


def test_the_page_funnel_carries_three_times_as_far_at_1000_hz() -> None:
    now = PAGE.gain
    assert (percent(now.out_bare), percent(now.out)) == (21, 95)
    assert [round(v, 1) for v in (now.load_db, now.aim_db, now.axis_db)] == [6.5, 3.4, 9.8]
    assert round(PAGE.ahead, 1) == PAGE.far_bare * 3.1 == 3.1
    assert round(PAGE.wave_m, 2) == 0.34


def test_low_tones_hardly_get_out_and_a_wave_of_3_m_does_not_notice_the_funnel() -> None:
    assert percent(gain("cone", 24, 40, 200).out_bare) == 1
    low = figures(Funnel(pitch_hz=100))
    assert round(low.ahead, 1) == 1.2
    assert round(low.wave_m, 1) == 3.4
    assert round(figures(Funnel(pitch_hz=200)).wave_m, 1) == 1.7


def test_the_short_formula_for_low_tones_holds_and_a_tone_half_as_high_gets_out_a_quarter_as_well() -> None:
    assert gain("cone", 24, 40, 200).out_bare == pytest.approx(2 * (_k(200) * engine.MOUTH_M) ** 2, rel=0.02)
    assert gain("cone", 24, 40, 100).out_bare == pytest.approx(gain("cone", 24, 40, 200).out_bare / 4, rel=0.02)
    assert [round(gain("cone", 24, 40, hz).axis_db, 1) for hz in (200, 4000)] == [6.8, 14.9]
    # Morland's mile and a half.
    assert round(1.5 * 1.609, 1) == 2.4


def test_high_tones_get_out_by_themselves_and_are_only_aimed() -> None:
    high = figures(Funnel(pitch_hz=4000))
    assert percent(high.gain.out_bare) == 85
    assert round(high.ahead, 1) == 5.6
    assert (round(high.gain.aim_db, 1), round(high.gain.axis_db, 1)) == (14.2, 14.9)
    assert round(high.edge_deg or 0) == 26
    aside = figures(Funnel(pitch_hz=4000, angle_deg=60))
    assert round(aside.far / aside.far_bare, 1) == 0.3


def test_a_flared_funnel_lets_more_out_above_its_cutoff_and_less_below() -> None:
    assert round(FLARED.cutoff_hz or 0) == 245
    assert PAGE.cutoff_hz is None
    assert [percent(gain(shape, 24, 40, 500).out) for shape in engine.SHAPES] == [37, 73]
    assert [percent(gain(shape, 24, 40, 200).out) for shape in engine.SHAPES] == [5, 3]
    # Twice as long, the flare opens half as fast.
    assert figures(Funnel("flared", length_cm=80)).cutoff_hz == pytest.approx((FLARED.cutoff_hz or 0) / 2)


def test_just_above_the_cutoff_the_cone_is_still_ahead_and_from_about_340_hz_the_flare() -> None:
    assert [percent(gain(shape, 24, 40, 300).out) for shape in engine.SHAPES] == [95, 32]
    ahead = [hz for hz in range(100, 4001, 5) if gain("flared", 24, 40, hz).out > gain("cone", 24, 40, hz).out]
    assert ahead == list(range(335, 4001, 5))
    cone, flared = ([gain(shape, 24, 40, hz).out for hz in ahead] for shape in engine.SHAPES)
    assert max(flared) - min(flared) < 0.5 * (max(cone) - min(cone))


def test_the_funnel_resonates_near_300_hz_and_the_gain_drops_and_climbs_again() -> None:
    curve = {hz: gain("cone", 24, 40, hz).axis_db for hz in range(100, 4001, 2)}
    assert 290 < max(curve, key=lambda hz: curve[hz]) < 310
    assert [round(gain("cone", 24, 40, hz).axis_db, 1) for hz in (100, 300, 470, 4000)] == [1.5, 16.3, 8.4, 14.9]
    assert min(db for hz, db in curve.items() if hz > 300) == pytest.approx(curve[470], abs=0.05)
    # Farther than the ratio of the openings, six; and at 500 Hz less than half of it.
    assert round(figures(Funnel(pitch_hz=300)).ahead, 1) == 6.6
    assert figures(Funnel(pitch_hz=500)).ahead < 3


def test_a_narrow_opening_brings_little_even_for_a_wave_shorter_than_its_rim() -> None:
    now = figures(Funnel(opening_cm=6, length_cm=100, pitch_hz=2522))
    assert now.gain.axis_db < 2
    assert now.rim_hz < 2522
    # The page says so (``megaphone-page.tsx``) below a ratio of 1.6: only the smallest opening, 6 cm.
    assert (now.ratio, figures(Funnel(opening_cm=7)).ratio) == pytest.approx((1.5, 1.75))


def test_a_funnel_that_lets_all_out_carries_half_the_ratio_of_the_openings_or_the_whole() -> None:
    assert PAGE.ratio == pytest.approx(6)
    # A large funnel of 1 m on a mouth of 4 mm: the wave long against the mouth, short against the opening.
    a, b, k = 0.002, 0.5, _k(1000)
    alone, wide = _load(k * a), _load(k * b)
    out_bare = 1 - abs((alone - 1) / (alone + 1)) ** 2
    gained = math.sqrt(1 / out_bare * (k * b) ** 2 / wide.real / ((k * a) ** 2 / alone.real))
    assert gained == pytest.approx(b / (2 * a), rel=0.01)
    # And high tones on the page's funnel: the whole ratio, but for what the bare mouth still throws back.
    assert 0.9 * PAGE.ratio < figures(Funnel(pitch_hz=4000)).ahead < PAGE.ratio


@pytest.mark.parametrize("shape", engine.SHAPES)
@pytest.mark.parametrize("pitch", [100.0, 245.0, 300.0, 1000.0, 4000.0])
def test_the_throat_is_websters_equation_solved_in_small_steps(shape: str, pitch: float) -> None:
    resistance, reactance, flow = engine.throat(shape, 0.02, 0.12, 0.4, pitch)
    load, carried = stepped(shape, 0.02, 0.12, 0.4, pitch)
    assert complex(resistance, reactance) == pytest.approx(load, rel=1e-6)
    assert flow == pytest.approx(carried, rel=1e-6)


def test_the_throat_is_olsons_two_formulas_with_their_signs_mended() -> None:
    for pitch in (300.0, 1000.0, 3000.0):
        assert complex(*engine.throat("cone", 0.02, 0.12, 0.4, pitch)[:2]) == pytest.approx(_cone(_k(pitch)), rel=1e-6)
        assert complex(*engine.throat("flared", 0.02, 0.12, 0.4, pitch)[:2]) == pytest.approx(
            _flared(_k(pitch)), rel=1e-6
        )


def test_it_meets_olsons_figure_5_4() -> None:
    # His horns: 58 to 1210 cm² in 25 cm; read off the scan to about 0.05, in units of 41.5/58.
    a, b = (math.sqrt(area / 1e4 / math.pi) for area in (58, 1210))
    seen = {("cone", 350): 0.21, ("cone", 500): 0.18, ("cone", 1000): 0.48, ("cone", 2000): 0.62}
    seen |= {("flared", 720): 0.88, ("flared", 1000): 0.58, ("flared", 6000): 0.73}
    for (shape, pitch), value in seen.items():
        assert engine.throat(shape, a, b, 0.25, pitch)[0] * 41.5 / 58 == pytest.approx(value, abs=0.07)


def test_the_load_and_the_beam_are_the_power_series() -> None:
    for ka in (0.01, 0.37, 1.5, 5.0, 8.8):
        assert complex(*engine._piston(ka)) == pytest.approx(_load(ka), rel=1e-6)


def test_the_power_that_enters_the_funnel_leaves_it() -> None:
    for shape, opening, length, pitch in GRID:
        b = opening / 200
        resistance, _, flow = engine.throat(shape, 0.02, b, length / 100, pitch)
        assert resistance * (b / 0.02) ** 2 == pytest.approx(flow**2 * engine._piston(_k(pitch) * b)[0], rel=1e-9)


def test_no_more_gets_out_than_there_is_and_the_drawings_hold_it() -> None:
    for shape, opening, length, pitch in GRID:
        now = gain(shape, opening, length, pitch)
        assert 0 < now.out_bare < 1
        assert 0 < now.out <= 1
        assert now.aim_db > 0
        assert now.axis_db > 0
        # The chart runs from −5 to 25 dB, the lobe's largest ring is 20.
        assert now.load_db > -5
        assert now.axis_db < 25
        assert 10 ** (now.axis_db / 20) < 20


def test_the_beam_is_the_sum_over_the_opening() -> None:
    # Huygens: strips across a disc of radius 1, each as long as its chord, with their phases.
    for angle in (0.0, 10.0, 25.0, 60.0, 90.0):
        x = _k(2000) * 0.12 * math.sin(math.radians(angle))
        n = 20000
        strips = [(2 * (i + 0.5) / n - 1) for i in range(n)]
        total = sum(math.sqrt(1 - s * s) * cmath.exp(1j * x * s) for s in strips) * 2 / n * 2 / math.pi
        assert engine.beam(0.12, 2000, angle) == pytest.approx(total.real, abs=1e-4)


@pytest.mark.parametrize(
    "change",
    [
        {"shape": "bell"},
        {"opening_cm": 5.9},
        {"opening_cm": 41},
        {"length_cm": 19},
        {"length_cm": 101},
        {"pitch_hz": 99},
        {"pitch_hz": 4001},
        {"angle_deg": -1},
        {"angle_deg": 91},
        {"pitch_hz": math.nan},
    ],
)
def test_it_refuses_funnels_beyond_the_sliders(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Funnel(**change)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    expected = case.expected()
    assert abs(case.measured() - expected) <= case.tolerance * abs(expected)


def test_the_checks_values_as_the_page_states_them() -> None:
    values = {case.key: round(case.measured(), 1) for case in CASES}
    assert values == {"bare": 21.4, "cone": 94.7, "flared": 73.2, "cutoff": 244.5, "rim": 454.9, "edge": 25.8}
