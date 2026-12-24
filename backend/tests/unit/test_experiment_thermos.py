"""The thermos flask's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the four flasks after six hours, 33, 40, 43 and 80 °C;
51 °C after a day; what leaves at the filling, 24.2, 19.3, 15.7 and 2.9 W, and through which way; water from the fridge at
7 °C after six hours and 13 after a day; the air that conducts as well when 99 % of it is gone, and the 18 % left at a
hundred-thousandth; the silver's factor of 83; the outer wall's warmth; the neck's number fitted to the maker's
promise, twice it and none; the gap too narrow for the air to turn over; the outer wall's balance and the day against a
hand's own steps; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import thermos_figures, vacuum_flask

pytestmark = pytest.mark.unit

TEA = vacuum_flask.Flask()
WATER = vacuum_flask.Flask(drink_c=4.0)
BARE, EMPTY, SILVER, BOTH = vacuum_flask.four(TEA)


def whole(value: float) -> str:
    return f"{value:.0f}"


def test_the_page_s_flask():
    assert (TEA.drink_c, TEA.room_c, TEA.pressure_pa, TEA.silvered, TEA.neck_w_k) == (95.0, 20.0, 0.001, True, 0.035)
    assert vacuum_flask.LITRES == 0.9 and vacuum_flask.GAP_M == 0.005 and vacuum_flask.RADIUS_M == 0.04
    # Side and floor: 500 cm². The inner glass is 18 cm tall.
    assert whole(vacuum_flask.AREA_M2 * 1e4) == "500"
    assert whole(100 * vacuum_flask.LITRES / 1000 / (math.pi * vacuum_flask.RADIUS_M**2)) == "18"
    assert TEA == BOTH
    # The gap's air is a hundred-millionth of the room's.
    assert math.isclose(vacuum_flask.VACUUM_PA / vacuum_flask.AIR_PA, 1e-8)


def test_only_empty_and_silvered_together_keep_the_tea_hot():
    after_six = [thermos_figures(flask).six_c for flask in (BARE, EMPTY, SILVER, BOTH)]
    assert [whole(c) for c in after_six] == ["33", "40", "43", "80"]
    assert whole(thermos_figures(BOTH).day_c) == "51"
    # The other three are at the room's temperature after a day, within a degree.
    assert all(thermos_figures(flask).day_c < 21 for flask in (BARE, EMPTY, SILVER))


def test_in_a_gap_of_3_mm_silver_alone_does_less_than_a_vacuum_alone(monkeypatch):
    monkeypatch.setattr(vacuum_flask, "GAP_M", 0.003)
    after_six = [thermos_figures(flask).six_c for flask in (EMPTY, SILVER, BOTH)]
    assert [whole(c) for c in after_six] == ["40", "36", "80"]


def test_what_leaves_at_the_filling_and_by_which_way():
    bare, empty, silver, both = (thermos_figures(flask).start for flask in (BARE, EMPTY, SILVER, BOTH))
    assert [f"{way.total_w:.1f}" for way in (bare, empty, silver, both)] == ["24.2", "19.3", "15.7", "2.9"]
    # Air and bare glass: both ways through the gap. Closing one leaves the other, and more goes by it than before.
    assert f"{bare.radiation_w:.1f}" == "13.2" and f"{bare.gas_w:.1f}" == "8.4"
    assert f"{empty.radiation_w:.1f}" == "16.6" and f"{silver.gas_w:.1f}" == "12.8"
    assert empty.gas_w < 0.01 and f"{silver.radiation_w:.2f}" == "0.23"
    # Both closed: 0.3 W through the gap, 2.6 past it, nine tenths.
    assert f"{both.radiation_w:.1f}" == "0.3" and both.gas_w < 0.01
    assert f"{both.neck_w:.1f}" == "2.6" and whole(100 * both.neck_w / both.total_w) == "89"
    # The outer wall: hot to the touch, or hardly warmer than the room.
    assert whole(bare.wall_c) == "63" and whole(both.wall_c) == "21"


def test_the_cold_stays_as_the_warmth_does():
    cold = thermos_figures(WATER)
    assert whole(cold.six_c) == "7" and whole(cold.day_c) == "13"
    assert all(way < 0 for way in (cold.start.radiation_w, cold.start.gas_w, cold.start.neck_w))
    # After a day tea and water have come nearly the same share of the way to the room: 59 and 58 %.
    assert whole(100 * (95 - thermos_figures(TEA).day_c) / 75) == "59"
    assert whole(100 * (cold.day_c - 4) / 16) == "58"
    # The maker promises at most 9 °C after six hours; the neck's number was fitted to the hot promise alone.
    assert cold.six_c < vacuum_flask.PROMISED_COLD_C == 9.0
    # As warm as the room, nothing flows.
    still = thermos_figures(vacuum_flask.Flask(drink_c=20.0))
    assert still.start.total_w == 0.0 and still.day_c == 20.0


def test_the_neck_is_fitted_to_the_maker_s_promise():
    assert vacuum_flask.PROMISED_HOT_C == 80.0
    low, high = 0.0, 0.2
    for _ in range(40):
        middle = (low + high) / 2
        if vacuum_flask.after(replace(TEA, neck_w_k=middle), 6) > vacuum_flask.PROMISED_HOT_C:
            low = middle
        else:
            high = middle
    assert whole(low * 1000) == "35"
    # Twice as much past the gap: 69 °C; nothing past it: 93 °C.
    assert whole(vacuum_flask.after(replace(TEA, neck_w_k=0.07), 6)) == "69"
    assert whole(vacuum_flask.after(replace(TEA, neck_w_k=0.0), 6)) == "93"


def test_thin_air_conducts_as_well_as_dense_until_hardly_any_is_left():
    dense = vacuum_flask.gas_w_m2_k(vacuum_flask.AIR_PA)
    # 99 % pumped out: it still conducts more than 99 % as well, and the silvered flask is as bad as before.
    assert vacuum_flask.gas_w_m2_k(1000.0) / dense > 0.99
    assert whole(vacuum_flask.after(replace(TEA, pressure_pa=1000.0), 6)) == "43"
    # A hundred-thousandth left, 1 Pa: 18 %; the tea 67 °C; a millionth, 0.1 Pa: 78 °C.
    assert whole(100 * vacuum_flask.gas_w_m2_k(1.0) / dense) == "18"
    assert whole(vacuum_flask.after(replace(TEA, pressure_pa=1.0), 6)) == "67"
    assert whole(vacuum_flask.after(replace(TEA, pressure_pa=0.1), 6)) == "78"
    # Lasance's 65 nm between two collisions grow to 6.5 mm at 1 Pa: longer than the gap of 5 mm.
    path_m = vacuum_flask.FREE_PATH_M * vacuum_flask.AIR_PA / 1.0
    assert f"{path_m * 1000:.1f}" == "6.5" and path_m > vacuum_flask.GAP_M
    # Pumping never lets more through, whatever is on the walls.
    for flask in (EMPTY, BOTH):
        after = [vacuum_flask.after(replace(flask, pressure_pa=10.0**power), 6) for power in range(5, -4, -1)]
        assert after == sorted(after)


def test_silver_against_glass():
    assert vacuum_flask.GLASS == 0.91 and vacuum_flask.SILVER == 0.02
    assert vacuum_flask.effective(1.0) == 1.0
    assert whole(1 / vacuum_flask.effective(vacuum_flask.SILVER)) == "99"
    assert f"{1 / vacuum_flask.effective(vacuum_flask.GLASS):.3f}" == "1.198"
    assert whole(vacuum_flask.effective(0.91) / vacuum_flask.effective(0.02)) == "83"


def test_the_air_in_so_narrow_a_gap_does_not_turn_over():
    """The Rayleigh number ``g·ΔT·d³/(T·ν·α)`` with air's numbers at 300 K, even for the whole 75 K across the gap."""
    rayleigh = 9.81 * 75 * vacuum_flask.GAP_M**3 / (300 * 1.57e-5 * 2.2e-5)
    assert rayleigh < 1000 < 1708


