"""The soap bubble that turns black (the page ``bubblecolours``): the figures its texts state in seven languages, the one wave
turned over, the slant, the draining against the paper's own numbers, Newton's table, the refusals and the check cases."""

import json
import math
import re
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import bubblecolours as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bubble_colours as engine
from staunlabor.domain.experiments.bubble_colours import Bubble, colour, figures, height_of, share, thickness_nm
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/bubblecolours"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: Newton, Opticks, book II, part I, observation 17: the black spot was "sometimes more than 1/2 or 3/4 of an Inch in breadth".
SPOT_INCH = (0.5, 0.75)
#: Monier and others 2024: how tall their flat films were, mm.
FILMS_MM = (5, 30)
COMMAS = ("es", "fr", "it", "hu")


def words(code: str) -> dict:
    text = (LOCALES / f"{code}.json").read_text().replace("\u00a0", " ").replace("\u202f", " ")
    return json.loads(text)["experiments"]


def test_green_light_is_bright_at_a_quarter_wave_and_gone_at_half_a_wave_in_the_water() -> None:
    bright, gone = 550 / (4 * 1.333), 550 / (2 * 1.333)
    assert (round(bright), round(gone)) == (103, 206)
    assert share(bright, 550) == pytest.approx(engine.most())
    assert share(gone, 550) == pytest.approx(0, abs=1e-15)
    assert all(share(d, 550) < share(bright, 550) for d in (bright - 5, bright + 5))


def test_a_film_without_thickness_sends_nothing_back_unless_both_waves_were_turned_over() -> None:
    for nm in (400, 550, 700):
        assert share(0, nm) == 0
        assert share(0, nm, both_turned=True) == pytest.approx(engine.most())
    assert max(colour(4)) < 0.01
    assert min(colour(4, both_turned=True)) > 0.98


def test_the_black_film_sends_back_250_times_less_than_the_brightest() -> None:
    black = figures(Bubble(150, 0.8)).green_pct
    assert f"{100 * engine.most():.1f} {black:.2f}" == "7.8 0.03"
    assert 100 * engine.most() / black == pytest.approx(250, rel=0.02)
    assert f"{(1.333 - 1) / (1.333 + 1):.3f}" == "0.143"


def test_at_a_slant_the_same_colour_needs_a_thicker_film_at_most_1_51_times() -> None:
    assert 1 / engine.inside_cos(0) == pytest.approx(1.51, abs=0.005)
    # Newton's table, 10 for light square on: within a fiftieth of each of his thicknesses.
    for degrees, his in ((15, 10.25), (30, 10.8), (45, 11.8), (60, 13), (75, 14.5), (90, 15.2)):
        assert 10 / engine.inside_cos(math.cos(math.radians(degrees))) == pytest.approx(his, rel=0.02)
    # Straight along the film everything comes back.
    assert share(4, 550, 0) == 1


def test_a_line_of_one_thickness_slides_down_as_the_paper_has_it() -> None:
    # At 80 % after the time T: 10 s for 1000 nm, 105 s for the beginning of black.
    assert height_of(1000, 10) == pytest.approx(0.8)
    assert figures(Bubble()).black_at_s == pytest.approx(105, abs=0.5)
    # The page's curve and the points read off the paper's figures 3b and 5a.
    for u, high in (
        (0.5, 0.97),
        (0.75, 0.9),
        (1.0, 0.8),
        (1.25, 0.67),
        (1.5, 0.57),
        (2.0, 0.41),
        (2.5, 0.29),
        (3.0, 0.22),
    ):
        assert height_of(1000, 10 * u) == pytest.approx(high, abs=0.035)
    # "between 20 s and 30 min for the 0.2 μm-thick fringe to reach z/H = 0.5".
    assert 20 < 55.5 < 1800
    assert height_of(200, 55.473) == pytest.approx(0.5, abs=1e-4)


def test_the_film_thins_upwards_and_with_time_and_goes_black_under_38_nm() -> None:
    assert round(engine.BLACK_NM) == 38
    places = [k / 50 for k in range(51)]
    for time_s in (1, 40, 300):
        thick = [thickness_nm(time_s, z) for z in places]
        assert all(a >= b for a, b in pairwise(thick))
        assert set(thick) & {4.0} and not [d for d in thick if 4 < d < engine.BLACK_NM]
    assert thickness_nm(1, 0.5) == engine.THICKEST_NM == 4000
    edge = figures(Bubble(120)).black_from
    assert thickness_nm(120, edge + 1e-9) == 4
    assert thickness_nm(120, edge - 1e-9) == pytest.approx(engine.BLACK_NM)


def test_the_page_starts_with_a_small_black_top_and_newtons_orange_at_the_spot() -> None:
    shown = figures(Bubble())
    assert (round(shown.thick_nm), round(100 * shown.black_from)) == (146, 98)
    assert engine.NEWTON[shown.newton][:2] == (1, "orange")
    assert shown.detour_nm == pytest.approx(2 * 1.333 * shown.thick_nm)
    # Under a hundredth of the height the page calls nothing black yet: the first 29 s.
    assert figures(Bubble(29)).black_from >= 0.99 > figures(Bubble(30)).black_from
    assert round(100 * figures(Bubble(300)).black_from) == 23


