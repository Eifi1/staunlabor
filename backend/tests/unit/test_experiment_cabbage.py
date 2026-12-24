"""Red cabbage, blue cabbage: its engine against the chemistry and every figure its page states.

Asserted here: the four forms' shares in vinegar, water and the two sodas; the words for the colours and where they
change; 14 blue and 86 yellow of a hundred at pH 11.5, green though neither is; what a glass lets through, 1 % and
79 % at pH 0; the juice measured at 612 nm, 6.2 times against 7.0; the 87 nm from pH 1 to 8; the sodas' pH from
carbonic acid's constants; that each status line's claim about the light holds on the whole slider; the refusals;
and the checks.
"""

from __future__ import annotations

import colorsys
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cabbage_figures
from staunlabor.domain.experiments import natural_indicator as engine

pytestmark = pytest.mark.unit

GRID = [i / 20 for i in range(281)]
#: What the sources measured and the page quotes. Red cabbage extract's green and yellow, pH (Abedi-Firoozjah et al.
#: 2022); its second pK (Fenger et al. 2021); its dyes' height at pH 1, L/(mol·cm) (Ahmadiani et al. 2016, abstract); the
#: purple form's place above the red one's, nm (Dangles and Fenger 2018).
REAL_GREEN = (9.0, 11.0)
REAL_YELLOW = 12.0
SECOND_PK = (7.0, 7.3)
RED_HEIGHTS = (13_000.0, 26_000.0)
PURPLE_ABOVE_NM = (20.0, 30.0)
#: Malvidin with two sugars (Seco et al. 2024): blue's height, the open yellow form's place and height, the last pK.
MALVIDIN = {"blue": 42_000.0, "yellow_nm": 378.0, "yellow": 15_000.0, "pk": 10.7}


def _glass(ph: float, strength: float = 20.0) -> engine.CabbageFigures:
    return cabbage_figures(engine.Setup(ph, strength))


def _hundred(ph: float) -> tuple[str, ...]:
    return tuple(f"{100 * share:.0f}" for share in engine.shares(ph))


@pytest.mark.parametrize("ph", [0.0, 2.5, 4.0, 7.15, 9.0, 10.7, 14.0])
def test_the_four_shares_make_one_and_each_step_is_henderson_and_hasselbalch(ph):
    parts = engine.shares(ph)
    assert sum(parts) == pytest.approx(1.0)
    for before, after, pka in zip(parts, parts[1:], engine.PKAS, strict=False):
        assert after / before == pytest.approx(10 ** (ph - pka))


def test_of_a_hundred_molecules():
    assert _hundred(2.5)[0] == "97"
    assert _hundred(7.0)[1:3] == ("59", "41")
    assert _hundred(engine.LIQUIDS["baking"])[2] == "94"
    assert _hundred(engine.LIQUIDS["washing"])[2:] == ("10", "90")
    assert _hundred(11.5) == ("0", "0", "14", "86")


def test_the_liquids_colours():
    words = {name: _glass(ph).word for name, ph in engine.LIQUIDS.items()}
    assert words == {
        "lemon": "red",
        "vinegar": "red",
        "water": "blue",
        "sea": "blue",
        "baking": "blue",
        "ammonia": "turquoise",
        "washing": "green",
        "lye": "yellow",
    }


@pytest.mark.parametrize("name", engine.FORMS)
def test_each_form_alone_looks_as_it_is_called(name):
    alone = [float(name == other) for other in engine.FORMS]
    hue = 360 * colorsys.rgb_to_hls(*engine.colour(alone, 20.0))[0]
    assert engine.word(hue) == name


def test_the_colours_follow_one_another_and_the_green_begins_at_about_11_4():
    seen: list[str] = []
    for i in range(1401):
        word = _glass(i / 100).word
        if not seen or seen[-1] != word:
            seen.append(word)
            if word == "green":
                assert i / 100 == pytest.approx(11.43, abs=0.011)
    assert seen == ["red", "purple", "blue", "turquoise", "green", "yellow"]
    assert _glass(9.0).word == "blue"


@pytest.mark.parametrize("strength", [5.0, 10.0, 20.0, 30.0, 40.0])
def test_what_the_status_says_of_the_light_holds_on_the_whole_slider(strength):
    for ph in GRID:
        f = _glass(ph, strength)
        violet, green, red = f.passes
        holds = {
            "red": red > max(violet, green) and green == min(f.passes),
            "purple": green < violet,
            "blue": violet > max(green, red),
            "turquoise": green > red,
            "green": green > max(violet, red),
            "yellow": violet < min(green, red),
        }
        assert holds[f.word], (ph, strength, f.word, f.passes)


