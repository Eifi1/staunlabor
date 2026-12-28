"""What an ordinary light microscope does not see (the page ``microscopelimit``): the pattern against its defining integral over the lens's opening and
its known landmarks, the three distances against the summed light itself, the cone in the glass against Snell, the lead against
Pythagoras, and every figure of the prose in seven languages.
"""

import cmath
import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import abbe_limit as engine
from staunlabor.domain.experiments.abbe_limit import BOUNDS, INDEX, Setup, along, aperture, figures, spot

pytestmark = pytest.mark.unit

PAGE = Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/microscopelimit"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: A round flu virus and the mimivirus's shell, nm across (Wikipedia, "Influenza" and "Virus").
FLU_NM, MIMI_NM = 120, 400


def test_a_point_s_picture_is_what_a_round_opening_lets_together():
    # The light's amplitude at r: every place of the opening adds its wave, here strip by strip across a round lens.
    na, wave = aperture(PAGE), PAGE.light_nm
    count = 4000
    for r in (0.0, 60.0, 150.0, 300.0, 500.0):
        total, area = 0j, 0.0
        for k in range(count):
            u = math.cos(math.pi * (k + 0.5) / count)
            weight = 2 * math.sqrt(1 - u * u) * math.sin(math.pi * (k + 0.5) / count)
            total += weight * cmath.exp(2j * math.pi * na * r * u / wave)
            area += weight
        assert spot(PAGE, r) == pytest.approx(abs(total / area) ** 2, abs=1e-6)


def test_the_first_dark_ring_lies_at_rayleigh_s_distance():
    f = figures(PAGE)
    assert spot(PAGE, f.rayleigh_nm) < 1e-25
    assert all(spot(PAGE, f.rayleigh_nm * k / 50) > 1e-4 for k in range(50))
    assert f.disc_nm == pytest.approx(2 * f.rayleigh_nm)
    v = 2 * math.pi * f.aperture * f.rayleigh_nm / PAGE.light_nm
    assert f"{v:.2f}" == "3.83"
    assert f"{engine.RAYLEIGH:.2f}" == "0.61" and f"{engine.SPARROW:.2f}" == "0.47"


def test_the_small_series_joins_the_pattern():
    near = 1e-4 * PAGE.light_nm / (2 * math.pi * aperture(PAGE))
    assert spot(PAGE, 0) == 1
    assert spot(PAGE, near * 0.999) == pytest.approx(spot(PAGE, near * 1.001), abs=1e-10)
    assert spot(PAGE, -70) == spot(PAGE, 70)


def test_from_sparrow_s_distance_on_the_middle_is_no_longer_the_brightest():
    for setup in (PAGE, Setup(120, 40, 650, "air"), Setup(120, 60, 450, "water")):
        first = figures(setup).sparrow_nm
        for share, hollow in ((0.99, False), (1.01, True)):
            two = replace(setup, apart_nm=first * share)
            assert (along(two, 0) < along(two, 5)) is hollow
            assert figures(two).state == ("dent" if hollow else "one")
            assert (figures(two).dent > 0) is hollow


def test_the_brightest_place_is_the_brightest():
    for apart in (120, 187, 200, 240, 300, 480, 700, 1200):
        setup = replace(PAGE, apart_nm=float(apart))
        most = max(along(setup, x / 4) for x in range(3000))
        assert figures(setup).peak == pytest.approx(most, rel=1e-5) and figures(setup).peak >= most - 1e-12


def test_the_three_distances_and_their_dents_as_the_prose_has_them():
    f = figures(PAGE)
    assert f"{f.aperture:.2f}" == "1.40"
    assert [f"{d:.0f}" for d in (f.sparrow_nm, f.abbe_nm, f.rayleigh_nm)] == ["186", "196", "240"]
    assert f"{f.disc_nm:.0f}" == "479" and f"{f.disc_nm / FLU_NM:.1f}" == "4.0"
    at_abbe, at_rayleigh = (figures(replace(PAGE, apart_nm=d)) for d in (f.abbe_nm, f.rayleigh_nm))
    assert f"{100 * at_abbe.dent:.1f}" == "1.7" and f"{100 * at_rayleigh.dent:.1f}" == "26.5"
    assert at_abbe.waves == pytest.approx(1) and f"{at_rayleigh.waves:.2f}" == "1.22"
    assert at_rayleigh.state == "two"


def test_a_flu_virus_s_width_is_one_spot_at_every_setting_of_the_page():
    assert PAGE.apart_nm == FLU_NM and f"{figures(PAGE).waves:.2f}" == "0.61"
    best = Setup(120, BOUNDS["half_angle_deg"][1], BOUNDS["light_nm"][0], "oil")
    assert BOUNDS["half_angle_deg"][1] == 72 and BOUNDS["light_nm"][0] == 400
    assert f"{figures(best).sparrow_nm:.0f}" == "131" and f"{figures(best).rayleigh_nm:.0f}" == "169"
    for angle, wave, medium in itertools.product((25, 45, 60, 72), (400, 550, 700), INDEX):
        f = figures(Setup(FLU_NM, angle, wave, medium))
        assert f.state == "one" and f.dent == 0 and f.sparrow_nm >= figures(best).sparrow_nm - 1e-9
    # Two places as far apart as the mimivirus is wide are two in green light.
    assert figures(replace(PAGE, apart_nm=MIMI_NM)).state == "two"