def test_what_crosses_the_gap_leaves_the_outer_wall():
    for flask in (BARE, EMPTY, SILVER, BOTH, WATER, vacuum_flask.Flask(drink_c=0.0, room_c=40.0, pressure_pa=10.0)):
        way = vacuum_flask.losses(flask, flask.drink_c)
        given = vacuum_flask.OUTSIDE_W_M2_K * vacuum_flask.AREA_M2 * (way.wall_c - flask.room_c)
        assert way.radiation_w + way.gas_w == pytest.approx(given, rel=1e-9)
        assert min(flask.drink_c, flask.room_c) <= way.wall_c <= max(flask.drink_c, flask.room_c)


def test_the_day_follows_the_losses_stepped_by_hand():
    """Euler's rule in steps of ten seconds over six hours."""
    for flask in (BARE, BOTH, WATER):
        temp = flask.drink_c
        for _ in range(6 * 360):
            temp -= 10 * vacuum_flask.losses(flask, temp).total_w / vacuum_flask.HEAT_J_K
        assert vacuum_flask.after(flask, 6) == pytest.approx(temp, abs=0.02)


def test_dewar_s_own_figure():
    """1893, liquid oxygen: a high vacuum cut the evaporation to a fifth."""
    assert vacuum_flask.DEWAR_VACUUM == 1 / 5


def test_it_refuses_what_the_page_cannot_ask():
    for bad, words in (
        ({"drink_c": 96.0}, "the drink is"),
        ({"drink_c": math.nan}, "the drink is"),
        ({"room_c": 41.0}, "the room is"),
        ({"pressure_pa": 0.0}, "the gap holds"),
        ({"neck_w_k": 0.3}, "neck and stopper"),
    ):
        with pytest.raises(ValueError, match=words):
            vacuum_flask.Flask(**bad)
    for hours in (0, 25):
        with pytest.raises(ValueError, match="1 to 24"):
            vacuum_flask.course(TEA, hours)
    with pytest.raises(ValueError, match="the drink is"):
        vacuum_flask.losses(TEA, 100.0)
    for grey in (0.0, 1.1, math.nan):
        with pytest.raises(ValueError, match="an emissivity"):
            vacuum_flask.effective(grey)


def test_the_checks_agree_with_their_words():
    shown = {r.key: r for r in results("thermos")}
    assert list(shown) == ["silver", "glass", "thin", "promise", "cold", "day"]
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert f"{shown['silver'].expected:.3f}" == "0.313" and f"{shown['glass'].expected:.1f}" == "16.6"
    assert f"{shown['thin'].expected:.1f}" == "30.8" and f"{shown['promise'].measured:.1f}" == "79.9"
    assert f"{shown['cold'].expected:.1f}" == "7.1" and f"{shown['day'].expected:.1f}" == "50.9"
    assert f"{shown['day'].measured:.1f}" == "50.8"
    assert [r.key for r in shown.values() if r.derived] == ["cold", "day"]
