"""Water that boils while it freezes: the three curves against their releases, the balance of heat, and every figure the page states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import triplepoint as checks
from staunlabor.domain.experiments import triple_point as engine

START = engine.Setup()
CLOSED_WARM = engine.Setup(leak_w_k=0)

#: Values of others the page names: when a demonstration's water froze (Rowan University: "about 6 or 7 minutes after reaching full
#: vacuum"; UCSC: "about 5-10 minutes"), and the triple point's relative uncertainty of 2019 (SI Brochure, 9th edition, 2.3.1).
ROWAN_MIN = (6, 7)
UCSC_MIN = (5, 10)
KELVIN_UNCERTAINTY = 3.7e-7


def first(stage: str, setup: engine.Setup) -> tuple[engine.Run, engine.Figures]:
    run = engine.begin(setup)
    while engine.figures(run, setup).stage != stage:
        assert not engine.settled(run, setup)
        run = engine.advance(run, setup, 1)
    return run, engine.figures(run, setup)


def melts_at_c(pascal: float) -> float:
    low, high = 273.0, 273.16
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.melting_pa(middle) > pascal else (low, middle)
    return low - 273.15


def test_the_three_curves_meet_at_the_triple_point() -> None:
    assert engine.over_ice_pa(273.16) == pytest.approx(611.657, rel=1e-9)
    assert engine.over_liquid_pa(273.16) == pytest.approx(611.657, rel=1e-6)
    assert engine.melting_pa(273.16) == pytest.approx(611.657, rel=1e-9)
    assert engine.own_pa(273.16) == engine.over_liquid_pa(273.16)
    assert engine.own_pa(273.15) == engine.over_ice_pa(273.15)


def test_the_curves_give_the_releases_own_check_values() -> None:
    # IAPWS R14-08(2011), §7: at 260 K the ice melts at 138.268 MPa; at 230 K its vapour stands at 8.947 35 Pa.
    assert engine.melting_pa(260.0) == pytest.approx(138.268e6, rel=1e-5)
    assert engine.over_ice_pa(230.0) == pytest.approx(8.94735, rel=1e-6)


def test_the_page_names_the_pressures_right() -> None:
    assert engine.over_liquid_pa(293.15) / 100 == pytest.approx(23.4, abs=0.05)
    assert engine.over_liquid_pa(333.15) / 100 == pytest.approx(199, abs=0.6)
    assert pytest.approx(166, abs=0.5) == 101_325 / engine.TRIPLE_PA
    # A centimetre of water presses with one millibar; under 6 cm the pressure is twice the surface's.
    assert pytest.approx(1.0, abs=0.03) == 999.8 * 9.80665 * 0.01 / 100
    assert pytest.approx(0.06, abs=0.003) == engine.TRIPLE_PA / (999.8 * 9.80665)


def test_the_airs_pressure_moves_the_melting_point_by_three_quarters_of_the_hundredth() -> None:
    assert melts_at_c(101_325) == pytest.approx(0.0025, abs=5e-5)
    assert 0.01 - melts_at_c(101_325) == pytest.approx(0.0075, abs=5e-5)


def test_the_pages_run_boils_then_freezes_while_it_boils() -> None:
    boiling, shown = first("liquid", START)
    assert boiling.seconds == 19.0
    assert shown.boils_c == pytest.approx(shown.celsius, abs=1e-6)
    three, shown = first("three", START)
    assert three.seconds == 64.0
    assert shown.celsius == pytest.approx(0.01, abs=1e-9)
    assert shown.vapour_mg_s > 0
    assert shown.boils_c is None
    # At the triple point the pump takes 12 W, the room lets in 4.
    assert shown.pump_w == pytest.approx(12, abs=0.2)
    assert shown.room_w == pytest.approx(4, abs=0.01)
    frozen, shown = first("ice", START)
    assert frozen.seconds / 60 == pytest.approx(6.5, abs=0.1)
    assert shown.gone == pytest.approx(0.20, abs=0.005)


def test_one_gram_of_vapour_freezes_seven_and_a_half_of_water() -> None:
    assert pytest.approx(7.5, abs=0.01) == engine.EVAPORATES_J_G / engine.MELTS_J_G
    assert pytest.approx(0.118, abs=5e-4) == engine.MELTS_J_G / (engine.EVAPORATES_J_G + engine.MELTS_J_G)


def test_without_heat_from_the_room_eighty_five_percent_stays_as_ice() -> None:
    _, cooled = first("three", CLOSED_WARM)
    assert cooled.gone == pytest.approx(0.033, abs=5e-4)
    _, frozen = first("ice", CLOSED_WARM)
    assert frozen.ice == pytest.approx(0.85, abs=0.005)
    # More or less water changes the time, not the share.
    _, more = first("ice", replace(CLOSED_WARM, water_g=50.0))
    assert more.ice == pytest.approx(frozen.ice, abs=2e-4)


def test_heat_is_neither_made_nor_lost() -> None:
    """The water's heat content falls by what the vapour carried, step by step summed apart from the engine."""
    run = engine.begin(CLOSED_WARM)
    carried = 0.0
    while run.seconds < 250:
        after = engine.advance(run, CLOSED_WARM, 1)
        warm = (engine.figures(run, CLOSED_WARM).celsius + engine.figures(after, CLOSED_WARM).celsius) / 2 - 0.01
        carried += (run.mass_g - after.mass_g) * (engine.EVAPORATES_J_G + engine.VAPOUR_J_G_K * warm)
        run = after
    assert engine.begin(CLOSED_WARM).heat_j - run.heat_j == pytest.approx(carried, rel=1e-6)