def test_the_discs_of_a_virus_s_two_ends_cover_each_other_for_the_most_part():
    share = FLU_NM / figures(PAGE).disc_nm
    # Two equal circles, their middles this share of their width apart: the part of one that the other covers.
    covered = 2 / math.pi * (math.acos(share) - share * math.sqrt(1 - share**2))
    assert 0.65 < covered < 0.72
    assert along(PAGE, 0) == pytest.approx(figures(PAGE).peak)


def test_oil_lets_in_what_air_cannot():
    dry = replace(PAGE, medium="air")
    assert f"{aperture(dry):.2f}" == "0.92"
    # The steepest that leaves the glass into air at all: 41° (Snell, level light outside).
    assert f"{math.degrees(math.asin(1 / INDEX['oil'])):.0f}" == "41"
    for angle in (25, 50, 72):
        assert aperture(Setup(120, angle, 550, "air")) < 1
        assert figures(Setup(120, angle, 550, "air")).glass_deg < 41.4
        assert figures(Setup(120, angle, 550, "oil")).glass_deg == pytest.approx(angle)
    # "The spot shrinks to two thirds": one gain, the index's.
    shrunk = figures(PAGE).disc_nm / figures(dry).disc_nm
    assert shrunk == pytest.approx(1 / INDEX["oil"]) and f"{shrunk:.2f}" == "0.66"


def test_how_wide_real_lenses_open():
    # NA 1.4, most oil lenses' most (Nikon MicroscopyU, "Numerical Aperture"), and 1.49, Nikon's CFI Apo TIRF 100x in oil.
    usual, special = (math.degrees(math.asin(na / INDEX["oil"])) for na in (1.4, 1.49))
    assert f"{usual:.1f} {special:.1f}" == "67.5 79.6"
    # Even that one, in violet light, makes one spot of a flu virus's width.
    assert engine.SPARROW * 400 / 1.49 > FLU_NM


def test_two_points_can_be_told_apart_somewhere_at_every_lens():
    # The page's button for two spots: the next whole nanometre above Rayleigh's distance is on the slider.
    for angle, wave, medium in itertools.product(BOUNDS["half_angle_deg"], BOUNDS["light_nm"], INDEX):
        whole = math.ceil(figures(Setup(120, angle, wave, medium)).rayleigh_nm)
        assert BOUNDS["apart_nm"][0] <= whole <= BOUNDS["apart_nm"][1]
        assert figures(Setup(whole, angle, wave, medium)).state == "two"


def test_every_setting_gives_sensible_figures():
    for corner in itertools.product(*BOUNDS.values(), INDEX):
        f = figures(Setup(*corner))
        assert 0 < f.sparrow_nm < f.abbe_nm < f.rayleigh_nm and 0 <= f.dent < 1 and 0.99 < f.peak <= 2


def test_the_engine_refuses_what_is_no_such_microscope():
    for field, value in (("apart_nm", 49), ("half_angle_deg", 73), ("light_nm", 701), ("light_nm", math.nan)):
        with pytest.raises(ValueError, match=f"{field} is"):
            replace(PAGE, **{field: value})
    with pytest.raises(ValueError, match="air, water, oil"):
        replace(PAGE, medium="honey")


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("microscopelimit")}
    assert list(found) == ["abbe", "rayleigh", "dent", "sparrow", "glass", "lead"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["lead"]
    said = {"abbe": "250.0", "rayleigh": "239.7", "dent": "0.3", "sparrow": "184.7", "glass": "34.9", "lead": "1.2"}
    assert {key: f"{r.expected:.1f}" for key, r in found.items()} == said
    assert f"{found['lead'].expected:.2f}" == "1.22"
    assert found["dent"].expected == 0.263 and f"{found['dent'].measured:.3f}" == "0.265"
    assert figures(Setup(186.0)).state == "one"


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_prose_has_the_same_figures_in_every_language(language):
    words = json.loads((LOCALES / f"{language}.json").read_text(encoding="utf8"))["experiments"]["microscopelimit"]
    point = "," if language in ("es", "fr", "it", "hu") else "."
    said = {
        ("sweet", "answer"): ["479"],
        ("sweet", "why"): ["120", "0.61"],
        ("sweet", "helps"): ["72°", "131", "169"],
        ("play", "half_angle_deg_hint"): ["70°", "80°"],
        ("sweet", "virus"): ["400", "240"],
        ("sweet", "beyond"): ["2014"],
        ("model", "aperture_numbers"): ["67.5°", "0.92", "1.40"],
        ("model", "glass_numbers"): ["41°"],
        ("model", "spot_numbers"): ["3.83"],
        ("model", "limits_numbers"): ["1.40", "186", "196", "240", "1.7", "26.5"],
        ("model", "waves_numbers"): ["1.22"],
        ("symbols", "n"): ["1.33", "1.515"],
    }
    for (part, key), numbers in said.items():
        for number in numbers:
            assert number.replace(".", point) in words[part][key], (part, key, number)
