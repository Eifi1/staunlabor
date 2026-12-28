"""The blue without a dye (the page ``morpho``): the figures its texts state in seven languages, the stack against a second way of
reckoning it, the liquids, the slant, the brown pigment, the status line's cases, the refusals and the check cases."""

import cmath
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import morpho as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import morpho_blue as engine
from staunlabor.domain.experiments.colour import WAVELENGTHS_NM
from staunlabor.domain.experiments.morpho_blue import Wing, figures, pigment, share, spectrum

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/morpho"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
COMMAS = ("es", "fr", "it", "hu")
#: The eight layers at the start, as the seven texts write them.
EIGHT = {
    "de-CH": "acht",
    "en": "eight",
    "es": "ocho",
    "fr": "huit",
    "it": "otto",
    "hu": "nyolc",
    "zh": "八",
}
#: Wikipedia, "Morpho (genus)": "The lamellae reflect up to 70% of light falling on them".
REAL_WING_PCT = 70
#: Under this share, %, the page names no colour (``HARDLY_PCT`` in ``morpho-page.tsx``).
HARDLY_PCT = 10


def words(code: str) -> dict:
    text = (LOCALES / f"{code}.json").read_text().replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def by_reflections(nm: float, wing: Wing) -> float:
    """The stack's share another way: each face's own reflection, taken in from the last face to the first (square on)."""
    n = [wing.index] + [engine.CHITIN, wing.index] * wing.layers
    thick = [0.0] + [engine.LAYER_NM, wing.gap_nm] * wing.layers
    back = 0j
    for k in range(2 * wing.layers - 1, -1, -1):
        face = (n[k] - n[k + 1]) / (n[k] + n[k + 1])
        turned = back * cmath.exp(4j * math.pi * n[k + 1] * thick[k + 1] / nm)
        back = (face + turned) / (1 + face * turned)
    return abs(back) ** 2


def test_the_stack_agrees_with_the_faces_taken_in_one_by_one() -> None:
    for wing in (Wing(), Wing(1.326), Wing(1.2, 97.0, 0.0, 3), Wing(layers=1), Wing(1.515, 200.0, 0.0, 12)):
        for nm in (380, 452.48, 545, 700):
            assert share(nm, wing) == pytest.approx(by_reflections(nm, wing), abs=1e-12)


def test_the_dry_wing_is_blue_and_the_detour_is_168_and_284() -> None:
    dry = figures(Wing())
    assert (round(dry.layer_way_nm), round(dry.gap_way_nm), round(dry.centre_nm)) == (168, 284, 452)
    assert dry.band == "blue"
    red, green, blue = dry.front
    assert blue > green > 0 and blue > 5 * max(red, 0)


def test_methanol_turns_it_green_and_so_does_liquid_nitrogen_and_oil_takes_the_mirror_away() -> None:
    fillings = dict(engine.FILLINGS)
    methanol, nitrogen, oil = (figures(Wing(fillings[name])) for name in ("methanol", "nitrogen", "oil"))
    assert (round(methanol.centre_nm), methanol.band) == (545, "green")
    assert (round(nitrogen.centre_nm), nitrogen.band) == (509, "green")
    for shown in (methanol, nitrogen):
        assert shown.front[1] == max(shown.front)
    # The methanol's green leans to yellow, the nitrogen's to blue, as the source saw it.
    assert methanol.front[0] > methanol.front[2] and nitrogen.front[2] > nitrogen.front[0]
    assert round(oil.centre_pct) == 3
    # Quite like chitin: nothing turns back.
    assert max(spectrum(Wing(engine.CHITIN))) < 1e-20


def test_against_the_light_and_in_oil_the_wing_is_brown() -> None:
    for red, green, blue in (
        figures(Wing()).against,
        figures(Wing(1.515)).front,
        figures(Wing(1.56)).front,
        figures(Wing(1.56)).against,
    ):
        assert red > green > blue
    assert (round(100 * pigment(450)), round(100 * pigment(650))) == (12, 50)
    assert engine.PIGMENT_K * math.exp(-450 / engine.PIGMENT_FALL_NM) == pytest.approx(0.47, abs=0.005)
    assert all(pigment(a) < pigment(a + 5) for a in WAVELENGTHS_NM)


def test_at_a_slant_the_smooth_stack_turns_violet_and_then_ultraviolet() -> None:
    at_30, at_45 = figures(Wing(tilt_deg=30)), figures(Wing(tilt_deg=45))
    assert (round(at_30.centre_nm), at_30.band) == (406, "violet")
    assert (round(at_45.centre_nm), at_45.band) == (351, "ultraviolet")


def test_one_layer_is_nearly_colourless_and_eight_are_a_blue_mirror() -> None:
    one, eight = Wing(layers=1), Wing()
    assert round(figures(one).centre_pct) == 15
    # A part of every other colour too: nowhere under a third of it.
    assert min(spectrum(one)) > figures(one).centre_pct / 300
    assert max(figures(one).front) < 1.3 * min(figures(one).front)
    assert round(figures(eight).centre_pct) == 99
    # Far from the blue the light mostly goes through.
    assert max(share(nm, eight) for nm in range(600, 781, 5)) < 0.25
    # More layers send back more, and separate the colours more sharply.
    shares = [figures(Wing(layers=n)).centre_pct for n in range(1, 13)]
    assert shares == sorted(shares)
    width = {n: sum(r > figures(Wing(layers=n)).centre_pct / 200 for r in spectrum(Wing(layers=n))) for n in (3, 8, 12)}
    assert width[3] > width[8] >= width[12]


