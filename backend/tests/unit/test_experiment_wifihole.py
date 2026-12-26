"""The dead spot in the room: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the patch of 60 cm by 40 cm in a room of 5 m by 4 m; 12.3 cm
of wavelength in channel 6 and 5.8 cm in channel 36, half of it 6.15 cm and 2.9 cm; the 39 % and 25 % that concrete and
plasterboard send back head on; the thirteen waves; −96.5 dBm at the start, where the direct wave alone would give −76.3;
back after 1.5 cm to the left and 8 cm to either side, and at 12.5 cm on the patch 189 % of the direct wave; 16 % of the patch dead, 7 % with plasterboard, 1 % with two
antennas 12 cm apart; nothing dead without the loss of 45 dB; the dead spot there with the waves reflected three times
too; the refusals; and the checks.
"""

from __future__ import annotations

import cmath
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wifi_dead_spot as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()


def level_map(setup: engine.Setup) -> list[float]:
    """The page's map: the level at the middle of every cell of half a centimetre."""
    across, up = (round(2 * side) for side in engine.PATCH_CM)
    return [engine.level_dbm(setup, (i + 0.5) / 2, (j + 0.5) / 2) for j in range(up) for i in range(across)]


def share(setup: engine.Setup) -> float:
    """The part of the map in which the connection breaks off."""
    levels = level_map(setup)
    return sum(level < engine.HOLDS_DBM for level in levels) / len(levels)


def test_the_page_starts_in_a_dead_spot_a_hundredth_as_strong_as_the_direct_wave_alone():
    f = engine.figures(PAGE)
    assert f"{f.level_dbm:.1f}" == "-96.5" and f"{f.alone_dbm:.1f}" == "-76.3" and not f.holds
    assert engine.HOLDS_DBM == -82
    assert 0.009 < 10 ** ((f.level_dbm - f.alone_dbm) / 10) < 0.01
    # A tenth of the amplitude is left.
    assert round(100 * 10 ** ((f.level_dbm - f.alone_dbm) / 20)) == 10
    assert f"{f.direct_m:.2f}" == "3.59"


def _against_the_direct_wave(x_cm: float, y_cm: float) -> list[complex]:
    arrows = [w.share * cmath.exp(1j * math.tau * w.turns) for w in engine.waves(PAGE, x_cm, y_cm)]
    return [arrow / arrows[0] for arrow in arrows]


def test_in_the_dead_spot_only_the_echoes_sum_is_opposite_to_the_direct_wave():
    echoes = _against_the_direct_wave(PAGE.x_cm, PAGE.y_cm)[1:]
    together = sum(echoes)
    assert 0.97 < abs(together) < 1
    assert abs(math.degrees(cmath.phase(-together))) < 6
    # Hardly any single echo is: the page speaks of all of them together.
    assert sum(abs(math.degrees(cmath.phase(-echo))) < 10 for echo in echoes) == 3


def test_at_the_strong_place_most_arrows_point_roughly_the_same_way():
    turned = [abs(math.degrees(cmath.phase(arrow))) for arrow in _against_the_direct_wave(12.5, PAGE.y_cm)]
    assert len(turned) == 13 and sum(angle < 42 for angle in turned) == 9 and sum(angle > 100 for angle in turned) == 4


def test_a_little_further_on_the_connection_is_back():
    f = engine.figures(PAGE)
    assert f.back_cm == pytest.approx(-1.5, abs=1e-9)
    there = engine.level_dbm(PAGE, PAGE.x_cm + f.back_cm, PAGE.y_cm)
    assert there >= engine.HOLDS_DBM > engine.level_dbm(PAGE, PAGE.x_cm + f.back_cm + 0.1, PAGE.y_cm)
    line = engine.level_line(PAGE)
    best = max(range(len(line)), key=line.__getitem__)
    assert best == 125 and f"{line[best]:.1f}" == "-70.4"
    # Better there than without any wall: the sum is 1.89 times the direct wave.
    over = line[best] - engine.alone_dbm(PAGE, 12.5, PAGE.y_cm)
    assert round(100 * 10 ** (over / 20)) == 189
    # A hand's breadth, 8 cm, to either side it holds as well.
    assert all(engine.level_dbm(PAGE, PAGE.x_cm + way, PAGE.y_cm) >= engine.HOLDS_DBM for way in (-8, 8))


