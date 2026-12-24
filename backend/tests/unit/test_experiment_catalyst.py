"""The catalyst's engine against the chemistry its page states.

Every figure in the page's sentences is asserted here: the barriers, 167 and 107 kJ/mol, and the 49 to 172
of the literature; how much faster the bare gas burns than the course's reactor; half the
CO at 220 °C, 20 % at 200 and 95 % at 250 °C; what the bare gas does at the same heat, eleven months,
eleven minutes and 749 °C; the eleven thousandths of air between the two edges; the oxygen's count at
the sliders' ends; the 5400 channels and their 2.4 m²; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import car_catalyst as engine
from staunlabor.domain.experiments import catalyst_figures

pytestmark = pytest.mark.unit

#: Depcik et al., table 6: the lowest and the highest barrier measured on platinum, kJ/mol.
PLATINUM_KJ = (49.0, 172.0)


def _at(
    temperature_c: float, air_ratio: float = 1.0, time_ms: float = 33.0, wall: engine.Wall = "coated"
) -> engine.CatalystFigures:
    return catalyst_figures(engine.Setup(temperature_c, air_ratio, time_ms, wall))


def _percent(part: float) -> str:
    return f"{100 * part:.0f}"


def test_the_coating_lowers_the_barrier_from_167_to_107_kj_and_the_light_off_from_749_to_220_degrees():
    assert f"{_at(100, wall='bare').barrier_j / 1000:.0f}" == "167"
    assert f"{_at(100).barrier_j / 1000:.0f}" == "107"
    assert f"{_at(100, wall='bare').light_off_c:.0f}" == "749"
    assert f"{_at(100).light_off_c:.0f}" == "220"


def test_the_coating_s_barrier_is_one_choice_within_the_literature_s_49_to_172_kj():
    low, high = PLATINUM_KJ
    assert (f"{low:.0f}", f"{high:.0f}") == ("49", "172")
    # The highest is above the bare gas's own: 107 is no law of platinum.
    assert low < engine.COATED_BARRIER_J / 1000 < _at(100, wall="bare").barrier_j / 1000 < high


def test_the_bare_gas_burns_more_than_twice_as_fast_as_in_the_course_s_reactor():
    # The course: 90 % in 250 ms at 750 °C and in 70 ms at 850 °C.
    factors = [
        math.log(1 - _at(t, time_ms=ms, wall="bare").converted_co) / math.log(0.1) for t, ms in ((750, 250), (850, 70))
    ]
    assert [f"{factor:.1f}" for factor in factors] == ["2.3", "3.5"]


def test_just_above_light_off_some_co_with_a_partner_is_left_too():
    f = _at(245, 0.985)
    # The page's sentence on missing oxygen counts the CO without a partner, not all that is left.
    assert (_percent(1 - f.share_co), _percent(1 - f.converted_co)) == ("43", "48")
    assert _percent(f.converted_no) == "91"


def test_the_coated_wall_lights_off_within_a_few_dozen_degrees():
    assert [_percent(_at(t).converted_co) for t in (100, 200, 250, 300)] == ["0", "20", "95", "100"]
    assert _at(220.2).converted_co == pytest.approx(0.5, abs=1e-3)


def test_heat_alone_takes_eleven_months_at_220_and_eleven_minutes_at_400_degrees():
    assert f"{_at(220).bare_half_s / 86_400 / 30.44:.0f}" == "11"
    assert f"{_at(400).bare_half_s / 60:.0f}" == "11"
    # On the wall the same half is gone in 33 ms: getting on for a thousand million times as fast.
    assert 8e8 < _at(220).bare_half_s / 0.0333 < 9e8


def test_longer_in_the_channel_needs_less_heat():
    assert [f"{_at(100, time_ms=ms).light_off_c:.0f}" for ms in (10, 33, 300)] == ["244", "220", "182"]
    bare = [_at(100, time_ms=ms, wall="bare").light_off_c for ms in (10, 300)]
    assert [f"{t:.0f}" for t in bare] == ["817", "642"]


def test_light_off_is_where_half_the_co_is_gone():
    for wall in ("coated", "bare"):
        for ms in (10.0, 33.0, 300.0):
            at = _at(100, time_ms=ms, wall=wall).light_off_c
            assert _at(at, time_ms=ms, wall=wall).converted_co == pytest.approx(0.5, abs=1e-9)


def test_without_the_coating_no_nitric_oxide_is_converted():
    assert all(_at(t, wall="bare").converted_no == 0 for t in (20, 400, 900))
    assert _percent(_at(900, wall="bare").converted_co) == "100"


def test_only_between_0_995_and_1_0035_is_four_fifths_of_both_converted():
    airs = [0.97 + k / 2000 for k in range(121)]
    both = [a for a in airs if min(_at(400, a).converted_co, _at(400, a).converted_no) >= 0.8 - 1e-9]
    assert f"{min(both):.4f}" == "0.9950" and f"{max(both):.4f}" == "1.0035"
    # In parts of air to one of petrol, at 14.7 for the right mixture, that is the course's "about 0.12".
    assert 0.11 < 14.7 * (max(both) - min(both)) < 0.13


def test_at_the_sliders_ends_40_percent_of_the_co_or_5_percent_of_the_no_finds_a_partner():
    rich, lean = _at(400, 0.97), _at(400, 1.03)
    assert (_percent(rich.converted_co), _percent(rich.converted_no)) == ("40", "100")
    assert (_percent(lean.converted_co), _percent(lean.converted_no)) == ("100", "5")
    assert _percent(_at(400, 0.98).converted_co) == "50" and _percent(_at(400, 1.007).converted_no) == "50"


def test_the_curves_pass_by_the_points_read_from_the_courses_figure():
    # Fig. 5.14: NO at F/A 0.992 and 0.983, CO at 1.017, read to a few per cent.
    assert _at(400, 1 / 0.992).converted_no == pytest.approx(0.48, abs=0.06)
    assert _at(400, 1 / 0.983).converted_no == pytest.approx(0.17, abs=0.06)
    assert _at(400, 1 / 1.017).converted_co == pytest.approx(0.53, abs=0.06)


def test_octane_asks_for_25_oxygen_atoms_in_64_molecules_of_exhaust():
    exhaust = engine.OCTANE_CO2 + engine.OCTANE_H2O + engine.NITROGEN * engine.OCTANE_O2
    assert f"{exhaust:.0f}" == "64" and 2 * engine.OCTANE_O2 == 25
    # Two per cent less air is 0.78 % of oxygen atoms, as many as change hands at λ = 1.
    assert f"{100 * 0.02 * 25 / exhaust:.2f}" == "0.78" == f"{100 * engine.EXCHANGED:.2f}"


def test_the_honeycomb_has_5400_channels_with_2_4_square_metres_of_wall():
    f = _at(100)
    assert f"{f.channels / 100:.0f}" == "54" and f"{f.wall_m2:.1f}" == "2.4"
    pitch = engine.INCH_MM / math.sqrt(engine.CELLS_PER_IN2)
    # The course's table: 75.7 % of the front is open, 62 cells on a square centimetre.
    assert f"{100 * ((pitch - engine.WALL_MM) / pitch) ** 2:.1f}" == "75.7"
    assert f"{100 / pitch**2:.0f}" == "62"
    litres = math.pi / 4 * engine.DIAMETER_MM**2 * engine.LENGTH_MM / 1e6
    assert f"{litres:.2f}" == "0.86"


def test_the_sources_ranges_as_the_page_writes_them():
    # Dryer and Glassman's 1030 to 1230 K; the page's eleven months lie far below.
    assert [f"{kelvin - engine.ZERO_C:.0f}" for kelvin in (1030, 1230)] == ["757", "957"]
    # The course: a washcoat of 10,000 to 40,000 m² a litre on 2.74 m² of wall, several thousand times as much.
    assert 3000 < 10_000 / 2.74 < 40_000 / 2.74 < 15_000
    # Noble metal, 0.8 to 1.8 g a litre: this honeycomb alone, 0.86 litres, holds 0.7 to 1.5 g of the car's 0.8 to 2.
    assert [f"{grams * 0.86:.1f}" for grams in (0.8, 1.8)] == ["0.7", "1.5"]
    # Unburnt petrol's light-off, 260 to 270 °C, is above the CO's.
    assert _at(100).light_off_c < 260
    assert f"{25 / 64.1625:.2f}" == "0.39" and f"{engine.LIGHT_OFF_C + engine.ZERO_C:.0f}" == "493"


def test_the_coated_wall_is_4_47_times_as_fast_at_250_as_at_220_degrees():
    faster = math.exp(engine.COATED_BARRIER_J / engine.GAS * (1 / 493.15 - 1 / 523.15))
    assert f"{faster:.2f}" == "4.47"


def test_what_is_converted_grows_along_the_channel():
    setup = engine.Setup(230)
    parts = [engine.converted(setup, way / 10)[0] for way in range(11)]
    assert parts[0] == 0 and parts == sorted(parts)
    assert parts[-1] == catalyst_figures(setup).converted_co


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"temperature_c": 19}, "20 to 900 °C"),
        ({"temperature_c": math.nan}, "20 to 900 °C"),
        ({"air_ratio": 0.96}, "0.97 to 1.03"),
        ({"air_ratio": 1.04}, "0.97 to 1.03"),
        ({"time_ms": 9}, "10 to 300 ms"),
        ({"time_ms": math.inf}, "10 to 300 ms"),
        ({"wall": "gold"}, "coated or bare"),
    ],
)
def test_what_the_page_cannot_set_is_refused(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_six_checks_hold_and_their_words_state_their_figures():
    found = {r.key: r for r in results("catalyst")}
    assert list(found) == ["reactor", "area", "edge", "warm", "glassman", "missing"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["warm", "glassman", "missing"]
    assert f"{100 * found['reactor'].measured:.1f}" == "99.5"
    assert _percent(found["edge"].measured) == "84"
    assert _percent(found["warm"].expected) == "95"
    assert _percent(found["glassman"].expected) == "98"
    assert _percent(found["missing"].expected) == "50"
