"""Drinking water from the sea: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 28 bar for sea water; 53 litres of a hundred at 60 bar and half at twice the
osmotic pressure, 56; 74 grams of salt a litre in the brine, whatever the water; 1.1, 1.7, 2.2 and 3.9 kWh a cubic metre; the
410 metres; the thriftiest pressures, 34.5 bar with the exchanger and 56 without; and the checks' figures. The least work is held
to a sum under the curve, the piston to a Runge-Kutta run of its equation.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import seawater as checks
from staunlabor.domain.experiments import reverse_osmosis as e
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

#: Aumesquet-Carreto and others 2022, §1: "the conventional treatment of surface and groundwater requires about 0.37 and 0.48
#: kWh/m3, respectively"; these stand in the page's bars (``seawater-views.tsx``).
SURFACE_KWH, GROUND_KWH = 0.37, 0.48
#: Wikipedia, "Reverse osmosis": "Sea-water RO (SWRO) desalination requires around 3 kWh/m3, much higher than those required for
#: other forms of water supply".
WHOLE_KWH = 3.0
#: The same, further up: "seawater RO systems typically require 2.9-5.5 kWh/m3"; and Aumesquet-Carreto and others 2022, §1: "the
#: total energy consumption of SWRO plants is higher than 3 kWh/m3".
WHOLE_RANGE_KWH = (2.9, 5.5)
#: The same: "40–82 bar (600–1200 psi) for seawater".
PLANTS_BAR = (40, 82)


def _at(pressure_bar: float, exchanger: bool = True, salt_g_l: float = 35.0) -> e.PushFigures:
    return e.figures(e.Push(salt_g_l, pressure_bar, exchanger))


def _known(value: float | None) -> float:
    assert value is not None
    return value


def test_sea_water_pushes_back_with_28_bar():
    assert f"{e.figures(e.Push()).osmotic_bar:.1f}" == "28.2"
    assert e.PARTICLES == 1.9 and pytest.approx(25) == e.KELVIN - 273.15


def test_below_the_osmotic_pressure_nothing_comes_and_nothing_has_a_price():
    weak = _at(28.2)
    assert (weak.won, weak.brine_g_l, weak.done_s) == (0.0, 35.0, 0.0)
    assert weak.least_kwh is None and weak.single_kwh is None and weak.plant_kwh is None
    assert e.stroke(e.Push(pressure_bar=28.2), 100.0) == e.Stroke(0.0, 35.0, weak.osmotic_bar)
    # Just above it hardly anything comes, and the page says so.
    assert 0 < _at(28.3).won < 0.01


def test_60_bar_win_53_litres_of_a_hundred_and_leave_a_brine_of_74_grams():
    shown = _at(60)
    assert f"{100 * shown.won:.0f}" == "53" and f"{shown.brine_g_l:.0f}" == "74"
    # A little over twice the sea's salt.
    assert 2.1 < shown.brine_g_l / 35 < 2.2


def test_twice_the_osmotic_pressure_wins_half_and_no_pressure_wins_all():
    osmotic = _at(60).osmotic_bar
    assert _at(2 * osmotic).won == pytest.approx(0.5) and f"{2 * osmotic:.1f}" == "56.4"
    # The share left is the osmotic pressure over the push: above naught for any push.
    assert [1 - _at(p).won for p in (40.0, 80.0)] == pytest.approx([osmotic / 40, osmotic / 80])


def test_the_pressure_alone_sets_how_salty_the_brine_ends_up():
    assert [_at(60, salt_g_l=s).brine_g_l for s in (5.0, 20.0, 35.0, 45.0)] == pytest.approx([74.4456] * 4, abs=1e-4)


def test_the_brine_holds_all_the_salt_and_pushes_back_as_hard_as_the_piston():
    for pressure in (30.0, 60.0, 80.0):
        push, shown = e.Push(pressure_bar=pressure), _at(pressure)
        assert shown.brine_g_l * (1 - shown.won) == pytest.approx(35.0)
        assert e.stroke(push, 1000.0).counter_bar == pytest.approx(pressure)


def test_the_least_work_is_the_area_under_the_curve():
    for pressure in (30.0, 56.4, 80.0):
        shown, steps = _at(pressure), 20_000
        slice_ = shown.won / steps
        area = sum(e.counter_bar(35.0, (i + 0.5) * slice_) for i in range(steps)) * slice_
        # 1 bar on 1 m³ is 10⁵ J, and 1 kWh is 3.6·10⁶.
        assert shown.least_kwh == pytest.approx(area / shown.won * 1e5 / 3.6e6, rel=1e-6)


def test_the_four_prices_at_60_bar():
    shown, wasted = _at(60), _at(60, exchanger=False)
    prices = (shown.least_kwh, shown.single_kwh, shown.plant_kwh, wasted.plant_kwh)
    assert [f"{_known(v):.1f}" for v in prices] == ["1.1", "1.7", "2.2", "3.9"]
    assert SURFACE_KWH < GROUND_KWH < _known(shown.least_kwh) and _known(shown.plant_kwh) < WHOLE_KWH
    # The plant's bar runs from 3 to 5.5; the one without an exchanger lies within.
    assert round(WHOLE_RANGE_KWH[0]) == WHOLE_KWH < _known(wasted.plant_kwh) < WHOLE_RANGE_KWH[1]
    for language in ("de-CH", "en", "es", "fr", "it", "hu", "zh"):
        steps = words_of(language)["experiments"]["seawater"]["sweet"]["steps"]
        assert "5.5 kWh" in steps.replace(",", ".").replace("\u00a0", " ")
    assert e.PUMP == 0.8 and e.EXCHANGER == 0.95
    assert PLANTS_BAR[0] <= 60 <= PLANTS_BAR[1]


def test_the_plant_pays_for_the_push_on_all_water_less_what_the_exchanger_hands_on():
    for exchanger, part in ((True, 0.95), (False, 0.0)):
        shown = _at(60, exchanger)
        pumped = 60.0 - part * 60.0 * (1 - shown.won)
        assert shown.plant_kwh == pytest.approx(pumped / 0.8 / shown.won / 36)


def test_the_least_energy_would_lift_the_water_410_metres():
    assert round(_known(_at(60).least_kwh) * 3.6e6 / (1000 * 9.81), -1) == 410


def test_at_half_the_least_work_is_1_09_and_one_pressure_1_57():
    half = _at(2 * _at(60).osmotic_bar)
    assert f"{half.least_kwh:.2f}" == "1.09" and f"{half.single_kwh:.2f}" == "1.57"


def _thriftiest(exchanger: bool) -> float:
    pressures = [28.3 + 0.1 * i for i in range(517)]
    return min(pressures, key=lambda p: _known(_at(p, exchanger).plant_kwh))


def test_the_thriftiest_pressure_is_34_5_bar_with_the_exchanger_and_twice_the_osmotic_one_without():
    best = _thriftiest(True)
    shown = _at(best)
    assert f"{best:.1f}" == "34.5" and f"{shown.plant_kwh:.1f}" == "1.5" and f"{100 * shown.won:.0f}" == "18"
    # The sea water drawn in for a cubic metre of fresh water, there and at 60 bar.
    assert f"{1 / shown.won:.1f}" == "5.5" and f"{1 / _at(60).won:.1f}" == "1.9"
    assert _thriftiest(False) == pytest.approx(2 * shown.osmotic_bar, abs=0.06)
    assert f"{_thriftiest(False):.0f}" == "56"


def test_the_piston_follows_its_equation():
    for salt, pressure in ((35.0, 60.0), (5.0, 80.0), (45.0, 38.0)):
        push = e.Push(salt, pressure)

        def rate(won: float, salt: float = salt, pressure: float = pressure) -> float:
            return (pressure - e.counter_bar(salt, won)) / e.PACE_BAR_S

        won, step = 0.0, 0.001
        for _ in range(4000):
            a = rate(won)
            b = rate(won + step / 2 * a)
            c = rate(won + step / 2 * b)
            won += step / 6 * (a + 2 * b + 2 * c + rate(won + step * c))
        assert e.stroke(push, 4.0).won == pytest.approx(won, rel=1e-8)


def test_the_piston_slows_down_and_stands_after_all_but_0_2_per_cent():
    push, end = e.Push(), _at(60)
    ways = [e.stroke(push, t).won for t in (0.0, 4.0, 8.0, 12.0, 16.0)]
    gains = [b - a for a, b in itertools.pairwise(ways)]
    assert ways[0] == pytest.approx(0, abs=1e-15) and gains == sorted(gains, reverse=True)
    assert e.stroke(push, end.done_s - 1e-6).won == pytest.approx(0.998 * end.won, rel=1e-6)
    assert e.stroke(push, end.done_s).won == end.won
    assert f"{100 * (1 - e.DONE):.1f}" == "0.2"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"salt_g_l": 4.9}, "5 to 45 grams"),
        ({"salt_g_l": math.nan}, "5 to 45 grams"),
        ({"pressure_bar": 80.1}, "10 to 80 bar"),
        ({"pressure_bar": math.inf}, "10 to 80 bar"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_offer(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        e.Push(**change)


def test_it_refuses_a_time_before_the_push():
    with pytest.raises(ValueError, match="naught or more"):
        e.stroke(e.Push(), -1.0)


def test_every_check_holds_and_says_what_its_words_say():
    found = {result.key: result for result in results("seawater")}
    assert list(found) == [case.key for case in checks.CASES]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert [key for key, result in found.items() if result.derived] == ["without", "exchanger"]
    expected = {key: result.expected for key, result in found.items()}
    assert (expected["osmotic"], expected["brine"], expected["least"], expected["single"]) == (27.0, 70.0, 1.06, 1.6)
    assert f"{expected['without']:.2f}" == "3.81" and f"{expected['exchanger']:.2f}" == "2.09"
    page = {key: f"{result.measured:.2f}" for key, result in found.items()}
    assert page == {
        "osmotic": "28.21",
        "brine": "70.00",
        "least": "1.09",
        "single": "1.57",
        "without": "3.85",
        "exchanger": "2.02",
    }


def test_the_checks_settings_are_the_pressures_of_their_words():
    tsai = 0.589 * e.SALT_G_MOL
    assert f"{tsai:.1f}" == "34.4"
    assert f"{e.counter_bar(tsai, 0.51):.1f}" == "56.6" and f"{e.counter_bar(tsai, 0.5):.1f}" == "55.5"
    assert f"{0.095 / 0.51:.2f}" == "0.19" and 0.095 / 0.5 == 0.19


def test_the_study_s_own_formula_gives_less_than_the_figure_it_states():
    """Tsai and others' eq. 5 with their Table 1 (99 % of the salt held back) and the cleaning, at half the water won."""
    osmotic = 1.9 * 0.589 * e.GAS_J_MOL_K * 298 / 100
    own = 0.99 * osmotic * (1 - 0.95 * 0.5) / (0.8 * 0.5 * 0.5) / 36 + 0.095 / 0.5
    assert own == pytest.approx(2.19, abs=0.005) and own < 2.28
