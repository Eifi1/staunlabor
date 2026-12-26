"""The planet in its star's glare (``direct_imaging.py``): the page's start, what the disc and an even wave do, the young giant, the
formulas against each other and against the picture, every figure the page's text states, the refusals, and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import direct_imaging as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
EARTH = e.Setup("earth")
YOUNG = e.Setup("young", 133.0, 8.0, 1.65)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/hiddenplanet"
#: Traub and Oppenheimer 2010: the contrast of Trauger and Traub's laboratory (2007); half an ångström is "about half the radius of a Si
#: or O atom", nm; the mask's distance in theory and as demonstrated, widths; HR 8799's three planets, arcseconds.
LABORATORY, ATOM_NM, THEORY, SHOWN = 6e-10, 4 * 0.05, 2, 4
HR_8799_ARCSEC = (1.7, 1.0, 0.6)
#: NASA's pages on the Roman telescope's coronagraph and on the Habitable Worlds Observatory (read on 2026-12-26).
ROMAN_LAUNCH, HABITABLE_WORLDS = 2026, 25


def test_the_page_s_start_is_drowned_in_the_glare():
    f = e.figures(PAGE)
    assert f.state == "glare" and (PAGE.planet, PAGE.disc) == ("jupiter", "off")
    assert f"{f.apart_arcsec:.2f} {f.widths:.1f} {1 / f.contrast / 1e6:.0f}" == "0.51 29.9 716"
    assert 3050 < 1 / f.ratio < 3150


def test_the_disc_alone_does_not_do_but_with_an_even_wave_it_does():
    covered = replace(PAGE, disc="on")
    f = e.figures(covered)
    assert f.state == "ripple" and f.glare == 0 and round(1 / f.ratio, -2) == 1800
    assert e.figures(replace(covered, rough_nm=0.03)).state == "seen"
    # The needed error is where the ratio is ten.
    limit = e.figures(replace(covered, rough_nm=f.most_nm))
    assert limit.ratio == pytest.approx(e.CLEAR)
    # Without the disc even a perfect wave leaves the rings.
    assert e.figures(replace(PAGE, rough_nm=0.005)).state == "glare"


def test_the_planet_like_the_earth_and_what_it_takes():
    f = e.figures(EARTH)
    assert f"{1 / f.contrast / 1e9:.1f}" == "4.7"
    assert f"{f.rest / f.contrast / 1e6:.1f}" == "2.0"
    assert round(1 / e.figures(replace(EARTH, disc="on")).ratio, -3) == 12000
    assert f"{f.most_nm:.3f} {f.least_m:.1f}" == "0.015 3.1"
    assert f.most_nm < ATOM_NM / 10
    warm = e.figures(replace(EARTH, wave_um=10.0))
    assert f"{1 / warm.contrast / 1e6:.0f} {warm.least_m:.0f}" == "12 63"
    assert warm.width_arcsec / f.width_arcsec == pytest.approx(20)
    assert warm.glow > 100 * warm.reflected and f.glow < 1e-40
    assert e.figures(PAGE).glow < 1e-40
    assert e.figures(replace(EARTH, wave_um=10.0, telescope_m=40.0, disc="on")).state == "covered"


def test_the_young_giant_glows_and_shows_behind_the_disc():
    f = e.figures(YOUNG)
    planet = e.PLANETS["young"]
    assert (planet.kelvin, round(planet.kelvin - 273, -2)) == (1179.0, 900)
    assert round(1 / f.contrast, -3) == 93000 and f.glow > 1e4 * f.reflected
    assert e.figures(replace(YOUNG, disc="on")).state == "seen"
    assert f"{f.apart_arcsec:.1f}" == f"{HR_8799_ARCSEC[2]}"


def test_close_to_the_star_the_blob_or_the_disc_takes_the_planet():
    small = replace(EARTH, telescope_m=1.0)
    assert e.figures(small).state == "merged"
    assert e.figures(replace(small, disc="on")).state == "covered"
    # At three widths half of the planet's light passes.
    at_three = e.figures(replace(EARTH, disc="on", telescope_m=e.figures(EARTH).least_m))
    assert at_three.widths == pytest.approx(e.INNER)
    assert at_three.passes == pytest.approx(0.5)
    assert THEORY < e.INNER < SHOWN
    assert e.figures(replace(EARTH, disc="on", telescope_m=2.0)).passes < 0.5


def test_the_mask_s_numbers_follow_from_its_form():
    # The most of 1 − sin(u)/u lies where tan u = u.
    low, high = 4.0, 4.6
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (middle, high) if math.sin(middle) > middle * math.cos(middle) else (low, middle)
    assert 1 - math.sin(low) / low == pytest.approx(e.MOST_SINC, rel=1e-14)
    assert (1 - math.sin(e.HALF_U) / e.HALF_U) / e.MOST_SINC == pytest.approx(math.sqrt(0.5), rel=1e-14)
    assert f"{1 / e.MOST_SINC:.2f} {e.HALF_U / e.INNER:.3f} {e.STOP:.2f}" == "0.82 0.916 0.71"


def test_the_mask_is_clear_at_five_widths_and_swings_about_two_thirds_further_out():
    passed = {k: e._through(k / 100) ** 2 for k in range(1, 6001)}
    clearest = max(passed, key=lambda k: passed[k])
    assert f"{clearest / 100:.1f}" == "4.9" and passed[clearest] == pytest.approx(1, abs=1e-4)
    # Never below the half again from three widths on, and ever closer to two thirds.
    assert min(share for k, share in passed.items() if k > 300) > 0.5
    assert pytest.approx(2 / 3, abs=0.01) == 1 / e.MOST_SINC**2
    swings = [max(abs(passed[k] - 1 / e.MOST_SINC**2) for k in range(low, low + 1000)) for low in (500, 1500, 5000)]
    assert swings == sorted(swings, reverse=True) and swings[-1] < 0.05


def test_the_rings_fall_off_with_the_cube_and_the_scattered_light_with_the_square():
    near, far = e.rest(PAGE, 5.0), e.rest(PAGE, 10.0)
    assert near[0] / far[0] == pytest.approx(8)
    assert e.rest(PAGE, 0.1)[0] == 1.0
    assert e.rest(replace(PAGE, rough_nm=2.5), 5.0)[1] == pytest.approx(near[1] / 4)
    # A speckle ten times the mean: one in 22,000.
    assert round(math.exp(e.CLEAR), -3) == 22000


def test_the_picture_s_scattered_light_has_the_formula_s_mean():
    # Far from the star and with a rough wave, so that the rings hardly count.
    setup = e.Setup("young", 133.0, 40.0, 1.65, "off", 20.0)
    f = e.figures(setup)
    pixels = e.picture(setup)
    across = e.WINDOW * e.FINE
    assert (e.WINDOW, across, len(pixels)) == (24, 96, 96**2)
    # Without the planet, which stands right of the middle.
    left = [value for n, value in enumerate(pixels) if n % across < across // 2]
    assert sum(left) / len(left) == pytest.approx(f.ripple / f.contrast, rel=0.12)


def test_the_picture_shows_the_planet_where_it_stands_and_nothing_but_white_in_the_glare():
    assert min(e.picture(EARTH)) >= 0 and sum(value == 1.0 for value in e.picture(PAGE)) > 0.9 * 96**2
    seen = e.Setup("earth", 33.0, 6.0, 0.5, "on", 0.005)
    f = e.figures(seen)
    pixels = e.picture(seen)
    n = pixels.index(max(pixels))
    x = (n % 96 + 0.5) / e.FINE - e.WINDOW / 2 + e.middle(f.widths)
    y = e.WINDOW / 2 - (n // 96 + 0.5) / e.FINE
    assert math.hypot(x - f.widths, y) < 0.5
    assert max(pixels) == pytest.approx(f.passes, rel=0.15)
    assert e.middle(f.widths) == 0 and e.middle(29.9) == 22


def test_the_numbers_told_from_the_sources():
    assert f"{1 / LABORATORY / 1e9:.1f}" == "1.7"
    assert pytest.approx(0.2) == ATOM_NM
    assert (ROMAN_LAUNCH, HABITABLE_WORLDS, e.PUSHERS, e.PUSHERS // 2) == (2026, 25, 64, 32)
    jupiter, earth = e.PLANETS["jupiter"], e.PLANETS["earth"]
    assert round(jupiter.apart_au / earth.apart_au) == 5 and round(jupiter.radius_m / earth.radius_m) == 11
    # The wavelength's temperature, K times µm.
    kelvin_um = e.PLANCK_J_S * e.LIGHT_M_S / e.BOLTZMANN_J_K * 1e6
    assert round(kelvin_um) == 14388


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"planet": "mars"}, "earth, jupiter or young"),
        ({"disc": "half"}, "off or on"),
        ({"distance_ly": 9.0}, "10 to 150 light-years"),
        ({"telescope_m": 41.0}, "1 to 40 m"),
        ({"wave_um": math.nan}, "0.4 to 20 micrometres"),
        ({"rough_nm": 0.0}, "0.005 to 20 nm"),
    ],
)
def test_it_refuses_what_lies_outside_the_bounds(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_every_check_holds_and_the_words_say_what_the_page_gets():
    held = {r.key: r for r in results("hiddenplanet")}
    assert list(held) == ["earth", "jupiter", "warm", "young", "telescope", "even"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in held.values())
    says = {"earth": "2.12e-10", "jupiter": "1.40e-09", "warm": "8.27e-08", "young": "1.08e-05"}
    for key, text in says.items():
        assert f"{held[key].measured:.2e}" == text, key
    assert f"{held['telescope'].measured:.2f} {held['even'].measured:.3f}" == "3.09 0.045"
    assert f"{1 / held['earth'].expected / 1e9:.1f} {e.figures(YOUNG).apart_arcsec:.2f}" == "4.8 0.63"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_carry_the_page_s_figures_in_every_language(code: str):
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["hiddenplanet"]
    text = json.dumps([words["sweet"], words["model"], words["computed"]], ensure_ascii=False).replace("\u00a0", " ")
    if code in {"es", "fr", "it", "hu"}:
        text = text.replace(",", ".")
    for figure in (
        "8799",
        "133",
        "1179",
        "900",
        "2008",
        "0.015",
        "2007",
        "2026",
        "25",
        "3.1",
        "4.9",
        "63",
        "71",
        "24",
        "96",
        "32",
        "64",
    ):
        assert figure in text, figure