def test_the_status_lines_cases_are_all_met_and_hold() -> None:
    wings = [
        Wing(1 + index / 50, gap, tilt, layers)
        for index in range(0, 29, 4)
        for gap in (80.0, 120.0, 142.0, 200.0)
        for tilt in (0.0, 30.0, 60.0)
        for layers in (2, 5, 12)
    ]
    shown = [(wing, figures(wing)) for wing in wings]
    named = [(wing, f) for wing, f in shown if f.centre_pct >= HARDLY_PCT]
    assert {f.band for _, f in named} == {name for name, _ in engine.BANDS}
    # Past the visible range nothing comes back that would need a name.
    assert all(f.centre_nm < 780 for _, f in named)
    # With air every stack of two layers or more names a colour.
    assert all(f.centre_pct >= HARDLY_PCT for wing, f in shown if wing.index == 1)
    # "Only a little" from the layers: the front is dark, and the brown behind shows through.
    for wing, f in shown:
        if f.centre_pct < HARDLY_PCT:
            assert max(f.front) < 0.2 and figures(replace(wing, index=engine.CHITIN)).front[0] > 0.02, wing
    # "At most its violet edge": where ultraviolet is in step, little green and red come back.
    for wing, f in named:
        if f.band == "ultraviolet":
            assert f.front[1] < 0.3 and f.front[0] < 0.3, wing


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures(code: str) -> None:
    texts = words(code)
    page, cases = texts["morpho"], texts["checks"]["cases"]["morpho"]

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if code in COMMAS else number) in text, (number, text)

    has(page["model"]["scales"], "54 nm", "142 nm")
    has(page["model"]["condition"], "168 + 284 = 452 nm")
    has(page["model"]["liquid"], "545 nm", "509 nm")
    has(page["model"]["oil"], "1.515", "3 %")
    has(page["model"]["slant"], "30°", "406 nm", "45°", "351 nm")
    has(page["computed"]["pigment"], "450 nm", "12 %", "650 nm", "50 %")
    has(page["computed"]["sources"], f"{100 * engine.BACK:.0f} %")
    # The eight layers at the start are named as assumed.
    assert Wing().layers == 8 and EIGHT[code] in page["computed"]["sources"]
    has(page["computed"]["left_out"], f"{REAL_WING_PCT} %", "99 %")
    assert re.findall(r"\d+", page["computed"]["system"]) == [str(len(WAVELENGTHS_NM))] == ["81"]
    has(page["sweet"]["many"], "15 %", "99 %")
    has(page["symbols"]["n1"], "1.56")
    has(page["symbols"]["d1"], "54 nm")
    has(page["symbols"]["d"], f"{engine.PIGMENT_NM:.0f} nm")
    has(page["play"]["index_hint"], "1.56")
    has(page["play"]["gap_hint"], "142 nm")
    has(page["view_chart"], str(WAVELENGTHS_NM[0]), f"{WAVELENGTHS_NM[-1]} nm")
    has(cases["dry"]["title"], "452 nm")
    has(cases["methanol"]["title"], "545 nm")
    has(cases["methanol"]["reads"], "1.326")
    has(cases["methanol"]["why"], "544 nm")
    has(cases["nitrogen"]["title"], "509 nm")
    has(cases["nitrogen"]["reads"], "1.200")
    has(cases["mirror"]["title"], "89 %")
    has(cases["mirror"]["setting"], "84 nm")
    has(cases["slant"]["why"], "351 nm")
    has(cases["pigment"]["reads"], "160 nm", "450 nm", "12 %")
    has(cases["pigment"]["step"], "0.47")
    assert [case.key for case in checks.CASES if case.derived] == [key for key in cases if "step" in cases[key]]


def test_the_check_cases_hold() -> None:
    found = {result.key: result for result in results("morpho")}
    for key, result in found.items():
        assert result.deviation <= result.tolerance, key
    assert (round(found["methanol"].measured), round(found["mirror"].measured)) == (544, 89)


def test_a_set_up_case_is_a_wing_the_page_can_show() -> None:
    for case in checks.CASES:
        setting = {k: float(v) for k, v in case.setting.items()}
        Wing(setting["index"], setting["gap_nm"], setting["tilt_deg"], int(setting["layers"]))


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"index": 0.99}, "between air's and chitin's"),
        ({"index": math.nan}, "between air's and chitin's"),
        ({"gap_nm": 79}, "80 to 200 nm"),
        ({"tilt_deg": 61}, "0 to 60 degrees"),
        ({"layers": 13}, "1 to 12 layers"),
        ({"layers": 2.5}, "counted whole"),
    ],
)
def test_the_wing_refuses_what_it_cannot_be(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Wing(**change)


def test_a_wavelength_is_more_than_naught() -> None:
    for nm in (0, -1, math.nan):
        with pytest.raises(ValueError, match="more than naught"):
            share(nm, Wing())
