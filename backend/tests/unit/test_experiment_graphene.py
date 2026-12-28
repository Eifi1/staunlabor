"""The sheet one atom thick (the page ``graphene``): the figures its texts state, one layer against the paper's formula, the stack worked
out layer by layer against one with complex numbers, the energy that must add up, the screen's grey, and the refusals.
"""

from __future__ import annotations

import cmath
import json
import math
from dataclasses import asdict
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import graphene_sheet as engine
from staunlabor.domain.experiments.graphene_sheet import Setup, figures

pytestmark = pytest.mark.unit

CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
STEP = math.pi * engine.ALPHA
#: The difference an eye needs in good light (German Wikipedia, "Weber-Fechner-Gesetz": "1 bis 2 % der Lichtstärke").
EYE_NEEDS = (0.01, 0.02)
#: The holes of Nair and others, µm: "small apertures with diameters 20, 30 and 50 μm".
HOLES_UM = (20, 30, 50)
#: Common office paper, g/m² (Wikipedia, "Grammage").
PAPER_G_M2 = 80


def at(layers: int) -> engine.Figures:
    return figures(Setup(layers))


def said(code: str) -> dict:
    return json.loads((LOCALES / f"exhibits/graphene/{code}.json").read_text(encoding="utf8"))["experiments"]


def test_the_page_starts_with_a_single_layer() -> None:
    assert asdict(Setup()) == {"layers": 1}


def test_one_layer_is_the_papers_formula() -> None:
    one, bracket = at(1), (1 + STEP / 2) ** 2
    assert one.through == pytest.approx(1 / bracket, rel=1e-12)
    assert one.swallowed == pytest.approx(STEP / bracket, rel=1e-12)
    assert one.reflected == pytest.approx((STEP / 2) ** 2 / bracket, rel=1e-9)
    assert (f"{100 * STEP:.2f}", f"{1 / engine.ALPHA:.0f}") == ("2.29", "137")
    assert (f"{100 * one.through:.1f}", f"{100 * one.missing:.1f}", f"{100 * one.swallowed:.2f}") == (
        "97.7",
        "2.3",
        "2.24",
    )
    assert f"{100 * one.reflected:.2f}" == "0.01"
    # π times α is the elementary charge squared over 4 ε₀ ħ c.
    charge, eps, hbar, c = 1.602176634e-19, 8.8541878188e-12, 1.054571817e-34, 299792458.0
    assert math.isclose(charge**2 / (4 * eps * hbar * c), STEP, rel_tol=1e-8)


def test_one_layer_is_just_above_what_an_eye_needs() -> None:
    assert EYE_NEEDS[1] < at(1).missing < 1.2 * EYE_NEEDS[1]


@pytest.mark.parametrize("layers", [1, 2, 5, 37, 100, 1000])
def test_the_stack_is_a_product_of_matrices(layers: int) -> None:
    """The same sheets with transfer matrices of the waves running to and fro, not with fields."""
    turn = cmath.exp(2j * math.pi * engine.LAYER_NM / engine.LIGHT_NM)
    half = STEP / 2
    # The pair (forward, back) before a sheet from the pair behind it, and before a gap from behind it.
    forward, back = 1 + 0j, 0j
    for layer in range(layers):
        if layer:
            forward, back = forward / turn, back * turn
        forward, back = (1 + half) * forward + half * back, -half * forward + (1 - half) * back
    f = at(layers)
    assert f.through == pytest.approx(1 / abs(forward) ** 2, rel=1e-9)
    assert f.reflected == pytest.approx(abs(back / forward) ** 2, rel=1e-9)


def test_nothing_of_the_light_is_lost_and_ever_less_gets_through() -> None:
    stacks = [at(n) for n in range(1, 400)]
    assert all(f.through + f.swallowed + f.reflected == pytest.approx(1, abs=1e-12) for f in stacks)
    assert all(b.through < a.through for a, b in pairwise(stacks))
    assert all(0 < f.swallowed < 1 and 0 < f.reflected < 1 for f in stacks)


def test_up_to_four_layers_each_takes_about_the_same() -> None:
    for n in range(1, 5):
        assert at(n).missing == pytest.approx(n * STEP, rel=0.07)


