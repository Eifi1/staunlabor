"""The ion engine and its race (``ion_thruster.py``): the figures the page's text states, the flight against a stepped one,
Dawn's own record beside the model, and what is refused."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import product

import pytest

from staunlabor.domain.checks.iondrive import CASES
from staunlabor.domain.experiments import ion_thruster as e

DAWN = e.Craft()
ION = e.ion_engine(DAWN)
F = e.figures(DAWN)
DAY = e.DAY_S
CORNERS = [e.Craft(*c) for c in product((400.0, 2500.0), (1000.0, 5000.0), (300.0, 3000.0), (50.0, 600.0))]


def stepped(craft: e.Craft, engine: e.Engine, t_s: float, steps: int = 200_000) -> tuple[float, float]:
    """Speed and way by the midpoint rule on ``m·v' = T`` with the mass that burns away."""
    flow = engine.thrust_n / engine.exhaust_m_s
    whole, dt = craft.ship_kg + craft.xenon_kg, t_s / steps
    speed = way = 0.0
    for k in range(steps):
        half = min((k + 0.5) * dt * flow, craft.xenon_kg)
        push = engine.thrust_n if (k + 0.5) * dt * flow < craft.xenon_kg else 0.0
        gained = push / (whole - half) * dt
        way += (speed + gained / 2) * dt
        speed += gained
    return speed, way


def test_a_xenon_ion_leaves_at_40_km_a_second_and_the_ship_gains_31() -> None:
    assert F.ion_m_s / 1000 == pytest.approx(40.2, abs=0.05)
    assert F.exhaust_m_s / 1000 == pytest.approx(30.7, abs=0.05)
    assert F.exhaust_m_s / e.CHEMICAL_M_S == pytest.approx(10.0, abs=0.05)
    assert pytest.approx(3.06, abs=0.005) == e.CHEMICAL_M_S / 1000


def test_the_fit_gives_nstar_its_specific_impulse_and_its_beam() -> None:
    assert F.exhaust_m_s / e.G0 == pytest.approx(3127, rel=1e-3)
    assert F.beam_a == pytest.approx(1.76, abs=0.001)
    # The table's total efficiency, 61.8 %: the jet's power over the engine's.
    assert F.thrust_n * F.exhaust_m_s / 2 / DAWN.power_w == pytest.approx(0.61, abs=0.005)


def test_the_push_is_that_of_nearly_two_sheets_of_office_paper() -> None:
    assert F.thrust_n * 1000 == pytest.approx(92, abs=0.5)
    assert F.sheets == pytest.approx(1.9, abs=0.05)
    assert pytest.approx(5.0, abs=0.02) == e.SHEET_KG * 1000
    # The jet's useful power, and the beam's current times its voltage.
    assert F.thrust_n * F.exhaust_m_s / 2 == pytest.approx(1414, abs=0.5)
    assert F.beam_a * DAWN.voltage_v == pytest.approx(1936, abs=0.5)
    # NASA's 91 mN.
    assert F.thrust_n == pytest.approx(0.091, rel=0.02)
    assert F.flow_kg_s * 1e6 == pytest.approx(3.0, abs=0.05)
    assert F.flow_kg_s * DAY == pytest.approx(0.26, abs=0.005)


def test_four_days_take_dawn_from_rest_to_sixty_miles_an_hour() -> None:
    sixty = 60 * 1609.344 / 3600
    assert e.moment(DAWN, ION, 4 * DAY).speed_m_s == pytest.approx(sixty, rel=0.03)
    assert e.moment(DAWN, ION, DAY).speed_m_s * 3.6 == pytest.approx(24, abs=0.5)


def test_the_race_at_the_start_of_the_page() -> None:
    assert F.chemical_burn_s / 60 == pytest.approx(44, abs=0.5)
    assert F.chemical_end_m_s / 1000 == pytest.approx(1.31, abs=0.005)
    assert F.level_s / DAY == pytest.approx(196, abs=0.5)
    assert F.catch_s / DAY == pytest.approx(390, abs=0.5)
    assert F.burn_s / DAY / 365.25 == pytest.approx(4.5, abs=0.05)
    assert F.end_m_s / 1000 == pytest.approx(13.2, abs=0.05)
    assert F.end_m_s / F.chemical_end_m_s == pytest.approx(10, abs=0.05)
    assert e.moment(DAWN, ION, F.catch_s).way_m / 1e9 == pytest.approx(44, abs=0.5)
    assert F.chemical_need_kg / 1000 == pytest.approx(58, abs=0.5)
    assert F.race_s == F.burn_s


def test_dawn_itself_got_11_and_a_half_kilometres_a_second() -> None:
    """The mission's 416 kg, 51 250 hours and almost 11.5 km/s; the model, always at full power, gives more in less time."""
    t = 416 / F.flow_kg_s
    assert e.moment(DAWN, ION, t).speed_m_s / 1000 == pytest.approx(12.8, abs=0.05)
    assert t / DAY / 365.25 == pytest.approx(4.4, abs=0.05)
    assert pytest.approx(5.8, abs=0.06) == 51_250 / 24 / 365.25
    # What a chemical engine would have needed for it.
    assert DAWN.ship_kg * math.expm1(11_500 / e.CHEMICAL_M_S) / 1000 == pytest.approx(33, abs=0.5)


