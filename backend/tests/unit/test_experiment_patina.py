"""The green copper roof: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: the first year's loss, the ages at which the roof is dark, green and no longer changes, in the
town, in the industrial place and in the country, with today's ratio and a historic roof's; the yearly loss as it falls; the time each further
micrometre takes; the swelling of the layers; the measured old roofs and what trade rules say; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import patina_figures as figures
from staunlabor.domain.experiments.copper_patina import (
    BROWN_SWELL,
    COPPER_G_CM3,
    COVER_UM,
    DARK_UM,
    GREEN_SWELL,
    PLACES,
    RATIO,
    RUNOFF,
    YEAR_DAYS,
    Setup,
    first_year_um,
    green_years,
    layers,
    loss_um,
    micrometre_years,
    steady_years,
)

pytestmark = pytest.mark.unit

PAGE = Setup()
CORNERS = [Setup(p, 0.0, r, q) for p, r, q in itertools.product(PLACES, RUNOFF, RATIO)]
#: Chang and others 2017, table 3: brown and green, µm, and their ratio, on eight historic roofs.
OLD_ROOFS = {
    "Prague": (4.2, 42.5, 10.6),
    "Graz": (9.1, 13.3, 1.5),
    "Drottningholm": (9.5, 23.4, 2.5),
    "Maria Dreieichen": (9.9, 11.2, 1.2),
    "Helsinki": (1.1, 8.7, 8.1),
    "Elsinore": (4.1, 15.4, 3.7),
    "Vienna": (9.7, 10.6, 1.1),
    "Stockholm": (10.3, 17.4, 1.6),
}


def test_the_town_roof_darkens_within_the_first_half_year_and_is_green_after_thirty_four():
    assert first_year_um("town") == pytest.approx(1.37, abs=0.005)
    assert layers(PAGE, 0.42).brown_um < DARK_UM < layers(PAGE, 0.44).brown_um
    assert green_years(PAGE) == pytest.approx(33.6, abs=0.05)
    ten = layers(PAGE, 10)
    assert (round(ten.brown_um, 1), round(ten.green_um, 1)) == (5.6, 6.2)
    hundred = layers(PAGE, 100)
    assert (round(hundred.loss_um), round(hundred.brown_um), round(hundred.green_um)) == (30, 18, 20)


def test_every_year_takes_less_until_only_the_rain_is_left():
    coming = [figures(Setup(years=years)).coming_um for years in (0, 10, 34, 100, 290)]
    assert [round(value, 2) for value in coming] == [1.37, 0.43, 0.29, 0.20, 0.15]
    assert figures(PAGE).washed_year_um == pytest.approx(0.145, abs=0.001)
    assert steady_years(PAGE) == pytest.approx(280, abs=0.5)
    at_end, later = layers(PAGE, 281), layers(PAGE, 300)
    assert later.green_um == pytest.approx(at_end.green_um, abs=1e-9)
    assert round(later.green_um) == 25 and round(later.brown_um) == 22


def test_where_the_air_is_dirty_it_is_sooner_and_in_the_country_perhaps_never():
    assert green_years(Setup("industry")) == pytest.approx(26, abs=0.5)
    country = Setup("country")
    assert first_year_um("country") == pytest.approx(0.65, abs=0.005)
    assert green_years(country) is None
    assert steady_years(country) == pytest.approx(16.5, abs=0.05)
    assert layers(country, 300).green_um == pytest.approx(1.7, abs=0.05)
    assert green_years(Setup("country", 0.0, 0.3)) == pytest.approx(131, abs=0.5)


def test_only_with_more_rain_does_the_country_stand_still_within_the_measured_years():
    # Stoevska-Gogovska 2022, table 5: the last plate of the country's series, 3775 days, 217.50 mg/dm².
    last, plate = 3775 / YEAR_DAYS, 0.1 * 217.50 / COPPER_G_CM3
    assert (round(last, 1), round(plate, 2)) == (10.3, 2.43)
    # With the page's 1.3 g/m² nobody has measured so long, in any of the places.
    for place in PLACES:
        steady = steady_years(Setup(place))
        assert steady is not None and steady > last
    fit = loss_um(Setup("country"), last)
    for tenths in range(16, 31):
        setup = Setup("country", 0.0, tenths / 10)
        steady = steady_years(setup)
        assert steady is not None and steady < 10
        assert loss_um(setup, last) > fit > plate


def test_an_old_sheet_turns_green_much_sooner_as_the_colour_study_found():
    # Leygraf and others 2019: "attained after shorter exposures than in modern copper".
    assert green_years(Setup(ratio=10.6)) == pytest.approx(6.0, abs=0.05)
    needed = [COVER_UM / GREEN_SWELL + COVER_UM / q / BROWN_SWELL for q in RATIO]
    assert [round(value, 1) for value in needed] == [9.7, 3.7]


def test_the_layers_take_more_room_than_their_copper():
    assert round(BROWN_SWELL, 2) == 1.64
    assert round(GREEN_SWELL, 2) == 4.0


def test_the_colour_study_spread_shifts_the_age_by_years():
    # 12 ± 2 µm: the ages at 10 and at 14 µm.
    def age(cover: float) -> float:
        return next(t / 10 for t in range(1, 3000) if layers(PAGE, t / 10).green_um >= cover)

    assert (round(age(10)), round(age(14))) == (24, 46)


def test_the_measured_old_roofs_lie_where_the_model_puts_them_but_thinner():
    greens = [green for _, green, _ in OLD_ROOFS.values()]
    browns = [brown for brown, _, _ in OLD_ROOFS.values()]
    assert (min(greens), max(greens), min(browns), max(browns)) == (8.7, 42.5, 1.1, 10.3)
    # The youngest, a church in Stockholm's old town, about a hundred years: 17.4 µm measured.
    church = layers(Setup(ratio=1.6), 100).green_um
    assert church == pytest.approx(25, abs=0.1)
    assert church / OLD_ROOFS["Stockholm"][1] == pytest.approx(1.4, abs=0.05)


def test_the_trade_rule_and_the_statue_of_liberty_are_faster_than_the_model():
    # NZ Metal Roofing Manufacturers: industrial 10 years, moderate 18; the statue: up in 1886, all green by 1906.
    industry, town = green_years(Setup("industry")), green_years(PAGE)
    assert industry is not None and town is not None
    assert industry > 10 and town > 18 and town > 1906 - 1886


def test_each_further_micrometre_takes_longer():
    spans = [micrometre_years("town", nth) for nth in (1, 5, 10, 20, 30)]
    assert [round(value, 1) for value in spans] == [0.6, 1.9, 2.8, 4.0, 4.8]
    assert sum(micrometre_years("town", nth) for nth in range(1, 31)) == pytest.approx(
        (30 / first_year_um("town")) ** (1 / PLACES["town"][1])
    )


def test_the_rate_falls_with_the_copper_already_gone():
    # dC/dt = n·A^(1/n)·C^(1 − 1/n): the page's second formula, against the engine's difference.
    first, n = first_year_um("town"), PLACES["town"][1]
    for years in (1.0, 20.0, 100.0):
        slope = (loss_um(PAGE, years + 1e-4) - loss_um(PAGE, years - 1e-4)) / 2e-4
        assert slope == pytest.approx(n * first ** (1 / n) * loss_um(PAGE, years) ** (1 - 1 / n), rel=1e-6)
    # Twice the copper gone, 0.71 of the pace; with n = 1/2 it would be half.
    assert 2 ** (1 - 1 / n) == pytest.approx(0.71, abs=0.005)


@pytest.mark.parametrize("setup", CORNERS)
def test_at_the_sliders_ends_nothing_shrinks_and_the_copper_adds_up(setup: Setup):
    before = None
    for years in (0.0, 0.5, 1.0, 3.0, 30.0, 100.0, 300.0):
        now = layers(setup, years)
        kept = now.brown_um / BROWN_SWELL + now.green_um / GREEN_SWELL
        assert kept + now.washed_um == pytest.approx(now.loss_um, abs=1e-9)
        assert now.washed_um <= now.loss_um
        if before:
            assert now.loss_um > before.loss_um and now.green_um >= before.green_um - 1e-9
        before = now
    age = green_years(setup)
    if age is not None:
        assert layers(setup, age).green_um == pytest.approx(COVER_UM, rel=1e-9)
    if setup.runoff == 0:
        assert steady_years(setup) is None and age is not None


def test_without_rain_the_town_is_green_after_eighteen_years():
    assert green_years(Setup(runoff=0.0)) == pytest.approx(18.3, abs=0.05)
    assert first_year_um("town") * COPPER_G_CM3 == pytest.approx(12.2, abs=0.05)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"place": "sea"}, "industry, town, country"),
        ({"years": 301.0}, "0 to 300"),
        ({"years": math.nan}, "0 to 300"),
        ({"runoff": -0.1}, "0 to 3"),
        ({"ratio": 1.0}, "1.1 to 10.6"),
    ],
)
def test_what_is_not_on_the_page_is_refused(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_an_age_or_a_micrometre_that_is_none_is_refused():
    with pytest.raises(ValueError, match="naught or more"):
        loss_um(PAGE, -1.0)
    for nth in (0, 101, True):
        with pytest.raises(ValueError, match="1st to the 100th"):
            micrometre_years("town", nth)


def test_every_check_case_holds():
    held = {r.key: r for r in results("patina")}
    assert set(held) == {"town", "industry", "layer", "green", "old", "steady"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert f"{held['town'].expected:.2f} {held['town'].measured:.2f}" == "4.92 4.83"
    assert f"{held['industry'].expected:.2f} {held['industry'].measured:.2f}" == "5.35 5.79"
    assert f"{held['layer'].expected:.1f} {held['green'].expected:.1f}" == "9.1 33.6"
    assert f"{held['old'].expected:.1f} {held['steady'].expected:.0f}" == "6.0 280"
