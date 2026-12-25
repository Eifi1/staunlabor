"""Dry ice (``dry_ice.py``): its three curves, what it goes through at each pressure, the warming with its halts, the gas
in the room, the checks, and every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.dryice import CASES
from staunlabor.domain.experiments import dry_ice as e

PAGE = e.Setup()


def _turns_at(bar: float) -> list[float]:
    return [round(c.celsius, 1) for c in e.changes(bar)]


def test_under_the_air_s_pressure_it_goes_straight_to_gas():
    (only,) = e.changes(PAGE.pressure_bar)
    assert (only.before, only.after) == ("solid", "gas")
    # The texts' −78.5 °C.
    assert only.celsius == pytest.approx(-78.4645, abs=1e-4)
    assert round(only.celsius, 1) == -78.5


def test_from_the_triple_point_s_pressure_on_there_is_a_liquid():
    assert len(e.changes(e.TRIPLE_PA / e.BAR_PA)) == 1
    assert len(e.changes(5.17)) == 1
    melts, boils = e.changes(5.18)
    assert (melts.before, melts.after, boils.before, boils.after) == ("solid", "liquid", "liquid", "gas")
    # The texts' 5.18 bar, and "about five times" the air's pressure.
    assert round(e.figures(PAGE).liquid_from_bar, 2) == 5.18
    assert round(e.TRIPLE_PA / e.ATMOSPHERE_PA, 1) == 5.1


def test_the_ice_is_gas_22_degrees_before_it_could_melt():
    assert round(e.TRIPLE_K - e.ZERO_K, 1) == -56.6
    assert round(e.TRIPLE_K - e.ZERO_K - e.changes(1.01325)[0].celsius) == 22


def test_what_the_texts_say_of_other_pressures():
    assert _turns_at(10) == [-56.5, -40.1]
    # A bottle at 20 °C holds 57 bar.
    assert round(e.figures(e.Setup(celsius=20)).own_bar) == 57
    # The melting point hardly moves: a degree and a half up to 70 bar.
    assert e.changes(70)[0].celsius - e.changes(5.18)[0].celsius == pytest.approx(1.4, abs=0.05)
    # At −110 °C the ice's own pressure is a twentieth of the air's.
    assert 1 / (e.figures(PAGE).own_bar * e.BAR_PA / e.ATMOSPHERE_PA) == pytest.approx(22, abs=0.1)


def test_water_s_triple_point_lies_far_below_the_air_s_pressure():
    assert round(e.ATMOSPHERE_PA / e.WATER_TRIPLE_PA) == 166
    assert round(e.WATER_TRIPLE_PA / 100, 1) == 6.1


def test_the_constants_the_legends_name():
    assert round(e.CRITICAL_PA / e.BAR_PA, 1) == 73.8
    assert (e.TRIPLE_K, e.CRITICAL_K, e.MOLAR_KG, e.HALVINGS) == (216.592, 304.1282, 0.0440098, 60)
    assert e.MELTS == (1955.539, 2055.4593)


def test_the_curves_meet_at_the_triple_point_and_only_rise():
    assert e.sublimation_pa(e.TRIPLE_K) == pytest.approx(e.TRIPLE_PA, rel=1e-12)
    # Two fits made apart: 12 Pa between them.
    assert e.vapour_pa(e.TRIPLE_K) == pytest.approx(e.TRIPLE_PA, abs=12)
    assert e.vapour_pa(e.CRITICAL_K) == pytest.approx(e.CRITICAL_PA, rel=1e-12)
    assert e.melting_k(e.TRIPLE_PA) == pytest.approx(e.TRIPLE_K, rel=1e-12)
    ice = [e.sublimation_pa(153.15 + k) for k in range(64)]
    melt = [e.vapour_pa(217 + k) for k in range(88)]
    assert all(b > a for a, b in pairwise(ice + melt))


def test_every_change_lies_on_its_curve():
    for bar in (0.1, 0.5, 1.01325, 5):
        kelvin = e.changes(bar)[0].celsius + e.ZERO_K
        assert e.sublimation_pa(kelvin) == pytest.approx(bar * 1e5, rel=1e-9)
    for bar in (5.2, 10, 57, 70):
        melts, boils = e.changes(bar)
        assert e.vapour_pa(boils.celsius + e.ZERO_K) == pytest.approx(bar * 1e5, rel=1e-9)
        x = (melts.celsius + e.ZERO_K) / e.TRIPLE_K - 1
        assert e.TRIPLE_PA * (1 + 1955.5390 * x + 2055.4593 * x * x) == pytest.approx(bar * 1e5, rel=1e-9)
        assert e.TEMPERATURES_C[0] < melts.celsius <= boils.celsius < e.TEMPERATURES_C[1]


def test_the_warming_halts_at_a_change_and_nothing_is_lost():
    now, seen = PAGE, []
    for _ in range(200):
        now = e.warmed(now, 1.0)
        f = e.figures(now)
        assert f.solid + f.liquid + f.gas == pytest.approx(1)
        assert f.liquid == 0
        seen.append(now.celsius)
    # Thirty steps of a degree stand at the change; then it warms to the end and stays there.
    assert seen.count(e.changes(PAGE.pressure_bar)[0].celsius) == pytest.approx(e.HALT_K, abs=1)
    assert seen[-1] == e.TEMPERATURES_C[1]


def test_one_long_warming_is_many_short_ones():
    for bar in (1.01325, 5.18, 10.0, 70.0):
        for degrees in (0, 20, 45, 60, 90, 130, 300):
            once, bit = e.warmed(replace(PAGE, pressure_bar=bar), degrees), replace(PAGE, pressure_bar=bar)
            for _ in range(20):
                bit = e.warmed(bit, degrees / 20)
            assert bit.celsius == pytest.approx(once.celsius, abs=1e-6)
            assert bit.turned == pytest.approx(once.turned, abs=1e-6)


def test_under_ten_bar_a_puddle_comes_and_goes():
    under = replace(PAGE, pressure_bar=10.0)
    half = e.figures(e.warmed(under, -56.4550 + 110 + 15))
    assert half.solid == pytest.approx(0.5, abs=1e-3)
    assert half.liquid == pytest.approx(0.5, abs=1e-3)
    assert e.figures(replace(under, celsius=-50)).liquid == 1
    assert e.figures(replace(under, celsius=-30)).gas == 1


def test_a_kilogram_becomes_547_litres_850_times_its_space():
    f = e.figures(PAGE)
    assert round(f.gas_l) == 547
    assert f.growth == pytest.approx(850, abs=5)
    assert round(1000 / e.SOLID_KG_M3, 2) == 0.64


def test_the_room_s_share():
    # The texts: 1 kg in a room of 10 m³ is 5.3 %, in 30 m³ 1.8 %; a chain of small helpings comes to the same.
    assert round(100 * e.figures(PAGE).share, 1) == 5.3
    assert round(100 * e.figures(replace(PAGE, room_m3=30.0)).share, 1) == 1.8
    share, helpings = 0.0, 100_000
    for _ in range(helpings):
        share += (1 - share) * e.figures(PAGE).gas_l / 1000 / 10 / helpings
    assert share == pytest.approx(e.figures(PAGE).share, rel=1e-5)
    assert e.figures(e.Setup(ice_kg=10, room_m3=2)).share < 1


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"pressure_bar": 0.05}, "pressure"),
        ({"pressure_bar": 71}, "pressure"),
        ({"celsius": 31}, "temperature"),
        ({"celsius": math.nan}, "temperature"),
        ({"turned": 1.1}, "share turned"),
        ({"ice_kg": 0}, "ice"),
        ({"room_m3": 1}, "room"),
    ],
)
def test_it_refuses_what_lies_outside(change: dict[str, float], message: str):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_it_refuses_to_cool():
    with pytest.raises(ValueError, match="warming"):
        e.warmed(PAGE, -1)


def test_the_harm_is_told_as_the_federal_institute_has_it():
    room = next(case for case in CASES if case.key == "room")
    quotes = " ".join(source.quote for source in room.sources)
    assert "Ab ca. 5 % wirkt CO2 narkotisch" in quotes
    assert "oberhalb von ca. 8 - 10 %" in quotes


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