def test_the_waves_are_twelve_and_six_centimetres_long():
    assert f"{100 * engine.wavelength_m('2.4'):.1f}" == "12.3" and f"{50 * engine.wavelength_m('2.4'):.2f}" == "6.15"
    assert f"{100 * engine.wavelength_m('5'):.1f}" == "5.8" and f"{50 * engine.wavelength_m('5'):.1f}" == "2.9"


def test_with_one_wall_the_dips_lie_half_a_wavelength_apart_with_four_less_evenly():
    for band in engine.BANDS_MHZ:
        dips = engine.figures(replace(PAGE, walls="one", band=band)).dips_cm
        assert dips == pytest.approx(50 * engine.wavelength_m(band), rel=0.002)
    assert f"{engine.figures(PAGE).dips_cm:.1f}" == "8.1"
    line = engine.level_line(PAGE)
    dips = [k / 10 for k in range(1, 600) if line[k] < line[k - 1] and line[k] <= line[k + 1]]
    gaps = [b - a for a, b in itertools.pairwise(dips)]
    assert min(gaps) < 5.5 and max(gaps) > 16


def test_walls_send_back_two_fifths_and_a_quarter_upside_down():
    assert f"{engine.reflection(1.0, engine.PERMITTIVITY['concrete']):.2f}" == "-0.39"
    assert f"{engine.reflection(1.0, engine.PERMITTIVITY['plasterboard']):.2f}" == "-0.25"
    # The flatter the wave meets the wall, the more comes back, all of it along the wall.
    shares = [abs(engine.reflection(math.cos(math.radians(d)), 5.24)) for d in range(0, 91, 10)]
    assert shares == sorted(shares) and shares[-1] == pytest.approx(1)


def test_leaving_out_the_walls_conductivity_changes_less_than_a_hundredth():
    # P.2040-4's (58) and (59) for concrete at 2.437 GHz.
    lossy = 5.24 - 1j * 17.98 * 0.0462 * 2.437**0.7822 / 2.437
    root = lossy**0.5
    assert abs(abs((1 - root) / (1 + root)) - abs(engine.reflection(1.0, 5.24))) < 0.01


def test_thirteen_waves_arrive_one_direct_four_off_one_wall_eight_off_two():
    here = engine.waves(PAGE, PAGE.x_cm, PAGE.y_cm)
    assert [sum(w.bounces == n for w in here) for n in (0, 1, 2)] == [1, 4, 8]
    assert here[0].share == 1 and here[0].way_m == min(w.way_m for w in here)
    assert all(w.share < 0 for w in here if w.bounces == 1) and all(w.share > 0 for w in here if w.bounces == 2)
    assert max(abs(w.share) for w in here[1:]) < 0.4
    # An image stands as far behind the wall as the router before it.
    assert {(w.x_m, w.y_m) for w in here if w.bounces == 1} == {(-0.5, 1.8), (9.5, 1.8), (0.5, -1.8), (0.5, 6.2)}


def test_the_field_is_nothing_on_a_wall_that_sends_all_back(monkeypatch):
    # A mirror of metal: a wave that swings along it cannot be there. The images must cancel, whatever the angle.
    monkeypatch.setattr(engine, "reflection", lambda cos_angle, permittivity: -1.0)
    monkeypatch.setattr(engine, "PATCH_M", (4.4, 1.6))
    for y_cm in (0.0, 13.0, 40.0):
        arriving = engine.waves(replace(PAGE, walls="one"), 60.0, y_cm)
        total = sum(w.share * complex(math.cos(math.tau * w.turns), math.sin(math.tau * w.turns)) for w in arriving)
        assert abs(total) < 1e-9


def test_how_much_of_the_patch_is_dead():
    assert f"{100 * share(PAGE):.0f}" == "16"
    assert f"{100 * share(replace(PAGE, material='plasterboard')):.0f}" == "7"
    assert f"{100 * share(replace(PAGE, antennas=2)):.0f}" == "1"
    assert f"{100 * share(replace(PAGE, band='5')):.0f}" == "42"
    assert share(replace(PAGE, walls="none")) == 0 and share(replace(PAGE, walls="one")) == 0


