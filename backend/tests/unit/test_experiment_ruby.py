"""Why the ruby is red (the page ``ruby``): the figures its texts state in seven languages, the two bands and the gap between them, what
the lamp does half way, every colour the status line names, the refusals and the check cases."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import ruby as checks
from staunlabor.domain.experiments import crystal_colour as engine
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM
from staunlabor.domain.experiments.crystal_colour import Stone, bands_ev, colour, figures, passing, taking

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/ruby"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
COMMAS = ("es", "fr", "it", "hu")
RUBY, EMERALD = Stone(), Stone("beryl", 2.05)
#: Half way between the two, with little chromium: the page's text on alexandrite.
HALF_WAY = Stone("corundum", 2.14, 2.0)


def words(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text().replace("\u00a0", " "))["experiments"]


def test_the_two_bands_and_the_gap_lie_where_the_text_says() -> None:
    def places(stone: Stone) -> tuple[int, int, int]:
        shown = figures(stone)
        return round(shown.first_nm), round(shown.second_nm), shown.window_nm

    assert places(RUBY) == (556, 406, 464)
    assert places(EMERALD) == (605, 434, 499)
    # Within 1 % of the second band measured in ruby, 409 nm: what the number B was chosen for.
    assert figures(RUBY).second_nm == pytest.approx(409, rel=0.01)


def test_red_comes_through_the_ruby_and_the_gaps_light_through_the_emerald() -> None:
    def through(stone: Stone, nm: int) -> float:
        return passing(stone.field_ev, engine.depth(stone))[WAVELENGTHS_NM.index(nm)]

    assert through(RUBY, 650) > 0.9 > 0.3 > through(RUBY, 465) > 0.2
    assert through(RUBY, 550) < 1e-9
    assert through(EMERALD, 500) > 0.8 > 0.25 > through(EMERALD, 650) > 0.2
    assert (round(figures(RUBY).red_pct), round(figures(EMERALD).red_pct)) == (92, 6)
    assert round(figures(RUBY).lamp_red_pct) == 31
    assert (figures(RUBY).tone, figures(EMERALD).tone) == ("crimson", "green")


def test_the_weaker_field_alone_turns_the_same_crystal_green() -> None:
    assert f"{2.23 - 2.05:.2f} {100 * (2.23 - 2.05) / 2.23:.0f}" == "0.18 8"
    assert figures(replace(RUBY, field_ev=2.05)).tone == "green"
    # The ribbon's stone, too: 5 of a thousand places in 5 mm of corundum.
    ribbon = replace(RUBY, per_thousand=5)
    assert [figures(replace(ribbon, field_ev=f)).tone for f in (2.05, 2.15, 2.23)] == ["green", "violet", "purple"]


def test_half_way_the_lamp_doubles_the_share_of_red_and_the_stone_stays_violet() -> None:
    day, bulb = figures(HALF_WAY), figures(replace(HALF_WAY, light="bulb"))
    assert (round(day.red_pct), round(bulb.red_pct)) == (31, 62)
    assert day.tone == bulb.tone == "violet"
    assert HALF_WAY.field_ev == pytest.approx((2.05 + 2.23) / 2)


def test_a_little_chromium_in_a_thin_stone_is_pink_and_much_in_a_thick_one_deep_red() -> None:
    thin, thick = replace(RUBY, per_thousand=1, thick_mm=1), replace(RUBY, per_thousand=20, thick_mm=10)
    assert figures(thin).tone == "purple" and figures(thin).bright_pct > 60
    assert figures(thick).tone == "red" and figures(thick).bright_pct < 3


def test_beryl_has_its_places_7_6_times_less_dense() -> None:
    assert f"{engine.PLACES_CM3['corundum'] / engine.PLACES_CM3['beryl']:.1f}" == "7.6"
    assert f"{engine.depth(RUBY):.1f} {engine.depth(EMERALD):.1f}" == "38.2 5.0"
    assert len(WAVELENGTHS_NM) == 81


def test_without_chromium_the_stone_is_the_lamps_white() -> None:
    for light in engine.LAMPS_K:
        clear = Stone(per_thousand=0, light=light)
        assert colour(clear.field_ev, engine.depth(clear), light) == pytest.approx((1, 1, 1))
        assert (figures(clear).tone, figures(clear).bright_pct) == ("clear", pytest.approx(100))


def test_every_colour_of_the_status_line_is_met() -> None:
    met = {
        figures(Stone(host, field / 100, share, thick, light)).tone
        for host in engine.PLACES_CM3
        for light in engine.LAMPS_K
        for field in range(195, 236, 2)
        for share in (0, 2, 10, 20)
        for thick in (1, 5, 10)
    }
    assert met == {*(name for _, name in engine.TONES), "clear", "dark"}


def test_the_first_band_follows_the_field_and_the_second_solves_its_equation() -> None:
    b = engine.RACAH_B_EV
    for field in (1.95, 2.05, 2.14, 2.23, 2.35):
        first, second = bands_ev(field)
        assert first == field
        # The page's root is the lower one of E² − (15B + 3Δ)E + 2Δ² + 27BΔ = 0.
        assert second**2 - (15 * b + 3 * field) * second + 2 * field**2 + 27 * b * field == pytest.approx(0, abs=1e-12)
        assert taking(engine.HC_EV_NM / first, field) == pytest.approx(1, abs=0.02)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures(code: str) -> None:
    texts = words(code)
    page, cases = texts["ruby"], texts["checks"]["cases"]["ruby"]

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            wanted = number.replace(".", ",") if code in COMMAS else number
            assert re.search(rf"(?<![\d.,]){re.escape(wanted)}(?!\d|[.,]\d)", text), (code, number, text)

    model, computed, sweet = page["model"], page["computed"], page["sweet"]
    has(model["lift"], "556", "605")
    has(model["second"], "406", "434", "464", "499")
    has(model["leaves"], "92", "6", "5")
    has(model["glow"], "694")
    has(computed["system"], "81")
    has(computed["places"], "7.6", "5.0", "38.2")
    has(computed["sources"], "7.6")
    has(computed["assumed"], "409")
    has(sweet["trick"], "0.18", "8", "556", "605")
    has(sweet["between"], "2.14", "31", "62")
    has(page["play"]["field_hint"], "2.05", "2.23")
    has(page["symbols"]["w"], *(f"{w:.3f}" for w in (*engine.FIRST_HALF_EV, *engine.SECOND_HALF_EV)))
    has(page["symbols"]["B"], f"{engine.RACAH_B_EV:.3f}")
    has(page["symbols"]["hc"], f"{engine.HC_EV_NM:.1f}")
    has(page["symbols"]["sigma0"], f"{engine.CROSS_SECTION_CM2 * 1e19:.2f}")
    has(cases["ruby_first"]["why"], "556", "560")
    has(cases["half_way"]["title"], "419.9")
    has(cases["ruby_depth"]["reads"], "38.2")
    has(cases["emerald_depth"]["reads"], "5.0")
    assert set(page["play"]["status"]) == {*(name for _, name in engine.TONES), "clear", "dark", "none", "share"}


def test_the_check_cases_hold_and_start_from_the_pages_two_stones() -> None:
    found = {result.key: result for result in results("ruby")}
    assert list(found) == [case.key for case in checks.CASES]
    for result in found.values():
        assert abs(result.deviation) <= result.tolerance, result.key
        Stone(**result.setting)
    assert Stone(**found["ruby_first"].setting) == RUBY
    assert Stone(**found["emerald_first"].setting) == EMERALD
    assert Stone(**found["half_way"].setting) == HALF_WAY


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"host": "quartz"}, "corundum or beryl"),
        ({"light": "candle"}, "daylight or a bulb"),
        ({"field_ev": 1.94}, "1.95 to 2.35 eV"),
        ({"field_ev": math.nan}, "1.95 to 2.35 eV"),
        ({"per_thousand": 20.1}, "0 to 20 of a thousand"),
        ({"thick_mm": 0.9}, "1 to 10 mm"),
    ],
)
def test_a_stone_beyond_the_page_is_refused(change: dict, message: str) -> None:
    with pytest.raises(ValueError, match=message):
        Stone(**change)