def test_the_first_270_days_are_dawns() -> None:
    now = e.moment(DAWN, ION, 270 * DAY)
    assert now.speed_m_s == pytest.approx(1810, rel=0.01)
    assert now.used_kg == pytest.approx(70, abs=0.5)
    # They were the days with the engine on, not the first 270 of the flight.
    leg = next(case for case in CASES if case.key == "leg")
    assert "270 days, or 85% of this phase, using its thrusters" in leg.sources[0].quote


def test_the_chemical_push_with_an_ion_beam_takes_twelve_megawatts() -> None:
    assert pytest.approx(489, abs=0.5) == e.CHEMICAL_N
    assert e.CHEMICAL_N / F.thrust_n == pytest.approx(5300, abs=10)
    assert DAWN.power_w * e.CHEMICAL_N / F.thrust_n / 1e6 == pytest.approx(12, abs=0.5)


def test_more_voltage_a_faster_jet_and_a_weaker_push() -> None:
    slow, fast = (e.figures(replace(DAWN, voltage_v=v)) for v in (500.0, 2500.0))
    assert (slow.thrust_n * 1000, fast.thrust_n * 1000) == pytest.approx((114, 68), abs=0.6)
    assert (slow.exhaust_m_s / 1000, fast.exhaust_m_s / 1000) == pytest.approx((20.7, 46.2), abs=0.05)
    assert (slow.end_m_s / 1000, fast.end_m_s / 1000) == pytest.approx((8.9, 19.8), abs=0.05)
    assert (slow.burn_s / DAY / 365.25, fast.burn_s / DAY / 365.25) == pytest.approx((2.4, 9.2), abs=0.05)
    assert (slow.catch_s / DAY, fast.catch_s / DAY) == pytest.approx((311, 538), abs=0.5)
    pushes = [e.figures(replace(DAWN, voltage_v=float(v))).thrust_n for v in range(400, 2501, 100)]
    assert pushes == sorted(pushes, reverse=True)


@pytest.mark.parametrize("days", [1.0, 100.0, 1000.0, 1634.0, 3000.0])
def test_the_flight_is_the_stepped_one(days: float) -> None:
    speed, way = stepped(DAWN, ION, days * DAY)
    now = e.moment(DAWN, ION, days * DAY)
    assert now.speed_m_s == pytest.approx(speed, rel=1e-4)
    assert now.way_m == pytest.approx(way, rel=1e-4)


def test_the_series_and_the_closed_form_meet() -> None:
    below, above = (e._burnt_way(e.SMALL * f) / f**2 for f in (1 - 1e-9, 1 + 1e-9))
    assert below == pytest.approx(above, rel=1e-8)


@pytest.mark.parametrize("craft", CORNERS)
def test_the_ion_ship_is_behind_until_it_draws_level_and_ahead_ever_after(craft: e.Craft) -> None:
    f, ion = e.figures(craft), e.ion_engine(craft)

    def lead(t: float) -> float:
        return e.moment(craft, ion, t).way_m - e.moment(craft, e.CHEMICAL, t).way_m

    assert f.chemical_burn_s < f.level_s < f.burn_s
    assert f.level_s < f.catch_s < f.race_s
    assert all(lead(f.catch_s * s) < 0 for s in (0.001, 0.1, 0.5, 0.9, 0.999))
    assert all(lead(f.catch_s * s) > 0 for s in (1.001, 1.5, 10))
    assert e.moment(craft, ion, f.level_s).speed_m_s == pytest.approx(f.chemical_end_m_s, rel=1e-9)
    # The most and the least the drawing has to show.
    assert 0.5 < f.sheets < 5.3
    assert f.exhaust_m_s > 6 * e.CHEMICAL_M_S


def test_what_is_refused() -> None:
    for change, words in (
        ({"voltage_v": 399.0}, "400 to 2500 V"),
        ({"power_w": 5001.0}, "1000 to 5000 W"),
        ({"ship_kg": math.nan}, "300 to 3000 kg"),
        ({"xenon_kg": 0.0}, "50 to 600 kg"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(DAWN, **change)
    with pytest.raises(ValueError, match="naught or more"):
        e.moment(DAWN, ION, -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        e.ion_speed_m_s(-1.0)


def test_the_small_figures_the_text_names() -> None:
    # The push does not carry ten grams; a fifth of the xenon was never an ion; 51 kg are gone when both are as fast.
    assert F.thrust_n / e.G0 * 1000 == pytest.approx(9.4, abs=0.05)
    assert pytest.approx(0.2, abs=0.01) == 1 - e.USED_SHARE
    assert e.moment(DAWN, ION, F.level_s).used_kg == pytest.approx(51, abs=0.5)


def test_the_checks_miss_by_what_the_text_says() -> None:
    off = {case.key: abs(case.measured() / case.expected() - 1) for case in CASES}
    assert off["ion"] == pytest.approx(0.0004, abs=0.00005)
    assert (off["nstar"], off["xips"]) == pytest.approx((0.005, 0.005), abs=0.0005)
    assert all(off[case.key] <= case.tolerance for case in CASES)
    assert e.beam_a(e.Craft(1200.0, 4263.0)) == pytest.approx(3)
