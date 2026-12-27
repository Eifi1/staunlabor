"""The heavy wall's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the two leaves are held to
transfer matrices written out again.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heavywall_figures
from staunlabor.domain.experiments import mass_law as wall

PAGE = wall.Setup()
BOARDS = wall.Setup(mass_kg_m2=20.0, leaves=2)

#: Canadian Building Digest 239: what the rule for rooms takes off, 150 mm of concrete's rating, the best wall of plasterboard in table 2,
#: concrete's constant for the pitch of its dip, Hz·mm, and plasterboard's mass, kg/m² per mm.
ROOM_DB, CONCRETE_STC, BOARDS_STC, DIP_HZ_MM, BOARD_KG_MM = 48, 55, 63, 18_700, 0.82
#: Canadian Building Digest 10, table I, walls of 50 dB and more: one of 80 lb per sq ft, or two of 20 lb at least 2 in. apart.
ONE_LB, TWO_LB, APART_IN = 80, 20, 2
LB_SQ_FT = 0.45359237 / 0.3048**2
#: Wikipedia, "Atom": typically around 100 picometres across.
ATOM_NM = 0.1


def _matrices_db(setup: wall.Setup) -> float:
    """Leaf, air with the wool's loss, leaf, multiplied out as two by two matrices, the air's impedance 1."""

    def times(a: list[list[complex]], b: list[list[complex]]) -> list[list[complex]]:
        return [[sum(a[i][k] * b[k][j] for k in range(2)) for j in range(2)] for i in range(2)]

    turn = 2 * math.pi * setup.tone_hz
    leaf = [[1, 1j * turn * setup.mass_kg_m2 / 2 / 411.6], [0, 1]]
    way = turn / 343 * setup.gap_mm / 1000 * (1 - 0.1j)
    air = [[cmath.cos(way), 1j * cmath.sin(way)], [1j * cmath.sin(way), cmath.cos(way)]]
    both = times(times(leaf, air), leaf)
    return 20 * math.log10(abs(sum(both[0]) + sum(both[1])) / 2)


def test_ten_centimetres_of_concrete_leave_21_of_80_decibels_and_twice_as_much_6_fewer() -> None:
    now = heavywall_figures(PAGE)
    assert now.concrete_mm == pytest.approx(100)
    assert f"{now.loss_db:.1f}" == "58.9" and f"{now.behind_db:.1f}" == "21.1"
    assert f"{heavywall_figures(replace(PAGE, mass_kg_m2=460.0)).loss_db:.1f}" == "64.9"
    assert f"{now.gain_db:.1f}" == "6.0"
    # Half the pressure, a quarter of the power.
    assert 10 ** (-now.gain_db / 10) == pytest.approx(1 / 4, rel=1e-4)
    # Twelve decibels take four times the mass.
    assert wall.loss_db(PAGE, 920.0, 500.0) - now.loss_db == pytest.approx(12.04, abs=0.01)


def test_the_wall_swings_by_about_two_atoms() -> None:
    swing = heavywall_figures(PAGE).swing_nm
    assert f"{swing:.2f}" == "0.25" and 2 <= swing / ATOM_NM <= 3
    # Newton's law for a square metre: what falls on it, thrown back and passed on, over 230 kg.
    falls = math.sqrt(2) * 2e-5 * 10 ** (80 / 20)
    turn = 2 * math.pi * 500
    assert swing == pytest.approx(1e9 * 2 * falls / abs(2 * 411.6 + 1j * turn * 230) / turn, rel=1e-9)


def test_low_tones_get_through_more_easily() -> None:
    assert f"{heavywall_figures(replace(PAGE, tone_hz=125.0)).loss_db:.1f}" == "46.8"
    assert f"{heavywall_figures(replace(PAGE, tone_hz=4000.0)).loss_db:.1f}" == "76.9"


def test_a_slit_of_a_millimetre_sets_the_limit_whatever_the_wall_weighs() -> None:
    now = heavywall_figures(replace(PAGE, slit_mm=1.0))
    assert f"{100 * 0.001 / wall.HIGH_M:.2f}" == "0.04"
    assert now.limit_db is not None and f"{now.limit_db:.1f}" == "34.0" and f"{now.loss_db:.1f}" == "34.0"
    assert now.loss_db < now.limit_db and now.wall_db == heavywall_figures(PAGE).wall_db
    assert f"{100 * now.by_slit:.1f}" == "99.7" and now.gain_db < 0.05
    assert heavywall_figures(PAGE).limit_db is None and heavywall_figures(PAGE).by_slit == 0
    # Ten times as narrow is ten decibels more.
    tenth = heavywall_figures(replace(PAGE, slit_mm=0.1)).limit_db
    assert tenth == pytest.approx(now.limit_db + 10, rel=1e-12)


def test_two_plasterboards_apart_do_what_one_leaf_needs_thirty_times_the_mass_for() -> None:
    now = heavywall_figures(BOARDS)
    # Two boards of 12 mm.
    assert f"{2 * 12 * BOARD_KG_MM:.0f}" == "20"
    assert f"{now.single_db:.1f}" == "37.7" and f"{now.wall_db:.1f}" == "67.2"
    needed = 20 * 10 ** ((now.wall_db - now.single_db) / 20)
    assert f"{needed / 20:.0f}" == "30"


def test_a_narrow_gap_makes_it_worse_at_its_own_pitch() -> None:
    narrow = replace(BOARDS, gap_mm=10.0)
    now = heavywall_figures(replace(narrow, tone_hz=250.0))
    assert now.resonance_hz is not None and f"{now.resonance_hz:.0f}" == "267"
    assert f"{now.wall_db:.1f}" == "16.2" and f"{now.single_db:.1f}" == "31.6"
    # Far under it both leaves go together, as one of the same mass.
    low = heavywall_figures(replace(narrow, tone_hz=50.0))
    assert abs(low.wall_db - low.single_db) < 0.5


def test_from_1_4_times_that_pitch_two_leaves_win() -> None:
    for mass, gap in ((20.0, 10.0), (25.0, 50.0), (100.0, 30.0), (230.0, 100.0)):
        setup = wall.Setup(mass_kg_m2=mass, leaves=2, gap_mm=gap)
        own = heavywall_figures(setup).resonance_hz
        assert own is not None
        one = replace(setup, leaves=1)
        assert wall.loss_db(setup, mass, 1.38 * own) < wall.loss_db(one, mass, 1.38 * own)
        assert wall.loss_db(setup, mass, 1.43 * own) > wall.loss_db(one, mass, 1.43 * own)


def test_built_walls_say_the_same_with_smaller_numbers() -> None:
    assert round(ONE_LB * LB_SQ_FT, -1) == 390 and f"{TWO_LB * LB_SQ_FT:.0f}" == "98"
    assert 2 * TWO_LB == ONE_LB / 2 and f"{APART_IN * 2.54:.0f}" == "5"
    # The rule for sound from all sides, and concrete's dip.
    assert f"{heavywall_figures(PAGE).loss_db - (20 * math.log10(230 * 500) - ROOM_DB):.1f}" == "5.7"
    assert f"{DIP_HZ_MM / 100:.0f}" == "187"
    # Two leaves of 5 cm of concrete: no built wall of the digest comes near.
    assert f"{heavywall_figures(replace(PAGE, leaves=2)).wall_db:.0f}" == "110"
    assert max(BOARDS_STC, CONCRETE_STC) == 63


@pytest.mark.parametrize("mass", [5.0, 20.0, 230.0, 1000.0])
@pytest.mark.parametrize("gap", [5.0, 60.0, 300.0])
@pytest.mark.parametrize("hz", [50.0, 267.0, 1715.0, 5000.0])
def test_two_leaves_are_the_matrices_multiplied_out(mass: float, gap: float, hz: float) -> None:
    setup = wall.Setup(mass_kg_m2=mass, leaves=2, gap_mm=gap, tone_hz=hz)
    assert heavywall_figures(setup).wall_db == pytest.approx(_matrices_db(setup), rel=1e-9)


@pytest.mark.parametrize("leaves", [1, 2])
def test_a_slit_never_helps_and_no_wall_gives_sound_away(leaves: int) -> None:
    for mass in (5.0, 60.0, 1000.0):
        for hz in (50.0, 300.0, 5000.0):
            shown = [
                heavywall_figures(wall.Setup(mass, leaves, 20.0, slit, hz)).loss_db for slit in (0.0, 0.1, 1.0, 10.0)
            ]
            assert shown == sorted(shown, reverse=True) and shown[-1] > 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"mass_kg_m2": 4.0}, "5 to 1000 kg"),
        ({"leaves": 3}, "one leaf or two"),
        ({"gap_mm": 301.0}, "5 to 300 mm"),
        ({"slit_mm": -0.1}, "0 to 10 mm"),
        ({"tone_hz": math.nan}, "50 to 5000 Hz"),
    ],
)
def test_it_refuses_what_is_no_wall(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_point_of_the_charts_that_is_none() -> None:
    for mass, hz in ((0.0, 500.0), (230.0, math.inf)):
        with pytest.raises(ValueError, match="more than 0"):
            wall.loss_db(PAGE, mass, hz)


def test_the_checks_hold() -> None:
    shown = results("heavywall")
    assert [r.key for r in shown] == ["mass", "rooms", "double", "steel", "hole", "even"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    values = {r.key: r.measured for r in shown}
    assert (f"{values['mass']:.1f}", f"{values['double']:.2f}", f"{values['steel']:.0f}") == ("58.9", "6.02", "136")
    assert (f"{values['hole']:.1f}", f"{values['even']:.1f}") == ("10.1", "33.4")
    assert f"{next(r.expected for r in shown if r.key == 'rooms'):.1f}" == "53.2"
    assert f"{next(r.expected for r in shown if r.key == 'even'):.1f}" == "33.2"
    # The wall of 25 kg with a gap of 20 mm, and √2 times its pitch.
    own = heavywall_figures(wall.Setup(25.0, 2, 20.0)).resonance_hz
    assert own is not None and f"{own:.1f}" == "169.1" and f"{math.sqrt(2) * own:.1f}" == "239.2"
    assert f"{heavywall_figures(wall.Setup(80.0)).loss_db:.1f}" == "49.7"
    assert f"{heavywall_figures(wall.Setup(80.0, slit_mm=0.25)).loss_db:.1f}" == "39.6"
