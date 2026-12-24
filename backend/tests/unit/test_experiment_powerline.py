"""Why the power goes so high: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.powerline import CASES
from staunlabor.domain.experiments import high_voltage as engine
from staunlabor.domain.experiments.high_voltage import Line, LineFigures, figures

PAGE = Line()
#: Lauffen to Frankfurt: three copper wires 4 mm thick (1.68·10⁻⁸ Ω·m), 175 km, 58 kW for 1060 lamps.
OLD = Line(voltage_v=16e3, power_w=58e3, length_km=175.0, ohm_per_km=1.68e-8 * 1000 / (math.pi * 0.002**2))
#: Switzerland in 2025, in thousand million kWh (Bundesamt für Energie, Schweizerische
#: Elektrizitätsstatistik 2025, p. 3: "Der Landesverbrauch lag 2025 bei 62,3 Mrd. kWh. Nach Abzug der
#: Übertragungs- und Verteilverluste von 4,3 Mrd. kWh ergibt sich ein Stromendverbrauch von 58,0 Mrd. kWh").
SWISS_TWH, SWISS_LOST_TWH, SWISS_USED_TWH = 62.3, 4.3, 58.0


def at(voltage_v: float, **change: float) -> LineFigures:
    return figures(replace(PAGE, voltage_v=voltage_v, **change))


def known(value: float | None) -> float:
    assert value is not None
    return value


def test_the_pages_town_at_the_four_voltages() -> None:
    socket, start, high, highest = (at(v) for v in (400.0, 16e3, 110e3, 380e3))
    assert start.resistance_ohm == pytest.approx(5.94)
    assert not socket.arrives and socket.lost_share is None and socket.bird_mv is None
    assert socket.limit_w == pytest.approx(6700, abs=50) and socket.limit_w < 7000
    assert start.limit_w / 1e6 == pytest.approx(10.8, abs=0.05)
    assert 100 * known(start.lost_share) == pytest.approx(37, abs=0.5)
    assert known(start.lost_share) > 1 / 3 and not start.hot
    assert known(high.current_a) == pytest.approx(53, abs=0.5)
    assert known(high.lost_w) / 1000 == pytest.approx(50, abs=0.5)
    assert 100 * known(high.lost_share) == pytest.approx(0.49, abs=0.005)
    assert known(highest.lost_w) / 1000 == pytest.approx(4.1, abs=0.05)
    assert 100 * known(highest.lost_share) == pytest.approx(0.041, abs=0.0005)
    assert start.least_v / 1000 == pytest.approx(15.4, abs=0.05)


@pytest.mark.parametrize("voltage_v", [16e3, 20e3, 110e3, 765e3])
def test_what_arrives_and_what_heats_the_air_make_the_stations_power(voltage_v: float) -> None:
    f = at(voltage_v)
    amps, volts = known(f.current_a), known(f.arriving_v)
    assert math.sqrt(3) * volts * amps == pytest.approx(PAGE.power_w)
    assert math.sqrt(3) * voltage_v * amps == pytest.approx(known(f.station_w))
    assert 3 * amps**2 * f.resistance_ohm == pytest.approx(known(f.lost_w))
    assert known(f.station_w) == pytest.approx(PAGE.power_w + known(f.lost_w))
    assert 3 * known(f.heat_w_m) * PAGE.length_km * 1000 == pytest.approx(known(f.lost_w))
    # U_r² − U·U_r + P·R = 0, term by term.
    assert volts**2 + PAGE.power_w * f.resistance_ohm == pytest.approx(voltage_v * volts)


def test_ten_times_the_voltage_leaves_a_hundredth_of_the_heat() -> None:
    low, high = replace(PAGE, voltage_v=38e3), replace(PAGE, voltage_v=380e3)
    assert engine.simple_share(low) == pytest.approx(100 * engine.simple_share(high))
    small = engine.simple_share(high)
    assert engine.lost_share(high) == pytest.approx(small, rel=1e-3)


def test_at_the_limit_half_is_lost_and_below_it_nothing_steady_is_left() -> None:
    edge = at(PAGE.voltage_v).least_v
    assert at(edge * (1 + 1e-12)).lost_share == pytest.approx(0.5, abs=1e-5)
    assert not at(edge * (1 - 1e-9)).arrives
    assert at(edge).limit_w == pytest.approx(PAGE.power_w)


def test_the_aluminium_a_small_loss_would_need() -> None:
    thick = [at(v).needed_mm for v in (400.0, 16e3, 110e3, 380e3)]
    assert thick[0] / 1000 == pytest.approx(1.56, abs=0.005)
    assert thick[1:] == [pytest.approx(39, abs=0.5), pytest.approx(5.7, abs=0.05), pytest.approx(1.6, abs=0.05)]
    assert at(160e3).needed_mm == pytest.approx(thick[1] / 10)
    wire = engine.ohm_per_km_of(at(400.0).needed_mm2)
    # The wire so found does lose the 5 %; the engine's own bounds stop short of it at 400 V.
    share = 1 - (1 + math.sqrt(1 - 4 * 10e6 * wire * 50 / 400**2)) / 2
    assert share == pytest.approx(engine.FAIR_SHARE)
    assert engine.lost_share(replace(PAGE, ohm_per_km=engine.ohm_per_km_of(at(16e3).needed_mm2))) == pytest.approx(0.05)
    assert pytest.approx(28.9, abs=0.05) == engine.WIRE_OHM_KM * engine.WIRE_MM2


def test_a_line_of_380_kilovolts_at_work_loses_a_few_per_cent() -> None:
    f = at(380e3, power_w=300e6, length_km=100.0)
    assert 100 * known(f.lost_share) == pytest.approx(2.5, abs=0.05) and not f.hot
    lower = at(110e3, power_w=300e6, length_km=100.0)
    assert not lower.arrives and lower.limit_w / 1e6 == pytest.approx(255, abs=0.5)


def test_the_bird_and_the_data_sheets_most() -> None:
    assert known(at(110e3).bird_mv) == pytest.approx(0.31, abs=0.005)
    assert pytest.approx(3.8, abs=0.05) == engine.WIRE_A * engine.WIRE_OHM_KM * engine.FEET_M
    assert pytest.approx(49, abs=0.5) == engine.HOT_W_M
    # A single wire's 645 A are the edge of the page's "too hot".
    hot = at(110e3, power_w=130e6)
    assert hot.hot and known(hot.current_a) > engine.WIRE_A
    assert not at(110e3, power_w=100e6).hot


def test_lauffen_to_frankfurt() -> None:
    f = figures(OLD)
    assert f.resistance_ohm == pytest.approx(234, abs=0.5)
    assert known(f.lost_w) / 1000 == pytest.approx(3.45, abs=0.005)
    assert engine.WIRE_OHM_KM * engine.WIRE_MM2 / OLD.ohm_per_km == pytest.approx(21.6, abs=0.05)
    # 54 V between a wire and the middle point are 93.5 V between two wires; a lamp took 55 W.
    machine = figures(replace(OLD, voltage_v=54 * math.sqrt(3)))
    assert not machine.arrives and machine.limit_w < 10 < 58_000 / 1060
    # Volts times amperes, the lag between them left out: at most so much went in, so at most 22.5 kW were missing.
    assert pytest.approx(80.5, abs=0.05) == 54 * (500 + 490 + 500) / 1000
    assert 80.5 - 58.0 == 22.5
    readings, length = {c.key: c.sources for c in CASES}["lauffen"][:2]
    assert "80,500 watts" in readings.quote and "higher, due to this lag" in readings.quote
    assert "about 5 per cent" in readings.quote and "175 km" in length.quote
    # German Wikipedia's 176 km instead: 0.02 kW more.
    assert known(figures(replace(OLD, length_km=176.0)).lost_w) / 1000 == pytest.approx(3.47, abs=0.005)
    assert pytest.approx(0.72, abs=0.005) == 58.0 / 80.5


def test_switzerlands_losses_and_mean_power() -> None:
    assert pytest.approx(SWISS_USED_TWH) == SWISS_TWH - SWISS_LOST_TWH
    assert pytest.approx(7, abs=0.5) == 100 * SWISS_LOST_TWH / SWISS_TWH
    assert pytest.approx(6600, abs=50) == SWISS_USED_TWH * 1e6 / 8760
    assert 400 / math.sqrt(3) == pytest.approx(230, abs=1)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"voltage_v": 9.0}, "the voltage is"),
        ({"voltage_v": math.nan}, "the voltage is"),
        ({"power_w": 0.0}, "the town asks for"),
        ({"length_km": 2001.0}, "the line is"),
        ({"ohm_per_km": 0.0}, "a wire has 0.001"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


@pytest.mark.parametrize("area", [0.0, -1.0, math.inf])
def test_a_wire_without_aluminium_is_refused(area: float) -> None:
    with pytest.raises(ValueError, match="some aluminium"):
        engine.ohm_per_km_of(area)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    worked = {c.key: c.expected() for c in CASES}
    assert worked == {
        "rail": 4.4,
        "square": 4.0,
        "half": 50.0,
        "socket": pytest.approx(6.73, abs=0.005),
        "lauffen": pytest.approx(3.45, abs=0.005),
        "bird": pytest.approx(0.312, abs=5e-4),
    }
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    came = {c.key: c.measured() for c in CASES}
    assert came["rail"] == pytest.approx(4.1, abs=0.055)
    assert 100 * (1 - came["rail"] / 4.4) == pytest.approx(6, abs=0.5)
    assert came["square"] == pytest.approx(4.03, abs=0.005)
    assert 100 * (came["bird"] / worked["bird"] - 1) == pytest.approx(0.5, abs=0.05)
    assert 10e6 / (math.sqrt(3) * 110e3) == pytest.approx(52.5, abs=0.05)
    rail = {c.key: c.setting for c in CASES}["rail"]
    assert float(rail["ohm_per_km"]) * float(rail["length_km"]) == pytest.approx(2.41, abs=0.005)
    # The corona beside the 4.4 MW of heat, told on the page, stands in the same row of the source.
    assert "4.4 6.4 10.8" in CASES[0].sources[0].quote