def test_green_is_two_forms_at_once_and_each_alone_is_not_green():
    parts = engine.shares(11.5)

    def through(mixture):
        return [round(100 * 10 ** -engine.absorbance(mixture, 20.0, nm)) for nm in engine.TOLD_NM]

    blue, yellow = [0.0, 0.0, parts[2], 0.0], [0.0, 0.0, 0.0, parts[3]]
    assert through(blue) == [100, 68, 27] or through(blue) == [100, 69, 27]
    assert through(yellow) == [19, 89, 99]
    assert through(parts) == [19, 61, 27]
    assert _glass(11.5).word == "green"


def test_a_glass_in_strong_acid():
    parts = engine.shares(0.0)
    assert f"{100 * 10 ** -engine.absorbance(parts, 20.0, 520.0):.0f}" == "1"
    assert f"{100 * _glass(0.0).passes[2]:.0f}" == "79"


def test_the_measured_juice_and_the_measured_shift():
    ratio = engine.absorbance(engine.shares(8.0), 20.0, 612.0) / engine.absorbance(engine.shares(5.0), 20.0, 612.0)
    assert f"{ratio:.1f}" == "7.0"
    assert f"{1.91 / 0.31:.1f}" == "6.2"
    assert f"{100 * (ratio / (1.91 / 0.31) - 1):.0f}" == "13"
    assert _glass(8.0).most_nm - _glass(1.0).most_nm == 87
    assert (_glass(0.0).most_nm, _glass(9.0).most_nm, _glass(14.0).most_nm) == (520, 608, 380)


def test_a_band_is_highest_in_its_middle_and_half_as_high_at_its_width():
    for form in engine.FORMS.values():
        assert engine.swallows(form, form.peak_nm) == pytest.approx(form.height)
        for width in (form.to_blue, -form.to_red):
            assert engine.swallows(form, 1e7 / (1e7 / form.peak_nm + width)) == pytest.approx(form.height / 2)


def test_the_forms_are_the_sources_and_ours():
    red, purple, blue, yellow = engine.FORMS.values()
    assert (4.0, pytest.approx(sum(SECOND_PK) / 2), MALVIDIN["pk"]) == engine.PKAS
    assert (red.peak_nm, red.height) == (520.0, 20_000.0)
    assert red.height == pytest.approx(sum(RED_HEIGHTS) / 2, rel=0.03)
    assert purple.peak_nm - red.peak_nm == 25.0 == sum(PURPLE_ABOVE_NM) / 2
    assert (blue.peak_nm, blue.height) == (608.0, MALVIDIN["blue"])
    assert (yellow.peak_nm, yellow.height) == (MALVIDIN["yellow_nm"], MALVIDIN["yellow"])
    # Ours.
    assert purple.height == 13_000.0


def test_real_extract_is_green_long_before_the_page_s_glass():
    assert [_glass(ph).word for ph in REAL_GREEN] == ["blue", "turquoise"]
    # Where the extract is yellow, the page's glass is still green.
    assert _glass(REAL_YELLOW).word == "green"


def test_more_dye_lets_less_light_through():
    for ph in (1.0, 6.0, 9.0, 12.0):
        weak, strong = _glass(ph, 10.0).passes, _glass(ph, 40.0).passes
        assert strong == pytest.approx([light**4 for light in weak])


def test_the_two_sodas():
    assert f"{engine.LIQUIDS['baking']:.2f}" == "8.35"
    assert [f"{-math.log10(k):.2f}" for k in engine.CARBONIC] == ["6.37", "10.33"]
    assert f"{engine.LIQUIDS['washing']:.2f}" == "11.64"
    assert f"{engine.WASHING_G_L / engine.WASHING_G_MOL:.4f}" == "0.0943"
    assert f"{10 ** (engine.LIQUIDS['washing'] - 14):.4f}" == "0.0044"


@pytest.mark.parametrize("ph", [-0.1, 14.1, math.nan])
def test_a_ph_off_the_scale_is_refused(ph):
    with pytest.raises(ValueError, match="the pH is 0 to 14"):
        engine.Setup(ph)


@pytest.mark.parametrize("strength", [4.9, 40.1])
def test_too_little_or_too_much_dye_is_refused(strength):
    with pytest.raises(ValueError, match="5 to 40"):
        engine.Setup(7.0, strength)


def test_the_checks_hold():
    checked = results("cabbage")
    assert [check.key for check in checked] == ["step", "juice", "shift", "glass", "baking", "washing"]
    for check in checked:
        assert check.deviation <= check.tolerance, check.key
    assert f"{checked[0].measured:.6f}" == "10.000000"
    assert f"{checked[1].measured:.2f}" == "6.97"
    assert (checked[2].measured, checked[2].expected) == (87.0, 93.0)