def test_in_the_router_s_own_room_the_dips_are_there_but_nothing_breaks_off():
    near = replace(PAGE, loss_db=0.0)
    levels = level_map(near)
    assert min(levels) > engine.HOLDS_DBM + 10
    assert max(levels) - min(levels) > 40
    assert share(replace(PAGE, loss_db=70.0)) == 1
    assert engine.figures(replace(PAGE, loss_db=70.0)).back_cm is None


def test_two_antennas_take_the_better_level():
    f = engine.figures(replace(PAGE, antennas=2))
    assert PAGE.apart_cm == 12 and f.second_dbm is not None
    assert f.level_dbm == max(f.first_dbm, f.second_dbm) == f.second_dbm and f.holds and f.back_cm == 0
    assert f"{f.second_dbm:.0f}" == "-77"
    # Not any distance will do: 6 cm away it is dead as well.
    assert not engine.figures(replace(PAGE, antennas=2, apart_cm=6.0)).holds


def test_waves_reflected_three_times_leave_the_dead_spot_where_it_is(monkeypatch):
    def images(place: float, size: float) -> list[tuple[float, int]]:
        return [
            (place, 0),
            (-place, 1),
            (2 * size - place, 1),
            (place + 2 * size, 2),
            (place - 2 * size, 2),
            (-place - 2 * size, 3),
            (4 * size - place, 3),
        ]

    monkeypatch.setattr(engine, "_images", images)
    monkeypatch.setattr(engine, "MOST_BOUNCES", 3)
    assert len(engine.sources("all")) == 25
    assert engine.figures(PAGE).level_dbm < -95
    assert f"{100 * share(PAGE):.0f}" == "16"


def test_without_walls_the_level_is_the_direct_wave_s_and_has_no_dips():
    f = engine.figures(replace(PAGE, walls="none"))
    assert f.level_dbm == pytest.approx(f.alone_dbm, abs=1e-9)
    assert f.dips_cm is None and f.wall_share == 0 and f.holds and f.back_cm == 0


def test_the_room_the_patch_and_the_bounds():
    assert engine.ROOM_M == (5.0, 4.0) and engine.PATCH_CM == (60.0, 40.0)
    assert all(p + c / 100 < r for p, c, r in zip(engine.PATCH_M, engine.PATCH_CM, engine.ROOM_M, strict=True))
    # The second antenna, 15 cm further right at the most, is still in the room.
    assert engine.PATCH_M[0] + (engine.PATCH_CM[0] + engine.APART_CM[1]) / 100 < engine.ROOM_M[0]
    assert len(level_map(PAGE)) == 80 * 120 and len(engine.level_line(PAGE)) == 601
    assert math.isclose(engine.SENT_DBM, 10 * math.log10(100))


def test_waves_that_cancel_wholly_give_the_lowest_level(monkeypatch):
    # Two waves of the same size, half a turn apart.
    pair = [engine.Wave(0, 0, 0, 1, 1.0, 0.0), engine.Wave(0, 0, 1, 1, -1.0, 0.0)]
    monkeypatch.setattr(engine, "waves", lambda s, x_cm, y_cm: pair)
    assert engine.one_dbm(PAGE, 1.0, 1.0) == engine.LOWEST_DBM


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"band": "6"}, "band"),
        ({"walls": "two"}, "wall"),
        ({"material": "metal"}, "concrete or plasterboard"),
        ({"antennas": 3}, "one antenna or two"),
        ({"apart_cm": 0.5}, "antennas' distance is 1 to 15"),
        ({"loss_db": 71.0}, "loss is 0 to 70"),
        ({"x_cm": math.nan}, "place across is 0 to 60"),
        ({"y_cm": 41.0}, "place up is 0 to 40"),
    ],
)
def test_what_the_engine_refuses(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold():
    found = {r.key: r for r in results("wifihole")}
    assert list(found) == ["wavelength", "half", "free", "concrete", "two", "thirteen"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['wavelength'].expected:.2f}" == "12.30" and f"{found['half'].expected:.2f}" == "6.15"
    assert f"{found['free'].expected:.1f}" == "-31.3" and f"{found['concrete'].expected:.2f}" == "0.39"
    assert f"{found['two'].expected:.1f}" == "-76.6" and f"{found['thirteen'].expected:.1f}" == "-96.5"
    assert [r.key for r in found.values() if r.derived] == ["two", "thirteen"]
