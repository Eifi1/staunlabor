"""The bird on the wire (the page ``birdwire``): the figures its texts state, the bird beside its wire against the divided
current, and what a second contact does."""

import dataclasses
import itertools
import math

import pytest

from staunlabor.domain.checks.birdwire import CASES
from staunlabor.domain.experiments import bird_on_wire as engine
from staunlabor.domain.experiments import birdwire_figures

pytestmark = pytest.mark.unit

PAGE = engine.Perch()


def at(**changes):
    return birdwire_figures(dataclasses.replace(PAGE, **changes))


def test_the_page_starts_with_3_8_millivolts_between_the_feet_and_11_5_kilovolts_under_them():
    f = at()
    assert (PAGE.current_a, PAGE.feet_cm, PAGE.line_kv, PAGE.bird_kohm) == (200.0, 5.0, 20.0, 44.4)
    assert f"{f.feet_v * 1000:.1f}" == "3.8"
    assert f"{f.earth_v / 1000:.1f}" == "11.5"
    assert f"{f.between_ohm * 1e6:.0f}" == "19"
    assert f"{f.ohm_m * 1000:.2f}" == "0.38"
    # "Three million times" less.
    assert 2.5e6 < f.earth_v / f.feet_v < 3.5e6


def test_it_drives_less_than_a_ten_millionth_of_an_ampere_and_charging_some_40_millionths():
    f = at()
    assert f"{f.feet_a * 1e6:.3f}" == "0.086"
    assert f"{f.charge_a * 1e6:.0f}" == "40"
    assert 400 < f.charge_a / f.feet_a < 500
    # The eagle breathed faster at some 150 times as much.
    assert 150 < engine.BREATH_A / f.charge_a < 160
    assert f.bird_a == f.charge_a and f.level == "calm"


def test_one_would_need_some_twenty_metres_of_wire_for_a_battery_s_voltage():
    f = at()
    assert f"{f.battery_m:.1f}" == "19.7"
    assert PAGE.current_a * f.ohm_m * f.battery_m == pytest.approx(1.5)
    assert at(current_a=0.0).battery_m is None
    assert at(current_a=0.0).feet_v == 0.0


def test_touching_the_earth_or_the_next_conductor_drives_260_and_450_milliamperes_in_this_model():
    earth, other = at(touch="earth"), at(touch="other")
    assert f"{earth.bird_a * 1000:.0f}" == "260"
    assert f"{other.bird_a * 1000:.0f}" == "450"
    assert earth.level == other.level == "cramp"
    # "Some 40 times" what the eagle breathed faster at.
    assert f"{earth.bird_a / engine.BREATH_A:.0f}" == "41"
    # The feet and what lies between them have not changed.
    assert earth.feet_v == other.feet_v == at().feet_v


def test_the_eagle_s_resistance_is_280_volts_over_6_3_milliamperes():
    assert engine.BREATH_A == 0.0063 and engine.CRAMP_A == 0.009
    assert f"{280 / engine.BREATH_A / 1000:.1f}" == "44.4"
    assert 400 / (PAGE.bird_kohm * 1000) == pytest.approx(engine.CRAMP_A, rel=2e-3)


def test_on_the_wire_alone_no_setting_reaches_the_eagle_s_6_3_milliamperes():
    most = []
    for wire, (_, amperes, _) in engine.WIRES.items():
        ends = itertools.product((0.0, amperes), engine.FEET_CM, engine.LINE_KV, engine.BIRD_KOHM)
        for current_a, feet_cm, line_kv, bird_kohm in ends:
            f = birdwire_figures(engine.Perch(wire, current_a, feet_cm, line_kv, bird_kohm))
            assert f.level == "calm"
            # Even both together.
            assert f.feet_a + f.charge_a < engine.BREATH_A / 5
            most.append(f.feet_v)
    # Never as much as a tenth of a volt between the feet.
    assert max(most) < 0.1
    assert f"{max(most) * 1000:.0f}" == "61"