def test_the_status_lines_cases_are_all_met() -> None:
    assert figures(Bubble(1, 0.2)).thick_nm == 4000
    assert figures(Bubble(1, 0.2)).newton == -1
    assert 584 < figures(Bubble(10, 0.8)).thick_nm < 4000 and figures(Bubble(10, 0.8)).newton == -1
    assert figures(Bubble(150, 0.8)).newton == 0 and figures(Bubble(150, 0.8)).thick_nm == 4
    assert figures(Bubble(150, 0)).black_at_s is None
    # Every colour of the table is met on the way, and beyond 584 nm none.
    assert {engine.newton_index(d) for d in range(4, 700)} == set(range(-1, len(engine.NEWTON)))
    assert engine.newton_index(584) >= 0 > engine.newton_index(585)


def test_newtons_names_and_the_pages_colours_agree_but_for_his_second_red() -> None:
    def rgb(order: int, name: str) -> tuple[float, float, float]:
        return colour(next(mil for o, n, mil in engine.NEWTON if (o, n) == (order, name)) * 25.4)

    assert min(rgb(1, "white")) > 0.9
    for order, name, strongest in ((1, "red", 0), (2, "violet", 2), (2, "blue", 2), (2, "green", 1), (2, "scarlet", 0)):
        found = rgb(order, name)
        assert found.index(max(found)) == strongest, (order, name)
    red, green, blue = rgb(2, "red")
    assert red > green > blue and green > 0.4  # orange


def test_newtons_whitest_and_darkest_films_lie_5_and_3_per_cent_off() -> None:
    white, violet = results("bubblecolours")[1:3]
    assert (round(white.measured), round(white.expected), round(100 * (white.measured / white.expected - 1))) == (
        103,
        98,
        5,
    )
    assert (round(violet.measured), round(violet.expected), round(100 * (1 - violet.measured / violet.expected))) == (
        207,
        213,
        3,
    )


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures(code: str) -> None:
    texts = words(code)
    page, cases = texts["bubblecolours"], texts["checks"]["cases"]["bubblecolours"]

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if code in COMMAS else number) in text, (number, text)

    has(page["model"]["shimmer"], "550 nm", "103 nm", "206 nm")
    has(page["model"]["slant"], "1.51")
    has(page["model"]["slides"], "80 %", "1000 nm", "10", "38 nm", "105")
    has(page["sweet"]["numbers"], "4 nm", "250", "0.03", "7.8")
    has(page["computed"]["share"], "7.8 %")
    has(page["computed"]["thickness"], "38 nm", "4 nm")
    assert re.findall(r"\d+", page["computed"]["system"]) == [str(len(WAVELENGTHS_NM))] == ["81"]
    low, high = FILMS_MM
    assert re.search(rf"\b{low}\D+{high} mm", page["computed"]["sources"])
    # "More than a centimetre", sometimes.
    assert 1 < SPOT_INCH[0] * 2.54 < SPOT_INCH[1] * 2.54 < 2
    has(page["symbols"]["n"], "1.333")
    has(page["symbols"]["r"], "0.143")
    has(page["chart"]["caption"], "38 nm")
    has(page["play"]["caption"], "4000 nm")
    settings = {case.key: case.setting for case in checks.CASES}
    for key, time_s, spot in (
        ("bright", "51.3", "80 %"),
        ("white", "53.1", "80 %"),
        ("violet", "30.5", "80 %"),
        ("slant", "17", "97 %"),
        ("black", "150", "80 %"),
        ("halfway", "55.5", "50 %"),
    ):
        has(cases[key]["setting"], time_s, spot)
        assert settings[key]["time_s"] == float(time_s)
        assert f"{100 * float(settings[key]['spot']):.0f} %" == spot
    assert [case.key for case in checks.CASES if case.derived] == [key for key in cases if "step" in cases[key]]


def test_a_set_up_case_shows_what_it_says() -> None:
    settings = {case.key: Bubble(**{k: float(v) for k, v in case.setting.items()}) for case in checks.CASES}
    for key, thick in (
        ("bright", 103.15),
        ("white", 98.4),
        ("violet", 212.7),
        ("slant", 150),
        ("black", 4),
        ("halfway", 200),
    ):
        assert figures(settings[key]).thick_nm == pytest.approx(thick, rel=0.005), key
    # From the side the light meets the bubble's wall at the angle whose sine is the height.
    assert math.degrees(math.asin(settings["slant"].spot)) == pytest.approx(75, abs=1.1)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"time_s": 0.5}, "1 to 300 seconds"),
        ({"time_s": math.nan}, "1 to 300 seconds"),
        ({"spot": 1.1}, "between the foot and the top"),
        ({"view_deg": 91}, "from the side, from above"),
    ],
)
def test_the_bubble_refuses_what_it_cannot_be(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Bubble(**change)


def test_a_film_is_naught_or_more_thick_and_met_from_the_front() -> None:
    for args in ((-1, 550), (math.nan, 550), (100, 0), (100, 550, 1.1)):
        with pytest.raises(ValueError, match="naught or more thick"):
            share(*args)


def test_the_check_cases_hold() -> None:
    for result in results("bubblecolours"):
        assert result.deviation <= result.tolerance, result.key
