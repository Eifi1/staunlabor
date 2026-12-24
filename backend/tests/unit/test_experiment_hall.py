"""The Hall effect's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the copper foil's −9.0 µV,
1.4 mm a second and 24 s; the germanium's 31 mV and 12.5 m a second; the counts of charges and
the 77 million times fewer; copper's 1.4 electrons an atom; the makers' 10 and 7 µV; the pushes
in balance and the width that drops out; the refusals; and the checks.
"""

from __future__ import annotations

from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hall_effect as h

pytestmark = pytest.mark.unit

COPPER = h.Setup()
MM3 = 1e-9


def sold(name: str, field_mt: float = 250.0) -> h.Setup:
    strip = h.STRIPS[name]
    return h.Setup(name, strip.usual_a, field_mt, strip.thickness_um)


def test_the_page_starts_with_the_copper_foil_as_it_is_sold():
    assert sold("copper") == COPPER
    assert (COPPER.current_a, COPPER.field_mt, COPPER.thickness_um) == (12.0, 250.0, 18.0)


def test_twelve_amperes_in_copper_give_nine_microvolts_at_a_millimetre_and_a_half_a_second():
    shown = h.figures(COPPER)
    assert f"{shown.voltage_v * 1e6:.1f}" == "-9.0"
    assert shown.charge == -1
    assert f"{shown.drift_m_s * 1000:.1f}" == "1.4"
    assert f"{shown.along_s:.0f}" == "24" and h.STRIPS["copper"].length_mm == 35.0


def test_thirty_milliamperes_in_p_germanium_give_31_millivolts_at_12_5_metres_a_second():
    shown = h.figures(sold("p_germanium"))
    assert h.STRIPS["p_germanium"].usual_a == 0.030
    assert f"{shown.voltage_v * 1000:.0f}" == "31" and shown.charge == 1
    assert f"{shown.drift_m_s:.1f}" == "12.5"


def test_a_cubic_millimetre_of_p_germanium_has_77_million_times_fewer_carriers_than_copper():
    copper, germanium = h.figures(COPPER).carriers_m3, h.figures(sold("p_germanium")).carriers_m3
    assert f"{copper * MM3:.1e}" == "1.2e+20" and f"{germanium * MM3:.1e}" == "1.5e+12"
    assert f"{copper / germanium / 1e6:.0f}" == "77"


def test_copper_comes_out_at_1_4_electrons_an_atom():
    # Wikipedia, "Drift velocity": 8.94 g/cm³, 63.546 g/mol and 6.022e23 atoms a mole.
    atoms = 8.94e6 / 63.546 * 6.022e23
    assert f"{h.figures(COPPER).carriers_m3 / atoms:.1f}" == "1.4"


def test_two_strips_swing_the_needle_one_way_and_two_the_other():
    signs = {name: h.figures(sold(name)).charge for name in h.STRIPS}
    assert signs == {"copper": -1, "zinc": 1, "n_germanium": -1, "p_germanium": 1}
    for name, sign in signs.items():
        assert h.figures(sold(name)).voltage_v * sign > 0
        assert h.figures(sold(name, -250.0)).voltage_v == -h.figures(sold(name)).voltage_v
        assert h.figures(sold(name, 0.0)).voltage_v == 0


@pytest.mark.parametrize("name", h.STRIPS)
def test_the_edges_push_back_as_hard_as_the_field_and_the_width_drops_out(name: str):
    setup, strip = sold(name), h.STRIPS[name]
    shown = h.figures(setup)
    width = strip.width_mm / 1000
    across = abs(shown.voltage_v) / width
    assert across == pytest.approx(shown.drift_m_s * setup.field_mt / 1000, rel=1e-12)
    # The current put together again from what runs.
    section = width * setup.thickness_um * 1e-6
    current = shown.carriers_m3 * h.ELEMENTARY_C * shown.drift_m_s * section
    assert current == pytest.approx(setup.current_a, rel=1e-12)


def test_half_as_thick_is_twice_the_voltage_and_twice_the_pace():
    thick, thin = h.figures(COPPER), h.figures(replace(COPPER, thickness_um=9.0))
    assert thin.voltage_v == pytest.approx(2 * thick.voltage_v)
    assert thin.drift_m_s == pytest.approx(2 * thick.drift_m_s)
    assert thin.carriers_m3 == thick.carriers_m3


def test_the_foils_maker_names_10_and_7_microvolts_where_the_table_gives_9_0_and_4_8():
    copper, zinc = h.figures(COPPER).voltage_v * 1e6, h.figures(sold("zinc", 300.0)).voltage_v * 1e6
    # The page names the fields beside them: 250 mT for the copper, 300 mT for the zinc.
    assert COPPER.field_mt == 250.0
    assert f"{abs(copper):.1f}" == "9.0" and f"{zinc:.1f}" == "4.8"
    # What the maker's own numbers mean: the table's coefficient is a third smaller.
    makers = 7e-6 * 25e-6 / (12 * 0.3)
    assert f"{1 - h.STRIPS['zinc'].hall_m3_c / makers:.1f}" == "0.3"


def test_the_metals_bear_20_amperes_and_germanium_30_milliamperes():
    assert {name: s.most_a for name, s in h.STRIPS.items()} == {
        "copper": 20.0,
        "zinc": 20.0,
        "n_germanium": 0.030,
        "p_germanium": 0.030,
    }


def test_hall_found_it_eighteen_years_before_the_electron():
    # Wikipedia, "Hall effect": 1879, "Eighteen years before the electron was discovered"; Thomson's year is 1897.
    assert 1897 - 1879 == 18


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"strip": "gold"}, "the strip is copper"),
        ({"strip": "p_germanium"}, "the most this strip bears"),
        ({"current_a": 0.0}, "the most this strip bears"),
        ({"current_a": 20.1}, "the most this strip bears"),
        ({"current_a": float("nan")}, "the most this strip bears"),
        ({"field_mt": 301.0}, "-300 to 300 mT"),
        ({"field_mt": float("nan")}, "-300 to 300 mT"),
        ({"thickness_um": 4.9}, "5 to 1000 micrometres"),
        ({"thickness_um": float("inf")}, "5 to 1000 micrometres"),
    ],
)
def test_refuses_what_no_strip_is(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        replace(COPPER, **change)


def test_the_six_checks_hold():
    shown = {r.key: r for r in results("hall")}
    assert list(shown) == ["copper_foil", "zinc_foil", "copper_carriers", "n_volts", "p_holes", "p_drift"]
    assert all(abs(r.measured - r.expected) <= r.tolerance * abs(r.expected) for r in shown.values())
    assert f"{shown['copper_foil'].measured:.1f}" == "-9.0" and f"{shown['zinc_foil'].measured:.1f}" == "4.8"
    assert f"{shown['copper_carriers'].measured:.3f}" == "1.156"
    assert f"{shown['n_volts'].measured:.1f}" == "-43.2"
    assert f"{shown['p_holes'].measured:.2f}" == "14.97"
    assert f"{shown['p_drift'].measured:.2f}" == "12.51" and f"{shown['p_drift'].expected:.3f}" == "12.495"
    assert [k for k, r in shown.items() if r.derived] == ["p_drift"]