def test_the_bird_s_resistance_hardly_changes_the_voltage_between_its_feet():
    hen, high = at(bird_kohm=0.8), at(bird_kohm=100.0)
    assert hen.feet_v == pytest.approx(high.feet_v, rel=1e-7)
    # The bird and the wire together carry the line's current.
    for f, ohms in ((hen, 800.0), (high, 100_000.0)):
        assert f.feet_v / f.between_ohm + f.feet_v / ohms == pytest.approx(PAGE.current_a, rel=1e-12)


def test_a_tenfold_line_voltage_changes_the_charging_but_nothing_between_the_feet():
    f, high = at(), at(line_kv=200.0)
    assert high.feet_v == f.feet_v
    assert high.charge_a == pytest.approx(10 * f.charge_a)


def test_a_house_line_s_400_volts_lie_under_the_eagle_s_marks_to_earth_and_at_the_second_between_wires():
    assert at(line_kv=0.4, touch="earth").level == "calm"
    assert at(line_kv=0.5, touch="earth").level == "breath"
    assert at(line_kv=0.4, touch="other").level == "cramp"


def test_the_conductors_are_8_14_and_28_millimetres_thick():
    assert [round(at(wire=w, current_a=0.0).wire_mm) for w in engine.WIRES] == [8, 14, 28]
    # A 50 Hz voltage charges the bird a hundred times a second, up and down.
    assert engine.GRID_HZ == 50.0 and engine.BIRD_RADIUS_M == 0.1
    farads = 4 * math.pi * engine.EPS0 * engine.BIRD_RADIUS_M
    assert f"{farads * 1e12:.0f}" == "11"


@pytest.mark.parametrize(("wire", "current_a", "says"), [("middle", 200.0, "1.7"), ("thick", 910.0, "5.6")])
def test_the_magnetic_field_left_out_would_add_some_millivolts_too(wire, current_a, says):
    """The flux between the conductor's surface and a body 10 cm above it, through the loop of legs and wire."""
    f = birdwire_figures(engine.Perch(wire=wire, current_a=current_a))
    flux = 2e-7 * current_a * 0.05 * math.log(0.1 / (f.wire_mm / 2000))
    added = 2 * math.pi * 50 * flux
    assert f"{added * 1000:.1f}" == says
    assert 0.3 < added / f.feet_v < 2


@pytest.mark.parametrize(
    ("changes", "says"),
    [
        ({"wire": "rope"}, "thin, middle or thick"),
        ({"touch": "tree"}, "the earth or the other"),
        ({"current_a": -1.0}, "0 to 365 A"),
        ({"current_a": 366.0}, "0 to 365 A"),
        ({"feet_cm": 0.5}, "cm between the feet"),
        ({"line_kv": 400.0}, "kV between"),
        ({"bird_kohm": 0.5}, "kilohms"),
        ({"bird_kohm": math.nan}, "kilohms"),
    ],
)
def test_no_bird_sits_like_this(changes, says):
    with pytest.raises(ValueError, match=says):
        dataclasses.replace(PAGE, **changes)


def test_the_checks_hold_and_give_the_figures_their_words_state():
    found = {c.key: (c.expected(), c.measured(), c.tolerance) for c in CASES}
    for expected, measured, tolerance in found.values():
        assert measured == pytest.approx(expected, rel=tolerance)
    assert f"{found['feet'][0] * 1000:.0f}" == "10"
    assert f"{CASES[0].setting['current_a']:.0f}" == "263"
    assert f"{found['full_load'][0] * 1000:.2f}" == "3.91"
    assert f"{0.0262 * 3.281:.3f}" == "0.086"
    assert f"{found['hen'][0] * 1e6:.1f}" == "25.6"
    assert f"{0.337 / 3048 * 1e6:.1f}" == "110.6"
    assert f"{found['charging'][1] * 1e6:.0f}" == "350"
    assert f"{found['charging'][1] * 1.2e6:.0f}" == "419"
    assert f"{found['eagle'][1] * 1000:.1f}" == "11.3"
    assert f"{found['phases'][0]:.0f}" == "11547"
