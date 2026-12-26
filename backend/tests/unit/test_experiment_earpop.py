"""The pop in the ear: the engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: the air in the valley and at the top, the
first pop and those after it, the spread between ears, the push on the eardrum, the depth of water, the pressure chamber; the closed
form against a ride in small steps; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eardrum_pressure as engine
from staunlabor.domain.experiments import earpop_figures as figures
from staunlabor.domain.experiments import earpop_moment as moment

pytestmark = pytest.mark.unit

PAGE = engine.Ride()
EVERY_MINUTE = engine.Ride(swallow="minute")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"

#: Peters et al. 2023, Table 1, both sides, three sessions: opening pressure and its standard deviation while the pressure falls,
#: kPa; how often the tube opens a minute; the people. The chamber's fall in that minute, hPa.
OPENS_KPA, SPREAD_KPA = (2.60, 2.72, 2.63), (0.95, 0.92, 0.89)
OFTEN, OFTEN_SPREAD, PEOPLE, FALL_HPA = 7.9, 4.7, 20, 200.0
#: The same table: how long the tube stays open while the pressure falls, both sides, ms.
OPEN_MS = (793.8, 790.6, 806.6)
#: Meyer et al. 2013: opening and closing pressure, the latter's deviation, hPa; the people.
MEYER_OPENS, MEYER_SHUTS, MEYER_SPREAD, MEYER_PEOPLE = 30.2, 9.1, 7.7, 39
#: Sun 2012: ears, the lack of pressure in daPa, the weaker echoes in dB (up to 1000 Hz), and where they hardly change, Hz; from
#: there up to the second figure they are weaker again.
SUN_EARS, SUN_DAPA, SUN_WEAKER, SUN_SAME, SUN_AGAIN = 27, (40, 420), ((4, 6), (10, 12)), 2000, 6000
#: Wikipedia, "Eustachian tube": its length, mm. Wikipedia (de), "Luftseilbahn Schwägalp–Säntis": heights, m, and
#: minutes ("Stand 2012") of the old car, closed for a new one in 2026.
TUBE_MM, SAENTIS_M, SAENTIS_MIN = 35, (1350.50, 2472.98), 10


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads((LOCALES / "exhibits/earpop/de-CH.json").read_text(encoding="utf-8"))["experiments"]["earpop"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def _pop_heights(ride: engine.Ride) -> list[float]:
    """Metres above the valley at which the tube opens, found in steps of a hundredth of a metre without the closed form."""
    held, found = engine.outside_hpa(ride.valley_m), []
    for k in range(round(ride.rise_m * 100) + 1):
        air = engine.outside_hpa(ride.valley_m + k / 100)
        if held - air >= ride.opening_hpa:
            held = air + engine.CLOSING_HPA
            found.append(k / 100)
    return found


def test_the_ride_is_the_old_saentis_cable_cars_rounded():
    assert abs(PAGE.valley_m - SAENTIS_M[0]) < 5 and abs(PAGE.valley_m + PAGE.rise_m - SAENTIS_M[1]) < 5
    assert PAGE.minutes == SAENTIS_MIN and f"{SAENTIS_MIN} Minuten" in said("play.way_hint")
    assert "von 1350 m um 1120 m hinauf" in said("sweet.people")
    found = figures(PAGE)
    assert "alten Säntisbahn, die bis 2026 fuhr" in said("sweet.people") and "bis 2026" in said("play.way_hint")
    assert f"von {found.valley_hpa:.0f} auf {found.top_hpa:.0f} hPa" in said("sweet.people")


def test_the_first_pop_comes_after_250_m_and_five_more_every_166_to_178_m():
    heights, found = _pop_heights(PAGE), figures(PAGE)
    assert found.pops == len(heights) == 6 and found.first_m == pytest.approx(heights[0], abs=0.02)
    assert f"nach {found.first_m:.0f} m und dann noch fünfmal" in said("sweet.people")
    apart = [b - a for a, b in pairwise(heights)]
    assert f"alle {min(apart):.0f} bis {max(apart):.0f} m" in said("sweet.people")


def test_ears_differ_so_much_that_the_first_pop_comes_between_160_and_340_m():
    spread = sum(SPREAD_KPA) / 3 * 10
    low, high = (figures(replace(PAGE, opening_hpa=26 + s)).first_m or 0 for s in (-spread, spread))
    assert (round(low, -1), round(high, -1)) == (160, 340)
    assert "zwischen etwa 160 und 340 m" in said("sweet.people")


def test_the_page_quotes_the_two_studies_of_the_tube():
    assert 10 * min(OPENS_KPA) == PAGE.opening_hpa == 26 and round(10 * max(OPENS_KPA)) == 27
    text = said("computed.measured")
    assert "26 bis 27 hPa an drei Tagen" in text and f"an {PEOPLE} gesunden" in text
    assert "rund 9 hPa" in text and {round(10 * s) for s in SPREAD_KPA} <= {9, 10}
    assert engine.CLOSING_HPA == MEYER_SHUTS and f"{MEYER_SHUTS} hPa mit einer Streuung von {MEYER_SPREAD}" in text
    assert f"für {MEYER_PEOPLE} Personen" in text and f"bei {MEYER_OPENS} hPa" in text
    assert "26 hPa" in said("play.opening_hint")
    assert f"{PAGE.opening_hpa - engine.CLOSING_HPA:.1f} hPa" in said("computed.count")


def test_in_the_pressure_chamber_the_model_pops_11_times_where_7_9_were_measured():
    rise = next(h for h in range(3000) if engine.outside_hpa(h) <= engine.SEA_HPA - FALL_HPA)
    chamber = figures(engine.Ride(valley_m=0.0, rise_m=float(rise), minutes=1.0))
    assert chamber.pops == 11 and abs(chamber.pops - OFTEN) < OFTEN_SPREAD
    text = said("computed.chamber")
    assert "um 200 hPa" in text and f"{OFTEN}-mal, mit einer Streuung von {OFTEN_SPREAD}" in text and "11-mal" in text
    # Both places name the same possible reasons.
    checks = json.loads((LOCALES / "exhibits/earpop/de-CH.json").read_text(encoding="utf-8"))["experiments"]["checks"]
    why = checks["cases"]["earpop"]["chamber"]["why"]
    assert "Mögliche Gründe:" in why and why[why.index("Mögliche") :] == text[text.index("Mögliche") :]
    assert all(750 < ms < 1000 for ms in OPEN_MS) and "fast eine Sekunde offen" in text


def test_the_push_on_the_eardrum_is_the_weight_of_just_under_16_g():
    found = figures(PAGE)
    assert f"{found.push_n:.3f}" == "0.153" and round(engine.DRUM_M2 * 1e6) == 59
    grams = 1000 * found.push_n / engine.G0
    assert 15.5 < grams < 16
    for part in ("59 mm²", "0.153 N", "knapp 16 g"):
        assert part in said("model.push")
    # Just before the first pop the moment says the same.
    assert moment(PAGE, 2.2316).grams == pytest.approx(grams, abs=0.01)


def test_water_presses_as_hard_at_27_cm():
    assert f"in {100 * 2600 / (998 * 9.80665):.0f} cm Tiefe" in said("sweet.water")


def test_the_page_quotes_the_echoes_and_the_tube():
    text = said("model.muffled")
    low, high = (round(d / 10) for d in SUN_DAPA)
    assert f"{SUN_EARS} Ohren mit {low} bis {high} hPa" in text and f"bei {SUN_SAME} Hz" in text
    assert f"zwischen {SUN_SAME} und {SUN_AGAIN} Hz wurde es wieder schwächer" in text
    for a, b in SUN_WEAKER:
        assert f"um {a} bis {b} dB" in text
    assert f"etwa {TUBE_MM} mm" in said("model.room")


def test_the_air_is_the_standard_atmospheres():
    assert engine.outside_hpa(0) == 1013.25 and f"{engine.POWER:.3f}" == "5.256"
    assert "1013.25 hPa und 15 °C" in said("computed.air") and "6.5 °C kälter" in said("computed.air")
    assert engine.LAPSE_K_M * 1000 == 6.5 and f"{engine.SEA_K - 273.15:.2f}" == "15.00"
    assert "5.256" in said("symbols.k") and "288.15 K" in said("symbols.T0") and "0.0065 K/m" in said("symbols.L")


def test_going_down_the_tube_never_opens_by_itself():
    for ride in (PAGE, replace(PAGE, opening_hpa=12.0), engine.Ride(valley_m=0.0, rise_m=2500.0)):
        top = moment(ride, ride.minutes).pops
        assert moment(ride, 2 * ride.minutes).pops == top == figures(ride).pops
    home = moment(PAGE, 20.0)
    assert home.difference_hpa == pytest.approx(-6 * 16.9) and figures(PAGE).short_hpa == pytest.approx(6 * 16.9)


def test_a_swallow_evens_out_the_pressure_either_way():
    for at in (1.5, 5.0, 10.0, 17.3):
        assert moment(PAGE, at, [at]).difference_hpa == 0 and not moment(PAGE, at, [at]).popped
    # What was swallowed later does not count yet, and the pops before a swallow stay counted.
    assert moment(PAGE, 5.0, [9.0]) == moment(PAGE, 5.0)
    assert moment(PAGE, 5.0, [5.0]).pops == 2


def test_with_a_swallow_every_minute_the_ear_never_pops_by_itself_on_this_ride():
    found = figures(EVERY_MINUTE)
    assert found.pops == 0 and found.first_m is None and f"{found.short_hpa:.1f}" == "11.7"
    assert moment(EVERY_MINUTE, 20.0).difference_hpa == 0
    # Fast enough, it still does.
    fast = figures(replace(EVERY_MINUTE, minutes=2.0, rise_m=2000.0))
    assert fast.pops > 0 and fast.first_m is not None


@pytest.mark.parametrize("ride", [PAGE, EVERY_MINUTE, engine.Ride(0.0, 2500.0, 3.0, 12.0, "minute")])
def test_the_ear_of_a_moment_is_that_of_a_ride_in_small_steps(ride: engine.Ride):
    held, pops, short, steps = engine.outside_hpa(ride.valley_m), 0, 0.0, 200_000
    end = 2 * ride.minutes
    swallowed = 0
    for k in range(1, steps + 1):
        minute = end * k / steps
        up = min(minute, end - minute) / ride.minutes
        air = engine.outside_hpa(ride.valley_m + up * ride.rise_m)
        if held - air >= ride.opening_hpa:
            held, pops = air + engine.CLOSING_HPA, pops + 1
        short = max(short, air - held)
        if ride.swallow == "minute" and math.floor(minute) > swallowed:
            held, swallowed = air, math.floor(minute)
        if k % 20_000 == 7:
            now = moment(ride, minute)
            assert (now.difference_hpa, now.pops) == (pytest.approx(held - air, abs=0.05), pops)
    assert figures(ride).pops == pops and figures(ride).short_hpa == pytest.approx(short, abs=0.02)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"valley_m": -1.0}, "0 to 3000 m"),
        ({"rise_m": 2501.0}, "50 to 2500 m"),
        ({"minutes": 0.5}, "1 to 60 minutes"),
        ({"opening_hpa": 9.0}, "12 to 60 hPa"),
        ({"opening_hpa": math.nan}, "12 to 60 hPa"),
        ({"swallow": "often"}, "never or every minute"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("minute", [-0.1, 20.1, math.nan])
def test_it_refuses_a_moment_off_the_ride(minute: float):
    with pytest.raises(ValueError, match="there and back"):
        moment(PAGE, minute)


def test_every_check_holds():
    found = {r.key: r for r in results("earpop")}
    assert list(found) == ["top", "chamber", "first", "push", "descent", "minute"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    # The checks' words: 112 m sink between two swallows, from 1462 to 1350 m.
    assert PAGE.rise_m / PAGE.minutes == 112
