"""The pendulum clock on a journey: every figure the page's prose states, and the model against its limits.

The words themselves are read here too: the numbers in the seven catalogues are the ones asserted below.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gravity_pendulum as engine
from staunlabor.domain.experiments.gravity_pendulum import Trip, figures, measured

START = Trip()
CAYENNE = Trip(home_deg=49.0, home_m=0.0, there_deg=5.0, there_m=0.0, rock_pct=0.0)
POLE = Trip(home_deg=0.0, home_m=0.0, there_deg=90.0, there_m=0.0, rock_pct=0.0)
QUITO = Trip(home_deg=0.0, home_m=0.0, there_deg=0.0, there_m=2857.0, rock_pct=0.0)
WANK = Trip(home_deg=47.5, home_m=735.0, there_deg=47.51, there_m=1738.0, rock_pct=100.0)
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales"
#: What the prose takes from its sources. Richer 1679: "d'une ligne & un quart"; Newton, Principia III: "at the rate of
#: 2′ 28″ a day"; Bouguer after Poynting 1911: "less by 1/1331"; Hilfiker after the Britannica 1911: "a mean of ·15
#: second of retardation per day per centimetre of barometric pressure".
RICHER_MM = 1.25 * 2.2558
NEWTON_S = 148
BOUGUER = 1 / 1331
HILFIKER_S_CM = 0.15


def test_the_clock_from_the_valley_loses_23_seconds_a_day_on_the_zugspitze():
    shown = figures(START)
    assert shown.gain_s == pytest.approx(-23.0, abs=0.05)
    assert START.there_m - START.home_m == 2206
    assert measured()[2][1] == pytest.approx(-23.0, abs=0.05)
    assert measured()[1][1] == pytest.approx(-9.3, abs=0.05)
    assert measured()[0][1] == 0
    assert figures(replace(START, rock_pct=0.0)).gain_s == pytest.approx(-30.3, abs=0.05)


def test_the_share_of_rock_is_the_whole_per_cent_nearest_to_what_was_measured():
    def nearest(trip: Trip, wanted: float) -> int:
        return min(range(101), key=lambda p: abs(figures(replace(trip, rock_pct=float(p))).gain_s - wanted))

    assert nearest(START, measured()[2][1]) == 67
    assert nearest(WANK, measured()[1][1]) == 87
    assert nearest(QUITO, 86400 * (math.sqrt(1 - BOUGUER) - 1)) == 46


def test_a_clock_taken_to_the_pole_runs_fast_and_the_scale_shows_half_a_per_cent():
    assert figures(replace(START, there_deg=90.0, there_m=0.0)).gain_s > 0
    shown = figures(POLE)
    assert shown.gain_s == pytest.approx(228.8, abs=0.05)
    assert shown.kilo_g == pytest.approx(1005.3, abs=0.05)
    assert figures(replace(POLE, home_deg=90.0, there_deg=0.0)).kilo_g == pytest.approx(994.7, abs=0.05)
    assert shown.there_g / shown.home_g == pytest.approx(1.0053024, abs=5e-8)
    assert math.sqrt(shown.there_g / shown.home_g) == pytest.approx(1.0026477, abs=5e-8)


def test_the_pendulum_for_cayenne_is_nearly_as_much_shorter_as_richer_found():
    shown = figures(CAYENNE)
    assert -shown.screw_mm == pytest.approx(2.9, abs=0.05)
    assert pytest.approx(2.8, abs=0.05) == RICHER_MM
    assert -shown.gain_s == pytest.approx(128, abs=0.5)
    assert NEWTON_S == 2 * 60 + 28


def test_the_screw_sets_the_clock_right_again():
    for trip in (START, CAYENNE, replace(START, warmer_c=20.0)):
        shown = figures(trip)
        long = shown.home_g / math.pi**2 * (1 + engine.STEEL_PER_C * trip.warmer_c)
        # A swing across takes half the period: π·√(l/g), a second.
        assert math.pi * math.sqrt((long + shown.screw_mm / 1000) / shown.there_g) == pytest.approx(1, abs=1e-12)


def test_a_thousandth_less_gravity_costs_43_seconds_and_a_hundred_metres_1_4():
    assert 86400 * (1 - math.sqrt(0.999)) == pytest.approx(43, abs=0.5)
    up = Trip(home_deg=45.0, home_m=0.0, there_deg=45.0, there_m=100.0, rock_pct=0.0)
    assert -figures(up).gain_s == pytest.approx(1.4, abs=0.05)


def test_the_equator_pulls_less_for_two_reasons():
    """The turning alone, ω²a against gravity, is not all of it: the rest is the bulge."""
    turning = (7.292115e-5) ** 2 * engine.AXIS_M
    less = figures(POLE).there_g - figures(POLE).home_g
    assert 0 < turning < less


def test_the_widest_plateau_gives_back_a_good_third_of_what_the_height_costs():
    for trip in (START, QUITO, WANK, Trip(0.0, 0.0, 0.0, 9000.0), Trip(45.0, 0.0, 45.0, 1000.0)):
        shown = figures(replace(trip, rock_pct=100.0))
        assert 1 / 3 < -shown.rock_s / shown.height_s < 0.4


def test_the_fall_with_the_height_is_nearly_the_inverse_square_and_its_last_term_small():
    for height in (100.0, 3000.0, 9000.0):
        shown = figures(Trip(45.0, 0.0, 45.0, height, 0.0))
        assert shown.there_g / shown.home_g == pytest.approx((6371000 / (6371000 + height)) ** 2, abs=1e-5)
    up = 9000 / engine.AXIS_M
    assert 3 * up**2 < 0.01 * 2 * up


def test_the_cold_up_there_takes_back_a_part():
    # The standard atmosphere's 6.5 °C a kilometre over the 2206 m.
    colder = 6.5 * 2.206
    assert colder == pytest.approx(14.3, abs=0.05)
    assert figures(replace(START, warmer_c=-14.3)).gain_s == pytest.approx(-15.9, abs=0.05)


def test_the_thinner_air_would_give_back_two_and_a_half_seconds():
    def mercury_cm(height: float) -> float:
        return 76 * (1 - 0.0065 * height / 288.15) ** 5.25588

    assert HILFIKER_S_CM * (mercury_cm(735) - mercury_cm(2941)) == pytest.approx(2.5, abs=0.05)


def test_a_hollow_under_the_clock_costs_a_second_in_four_months():
    less = engine.G_M3_KG_S2 * engine.ROCK_KG_M3 * 4 / 3 * math.pi * 10**3 / 20**2
    slower = 86400 * less / (2 * 9.81)
    assert slower == pytest.approx(0.008, abs=0.0005)
    assert 1 / slower / 30.4 == pytest.approx(4, abs=0.1)


def test_the_parts_add_up_to_the_rate_and_a_clock_that_stays_runs_true():
    for trip in (START, CAYENNE, QUITO, WANK, Trip(12.0, 4000.0, 71.0, 300.0, 55.0, -17.0)):
        shown = figures(trip)
        parts = shown.latitude_s + shown.height_s + shown.rock_s + shown.warmth_s
        assert parts == pytest.approx(shown.gain_s, abs=1e-9)
        stays = figures(replace(trip, home_deg=trip.there_deg, home_m=trip.there_m, warmer_c=0.0))
        assert stays.gain_s == 0
        assert stays.screw_mm == pytest.approx(0, abs=1e-9)
        assert stays.kilo_g == pytest.approx(1000)


def test_every_corner_of_the_sliders_gives_a_rate_under_an_hour_a_day():
    for home in engine.LATITUDE_DEG:
        for there in engine.LATITUDE_DEG:
            for low in engine.HEIGHT_M:
                for high in engine.HEIGHT_M:
                    for rock in engine.ROCK_PCT:
                        for warmer in engine.WARMER_C:
                            assert abs(figures(Trip(home, low, there, high, rock, warmer)).gain_s) < 400


@pytest.mark.parametrize(
    "wrong",
    [{"home_deg": -1.0}, {"there_deg": 91.0}, {"home_m": -1.0}, {"there_m": math.nan}, {"rock_pct": 101.0}],
)
def test_the_bounds_are_kept(wrong):
    with pytest.raises(ValueError, match="to"):
        replace(START, **wrong)


@pytest.mark.parametrize("result", results("gravitypendulum"), ids=lambda r: r.key)
def test_the_checks_hold(result):
    assert result.deviation <= result.tolerance


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_state_these_figures(code):
    own = json.loads((LOCALES / f"exhibits/gravitypendulum/{code}.json").read_text(encoding="utf-8"))["experiments"]
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]
    words, cases = own["gravitypendulum"], own["checks"]["cases"]["gravitypendulum"]
    mark = "." if code in ("de-CH", "en", "zh") else ","

    def states(text: str, *figures_: str) -> None:
        for figure in figures_:
            assert figure.replace(".", mark) in text, (figure, text)

    states(card["gravitypendulum"]["summary"], "23")
    states(words["at"]["clock"], "2206 m")
    states(words["model"]["answer"], "994.7 g")
    states(words["model"]["gain"], "43")
    states(words["model"]["places"], "100 m", "1.4")
    states(words["model"]["richer"], "1672", "2.8 mm", "2.9 mm", "2 min 28 s", "2 min 8 s")
    states(words["model"]["caves"], "10 m", "20 m", "0.008 s")
    states(words["computed"]["chosen"], "67 %", "23.0 s", "87 %", "46 %")
    states(words["computed"]["left_out"], str(HILFIKER_S_CM), "2.5 s")
    states(words["sweet"]["measured"], "9.3 s", "23.0 s", "30.3 s")
    states(words["sweet"]["cold"], "14.3 °C", "15.9 s")
    states(words["play"]["rock_hint"], "67 %")
    states(cases["cayenne"]["why"], "2.2558 mm", "2.82 mm")
    states(cases["quito"]["why"], "1118", "1331")
    states(cases["gain"]["title"], "229 s") if code != "zh" else states(cases["gain"]["title"], "229")
    states(cases["gain"]["step"], "1.0053024", "1.0026477", "228.8 s")
    for key, digits in (
        ("gammae", "9.7803"),
        ("k", "0.0019319"),
        ("e2", "0.0066944"),
        ("f", "0.0033528"),
        ("m", "0.0034498"),
    ):
        states(words["symbols"][key], digits)


def test_the_constants_in_the_legends_are_the_engines():
    assert round(engine.EQUATOR_M_S2, 4) == 9.7803
    assert round(engine.SOMIGLIANA, 7) == 0.0019319
    assert round(engine.ECCENTRICITY_SQ, 7) == 0.0066944
    assert round(engine.FLATTENING, 7) == 0.0033528
    assert round(engine.TURNING, 7) == 0.0034498