def test_the_heats_agree_with_the_fits_of_rogers_and_yau() -> None:
    ice = engine.Run(0.0, 10.0, 10 * (engine.ICE_J_G_K * -20.01 - engine.MELTS_J_G), 0.0)
    for run, fit in (
        (engine.begin(START), 2500.8 - 2.36 * 20 + 0.0016 * 400 - 0.00006 * 8000),
        (ice, 2834.1 + 0.29 * 20 - 0.004 * 400),
    ):
        shown = engine.figures(replace(run, air_pa=0.0), START)
        assert 1000 * shown.pump_w / shown.vapour_mg_s == pytest.approx(fit, rel=1e-3)


@pytest.mark.parametrize(("leak", "freezes"), [(0.0, True), (0.6, True), (0.61, False), (1.0, False)])
def test_from_0_61_watts_a_degree_on_it_never_freezes(leak: float, freezes: bool) -> None:
    setup = engine.Setup(leak_w_k=leak)
    run = engine.begin(setup)
    assert engine.figures(run, setup).freezes is freezes
    seen = set()
    while not engine.settled(run, setup):
        run = engine.advance(run, setup, 20)
        seen.add(engine.figures(run, setup).stage)
    assert ("three" in seen) is freezes


def test_with_the_valve_closed_the_temperature_stands_until_the_last_ice_has_melted() -> None:
    run, _ = first("three", START)
    run = engine.advance(run, START, 600)
    closed = replace(START, pump=False)
    ice = [engine.figures(run, closed).ice]
    while engine.figures(run, closed).stage == "three":
        shown = engine.figures(run, closed)
        assert shown.celsius == pytest.approx(0.01, abs=1e-9)
        assert shown.pressure_mbar == pytest.approx(6.117, abs=1e-3)
        assert shown.vapour_mg_s == 0
        run = engine.advance(run, closed, 40)
        ice.append(engine.figures(run, closed).ice)
    assert ice == sorted(ice, reverse=True)
    while not engine.settled(run, closed):
        run = engine.advance(run, closed, 100)
    assert engine.figures(run, closed).celsius == pytest.approx(20, abs=0.1)


def test_ice_and_water_stay_as_they_are_where_no_heat_comes_in() -> None:
    run, _ = first("three", CLOSED_WARM)
    closed = replace(CLOSED_WARM, pump=False)
    assert engine.settled(run, closed)
    assert engine.advance(run, closed, 100) == run


def test_the_three_records_stand_at_the_same_height_for_different_times() -> None:
    minutes = []
    for leak in (0.1, 0.2, 0.3):
        read = engine.halt(leak)
        assert read[0] == (0.0, 20.0)
        assert min(c for _, c in read) == pytest.approx(0.01, abs=1e-9)
        assert read[-1][0] < 20 * 60
        minutes.append(sum(1 for _, c in read if abs(c - 0.01) < 1e-9) / 4)
    assert minutes == pytest.approx([15.25, 9.5, 7.75])


def test_a_step_half_as_long_gives_the_same_run(monkeypatch: pytest.MonkeyPatch) -> None:
    coarse, _ = first("ice", START)
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 4)
    fine, _ = first("ice", START)
    assert coarse.seconds == pytest.approx(fine.seconds, abs=0.5)
    assert coarse.mass_g == pytest.approx(fine.mass_g, rel=5e-4)


def test_the_run_ends_and_stays_there() -> None:
    cold = engine.advance(engine.begin(CLOSED_WARM), CLOSED_WARM, 4000)
    assert engine.settled(cold, CLOSED_WARM)
    assert engine.figures(cold, CLOSED_WARM).celsius == pytest.approx(-30, abs=0.1)
    # With the page's start the ice stays near −10 °C and turns to vapour, all of it.
    gone = engine.advance(engine.begin(START), START, 20_000)
    assert engine.settled(gone, START)
    assert engine.figures(gone, START).gone == pytest.approx(0.98, abs=1e-3)
    assert engine.figures(gone, START).celsius == pytest.approx(-10, abs=0.2)


def test_the_vapour_not_booked_is_a_few_hundredths_of_a_gram_at_the_triple_point() -> None:
    assert pytest.approx(0.024, abs=1e-3) == engine.JAR_L * 0.00485


def test_the_numbers_of_others_the_page_names() -> None:
    assert pytest.approx(1e-4, rel=0.02) == engine.TRIPLE_K * KELVIN_UNCERTAINTY
    # The model's first ice comes after a minute, sooner than in either lecture room.
    three, _ = first("three", START)
    assert three.seconds / 60 < min(*ROWAN_MIN, *UCSC_MIN)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"water_g": 4.9}, "5 to 50 g"),
        ({"celsius": 61.0}, "5 to 60 °C"),
        ({"leak_w_k": -0.1}, "0 to 1 W/K"),
        ({"leak_w_k": math.nan}, "0 to 1 W/K"),
    ],
)
def test_it_refuses_what_the_sliders_do_not_give(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(START, **change)


def test_it_refuses_steps_and_records_that_make_no_sense() -> None:
    with pytest.raises(ValueError, match="naught or more"):
        engine.advance(engine.begin(START), START, -1)
    for leak in (0.0, 0.7):
        with pytest.raises(ValueError, match="half a watt"):
            engine.halt(leak)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