def test_half_the_light_is_missing_after_37_layers() -> None:
    assert at(36).through > 0.5 > at(37).through
    assert f"{at(37).thickness_nm:.1f}" == "12.4"
    assert f"{2 * (math.sqrt(2) - 1) / STEP:.1f}" == "36.1"
    # A millionth of a centimetre is 10 nm.
    assert at(37).thickness_nm == pytest.approx(10, rel=0.3)


def test_thick_stacks_shine() -> None:
    assert (f"{100 * at(100).reflected:.0f}", f"{100 * at(1000).reflected:.1f}") == ("27", "30.6")
    assert at(1000).missing > 0.9995
    # Noticeably from about ten layers on: a hundredth of the light.
    assert at(9).reflected < 0.01 < at(10).reflected
    # Even a thousand are thinner than the shortest visible light wave is long.
    assert at(1000).thickness_nm == pytest.approx(335) and at(1000).thickness_nm < 380


def test_the_colour_hardly_matters_up_to_a_few_dozen_layers(monkeypatch: pytest.MonkeyPatch) -> None:
    green = at(50)
    for nm in (400.0, 700.0):
        monkeypatch.setattr(engine, "LIGHT_NM", nm)
        assert at(50).through == pytest.approx(green.through, abs=0.002)
        assert at(1).through == pytest.approx(0.97746, abs=1e-5)


def test_the_weight_and_the_thickness() -> None:
    assert f"{at(1).mass_mg_m2:.2f}" == "0.76"
    assert at(1000).mass_mg_m2 == pytest.approx(1000 * at(1).mass_mg_m2)
    assert PAPER_G_M2 * 1000 / at(1).mass_mg_m2 == pytest.approx(100_000, rel=0.06)
    assert round(1 / engine.LAYER_NM) == 3


def test_the_screens_grey_is_the_nearest_it_has() -> None:
    one = at(1)
    assert (one.grey, f"{100 * one.screen_missing:.1f}") == (252, "2.7")
    assert (at(1000).grey, at(1000).screen_missing) == (0, 1.0)
    greys = [at(n).grey for n in range(1, 1001)]
    assert greys == sorted(greys, reverse=True)
    # A step of the screen at the bright end is about a hundredth of the light, so the grey is never further off than half of one.
    assert all(abs(at(n).screen_missing - at(n).missing) < 0.0051 for n in range(1, 1001))


@pytest.mark.parametrize(("layers", "says"), [(0, "1 to 1000"), (1001, "1 to 1000"), (2.5, "whole number")])
def test_it_refuses_what_is_out_of_bounds(layers: float, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(layers)


def test_every_check_holds_and_reads_as_its_words_say() -> None:
    held = {r.key: r for r in results("graphene")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key: f"{r.measured:.4f}" for key, r in held.items()} == {
        "through": "0.9775",
        "swallowed": "0.0224",
        "mass": "0.7614",
        "five": "0.8945",
        "half": "37.0000",
        "graphite": "0.3057",
    }
    assert f"{held['graphite'].expected:.4f}" == "0.2935"
    assert f"{5 * STEP:.4f}" == "0.1146"
    # Graphite's two sets of constants, each by itself.
    thrown = [((n - 1) ** 2 + k * k) / ((n + 1) ** 2 + k * k) for n, k in ((2.7164, 1.4848), (2.548393, 1.133824))]
    assert [f"{100 * share:.1f}" for share in thrown] == ["32.2", "26.5"]
    assert thrown[1] < held["graphite"].measured < thrown[0]


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = said(code)
    page, cases = words["graphene"], words["checks"]["cases"]["graphene"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{code}: {number}"

    has(page["at"]["real"], "2008", str(HOLES_UM[0]), str(HOLES_UM[-1]))
    has(page["windows"]["caption"], "256", "2.7", "2.3")
    has(page["model"]["number"], "1/137")
    has(page["model"]["one_numbers"], "2.29", "2.24", "97.7", "0.1")
    has(page["model"]["mass_numbers"], "0.76", "80", "3")
    has(page["computed"]["left_out"], "550")
    has(page["sweet"]["answer"], "2.3", "1", "2")
    has(page["sweet"]["half"], "37", "12.4")
    has(page["sweet"]["shine"], "100", "27", "31", "32")
    has(cases["five"]["title"], "89.5")
    has(cases["five"]["step"], "0.1146")
    has(cases["half"]["step"], "36.1", "37")
    has(cases["graphite"]["why"], "30.6", "32.2", "26.5", "10")
    has(cases["graphite"]["step"], "29.4")
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["graphene"]
    has(card["summary"], "2.3")
