"""The warm rock's engine against the physics its page states.

Every figure in the page's prose is asserted here (CLAUDE.md: the prose states only what a test asserts), and the rock's temperature is held to
the heat equation and to the ground it is made for.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import geothermal_gradient as rock
from staunlabor.domain.experiments import warmrock_figures

PAGE = rock.Setup()
STEEP = replace(PAGE, relief_m=2000.0, width_km=10.0)

#: L. Rybach: his dry cut's highest point as read off figure 3, his full model's forecast and its mean error, and the wet zone's, °C.
DRY_CUT_C, FORECAST_C, FORECAST_ERROR_C, WET_C = 38, 43, 4, 26
#: Wikipedia: the Gotthard Base Tunnel's most rock, m, the summit over it, m, and its warmth, °C; the Simplon Tunnel's, expected and measured.
GOTTHARD_ROCK_M, VATGIRA_M, GOTTHARD_C, SIMPLON_EXPECTED_C, SIMPLON_C = 2450, 2983, 46, 42, 56
#: Maréchal and Perrochet: the Mont Blanc Tunnel, °C and at which kilometre, in the undisturbed rock and where the water came in.
MONT_BLANC, MONT_BLANC_WET = (29.8, 6.270), (11.5, 7.875)
#: Wikipedia, "Geothermal gradient" and "Earth's internal heat budget": the continents' mean heat flow, mW/m².
CONTINENTS = (65, 70.9)

WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/warmrock/en.json"


def _shown(value: float | None, digits: int = 1) -> str:
    assert value is not None
    return f"{value:.{digits}f}"


def test_beneath_the_summit_it_is_37_degrees_not_the_69_of_the_rule_of_thumb() -> None:
    now = warmrock_figures(PAGE)
    assert (now.cover_m, now.tunnel_m, now.ground_m) == pytest.approx((GOTTHARD_ROCK_M, 550, 3000))
    assert (_shown(now.rock_c), _shown(now.rule_c), _shown(now.flat_c)) == ("37.3", "69.0", "44.5")
    assert _shown(now.per_100_m_k) == "1.7" and _shown(now.top_c) == "-4.5"
    assert now.gradient_k_km == pytest.approx(20) and now.hectare_w == pytest.approx(600)
    assert now.flat_c is not None and now.rock_c is not None and _shown(now.flat_c - now.rock_c) == "7.2"


def test_beneath_the_valley_floor_the_mountain_keeps_it_warm() -> None:
    valley = warmrock_figures(replace(PAGE, place=0.0))
    assert _shown(valley.cover_m, 0) == "850"
    assert (_shown(valley.rock_c), _shown(valley.flat_c)) == ("24.8", "22.9")


def test_narrower_and_deeper_valleys_cool_the_summit_more() -> None:
    assert _shown(warmrock_figures(STEEP).rock_c) == "28.0"
    warmth = [warmrock_figures(replace(PAGE, relief_m=h)).rock_c or 0 for h in (0.0, 500.0, 1000.0, 1600.0, 2000.0)]
    assert warmth == sorted(warmth, reverse=True) and warmth[0] == pytest.approx(44.5)
    warmth = [warmrock_figures(replace(PAGE, width_km=w)).rock_c or 0 for w in (10.0, 20.0, 40.0)]
    assert warmth == sorted(warmth)


def test_a_rock_that_conducts_two_thirds_as_well_gives_flat_land_the_rule_of_thumb() -> None:
    now = warmrock_figures(replace(PAGE, conducts_w_mk=2.0))
    assert now.flat_c == pytest.approx(now.rule_c)


def test_halfway_up_the_slope_it_is_as_warm_as_under_flat_land() -> None:
    now = warmrock_figures(replace(PAGE, place=0.25))
    assert now.rock_c == pytest.approx(now.flat_c, abs=1e-6)
    assert (_shown(now.cover_m, 0), _shown(now.rock_c), _shown(now.rule_c)) == ("1453", "31.0", "45.6")


def test_the_wave_fades_to_a_good_third_every_3_kilometres() -> None:
    assert _shown(20 / (2 * math.pi)) == "3.2" and 1 / 3 < math.exp(-1) < 0.4

    def apart(altitude: float) -> float:
        return rock.rock_c(PAGE, 0.5, altitude) - rock.rock_c(PAGE, 0.0, altitude)

    assert apart(550 - 20_000 / (2 * math.pi)) / apart(550) == pytest.approx(math.exp(-1))
    assert apart(-20_000) < 0.05


@pytest.mark.parametrize(
    "setup", [PAGE, STEEP, replace(PAGE, relief_m=400.0, width_km=40.0), replace(PAGE, relief_m=0.0)]
)
def test_the_rock_is_as_warm_as_the_air_all_along_the_ground(setup: rock.Setup) -> None:
    for step in range(41):
        ground = rock.ground_m(setup, step / 40)
        assert rock.rock_c(setup, step / 40, ground) == pytest.approx(15 - 6.5 * ground / 1000, abs=1e-6)
    assert rock.ground_m(setup, 0.5) == pytest.approx(3000)
    assert rock.ground_m(setup, 0.0) == pytest.approx(3000 - setup.relief_m) == rock.ground_m(setup, 1.0)


@pytest.mark.parametrize("setup", [PAGE, STEEP])
@pytest.mark.parametrize("place", [0.05, 0.4, 0.5])
def test_as_much_heat_flows_into_every_piece_of_rock_as_out(setup: rock.Setup, place: float) -> None:
    d = 50.0
    side = d / (setup.width_km * 1000)
    here = rock.rock_c(setup, place, 500.0)
    around = (
        rock.rock_c(setup, place - side, 500.0)
        + rock.rock_c(setup, place + side, 500.0)
        + rock.rock_c(setup, place, 500.0 - d)
        + rock.rock_c(setup, place, 500.0 + d)
    )
    # Against the curvature in the one direction alone.
    across = rock.rock_c(setup, place - side, 500.0) + rock.rock_c(setup, place + side, 500.0) - 2 * here
    assert abs(around - 4 * here) < 1e-3 * abs(across)


def test_it_gets_warmer_all_the_way_down_whatever_is_set() -> None:
    for flow, conducts in ((40.0, 4.0), (120.0, 2.0)):
        for place in (0.0, 0.5):
            setup = replace(STEEP, flow_mw_m2=flow, conducts_w_mk=conducts, place=place)
            top = rock.ground_m(setup, place)
            down = [rock.rock_c(setup, place, top - 100 * n) for n in range(40)]
            assert down == sorted(down)


def test_where_the_valley_is_deeper_than_the_tunnel_there_is_no_rock() -> None:
    out = warmrock_figures(replace(PAGE, depth_m=1000.0, place=0.0))
    assert (out.rock_c, out.per_100_m_k, out.rule_c, out.flat_c, out.cover_m) == (None, None, None, None, 0.0)
    # The air at 2000 m, where the tunnel lies.
    assert out.top_c == pytest.approx(2.0)


def test_the_page_quotes_its_sources_figures() -> None:
    model = json.loads(WORDS.read_text(encoding="utf8"))["experiments"]["warmrock"]
    words = json.dumps(model, ensure_ascii=False).replace("\u00a0", " ")
    for said in (
        f"about {DRY_CUT_C} °C at most",
        f"forecast {FORECAST_C} °C, with a mean error of about {FORECAST_ERROR_C} °C",
        f"from {FORECAST_C} to about {WET_C} °C",
        f"up to {GOTTHARD_C} °C",
        f"{SIMPLON_EXPECTED_C} °C at most were expected and up to {SIMPLON_C} °C",
        f"Mont Blanc Tunnel {MONT_BLANC[0]} °C were measured, and a good kilometre and a half further on",
        f"only {MONT_BLANC_WET[0]} °C",
        f"is {CONTINENTS[0]} to {CONTINENTS[1]:.0f}",
        f"it is {GOTTHARD_ROCK_M} m at most",
    ):
        assert said in words, said
    assert 1.5 < MONT_BLANC_WET[1] - MONT_BLANC[1] < 1.7
    assert abs(VATGIRA_M - rock.SUMMIT_M) < 20


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"depth_m": 99.0}, "100 to 3500 m"),
        ({"relief_m": 2001.0}, "0 to 2000 m"),
        ({"width_km": 9.0}, "10 to 40 km"),
        ({"flow_mw_m2": math.nan}, "40 to 120 mW"),
        ({"conducts_w_mk": 1.9}, "2 to 4 W"),
        ({"place": 1.1}, "0 to 1"),
    ],
)
def test_it_refuses_what_is_no_mountain(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_the_checks_hold() -> None:
    shown = results("warmrock")
    assert [r.key for r in shown] == ["flow", "rule", "summit", "hills", "gotthard", "valley"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    values = {r.key: r.measured for r in shown}
    assert (
        _shown(values["gotthard"]) == "37.3"
        and _shown(values["valley"]) == "24.8"
        and _shown(values["hills"]) == "43.6"
    )
