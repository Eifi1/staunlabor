"""The lens in steps (the page ``lighthouse``): rays traced through the glass by Snell's law alone, the real lens of 1848 by its
printed table, and every figure the page's texts state, in seven languages."""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.experiments import fresnel_lens as engine
from staunlabor.domain.experiments.fresnel_lens import Look

PAGE = Look()
WHOLE = replace(PAGE, steps=1)
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
_COMMA = {"es", "fr", "it", "hu"}
_CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
_INCH, _POUND = 25.4, 0.45359237
#: How high the flame of a first-order lamp stood, mm (Stevenson 1848).
_FLAME_MM = (100.0, 110.0)
#: Stevenson 1848, Plate XII: every ring's outer radius, its radius of curvature, and the centre's place along and across the axis, mm.
_PLATE = (
    (140.00, 483.50, 454.79, 0.00),
    (208.15, 543.60, 488.55, 13.08),
    (262.40, 598.62, 513.38, 31.72),
    (309.20, 659.77, 540.71, 57.00),
    (350.50, 719.84, 565.27, 84.86),
    (387.44, 779.48, 588.00, 114.93),
    (422.23, 846.45, 614.35, 151.50),
    (456.23, 911.30, 636.90, 189.55),
    (490.00, 980.30, 660.11, 250.17),
    (523.33, 1057.70, 683.41, 280.60),
    (553.33, 1136.01, 712.79, 328.00),
)


def _texts(code: str) -> str:
    raw = (_LOCALES / f"exhibits/lighthouse/{code}.json").read_text(encoding="utf-8")
    card = json.loads((_LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["exhibits"]["lighthouse"]
    return (raw + json.dumps(card, ensure_ascii=False)).replace("\u00a0", " ")


def _says(number: str) -> None:
    """The number stands in every language's texts, with that language's decimal sign."""
    for code in _CODES:
        text = number.replace(".", ",") if code in _COMMA else number
        assert re.search(rf"(?<![\d.,]){re.escape(text)}(?!\d)", _texts(code)), (code, text)


def _leaves_at(look: Look, ring: engine.Ring, u: float) -> tuple[float, float]:
    """A ray traced by Snell's law, the outer face's slant taken from two neighbouring points of the face itself: its direction
    after the glass, rad, and its distance from the axis."""
    near, far = (engine.ray(look, ring.axis_mm, u + d) for d in (-1e-5, 1e-5))
    face = math.atan2(near[0] - far[0], far[1] - near[1])
    inside = math.asin(math.sin(u) / engine.INDEX)
    return face - math.asin(engine.INDEX * math.sin(face - inside)), engine.ray(look, ring.axis_mm, u)[1]


@pytest.mark.parametrize("look", [PAGE, WHOLE, Look(40, 80, 1330, 3, 0, 10), Look(3, 20, 150, 20, 30, 100)])
def test_every_ray_from_the_flame_leaves_level_whatever_the_steps(look: Look) -> None:
    for ring in engine.rings(look):
        for share in (0.1, 0.5, 0.9):
            u = ring.from_rad + share * (ring.to_rad - ring.from_rad)
            direction, out = _leaves_at(look, ring, u)
            assert direction == pytest.approx(0, abs=1e-6)
            assert ring.from_mm <= out <= ring.to_mm


def test_every_ring_is_down_to_the_edge_and_none_overlaps_the_next() -> None:
    for look in (PAGE, WHOLE, replace(PAGE, steps=40)):
        cut = engine.rings(look)
        assert len(cut) == look.steps
        for ring in cut:
            assert engine.ray(look, ring.axis_mm, ring.to_rad)[0] == pytest.approx(look.edge_mm, abs=1e-6)
        assert all(a.to_mm < b.from_mm for a, b in itertools.pairwise(cut))
        rises = [b.axis_mm - a.axis_mm for a, b in itertools.pairwise(cut)]
        assert rises == pytest.approx([cut[0].axis_mm - look.edge_mm] * len(rises))


def test_the_thickest_place_is_the_middle() -> None:
    for look in (PAGE, WHOLE, replace(PAGE, steps=2)):
        deepest = max(engine.ray(look, ring.axis_mm, ring.from_rad)[0] for ring in engine.rings(look))
        assert engine.figures(look).thickest_mm == pytest.approx(deepest)


def test_the_page_starts_with_the_lens_its_texts_describe() -> None:
    shown = engine.figures(PAGE)
    assert round(shown.width_mm / 1000, 1) == 1.1
    assert (round(shown.kg), round(shown.whole_kg)) == (51, 405)
    assert (round(shown.thickest_mm / 10, 1), round(shown.whole_mm / 10, 1)) == (3.5, 31.0)
    assert (round(shown.gain), round(shown.whole_gain)) == (120, 66)
    assert round(shown.lost_percent) == 20
    assert round(engine.figures(WHOLE).lost_percent) == 63
    assert (round(shown.slope_deg, 1), round(shown.beam_deg, 1)) == (50.8, 5.2)
    for number in ("1.1", "51", "405", "3.5", "31.0", "120", "66", "20", "63", "50.8", "5.2", "31"):
        _says(number)


def test_the_glass_by_the_number_of_steps() -> None:
    weights = [engine.figures(replace(PAGE, steps=n)).kg for n in range(1, 41)]
    assert [round(weights[n - 1]) for n in (1, 2, 5, 11, 40)] == [405, 199, 89, 51, 28]
    assert weights == sorted(weights, reverse=True)
    assert weights[0] < 500
    for number in ("199", "89", "28"):
        _says(number)


def test_a_wider_lens_would_weigh_more_than_a_tonne() -> None:
    wide = engine.figures(replace(PAGE, angle_deg=80))
    assert (round(wide.width_mm / 1000, 2), round(wide.whole_kg), round(wide.kg)) == (1.55, 1450, 143)
    for number in ("1.55", "1450", "143"):
        _says(number)


def test_with_clear_glass_the_whole_lens_is_ahead() -> None:
    clear = engine.figures(replace(PAGE, murk_percent=0))
    assert (round(clear.whole_gain), round(clear.gain)) == (164, 137)
    for number in ("164", "137"):
        _says(number)


def test_the_real_rings_lean_as_the_formula_has_it() -> None:
    for outer, radius, along, across in _PLATE[:8]:
        depth = math.sqrt(radius**2 - (outer + across) ** 2) - along
        assert 6 < depth < 8.2
        low, high = 0.0, 1.0
        for _ in range(60):
            u = (low + high) / 2
            v = math.asin(math.sin(u) / engine.INDEX)
            low, high = (u, high) if 920 * math.tan(u) + depth * math.tan(v) < outer else (low, u)
        built = math.degrees(math.asin((outer + across) / radius))
        assert abs(built - math.degrees(math.atan2(math.sin(u), engine.INDEX * math.cos(v) - 1))) < 0.3
    _says("0.3")
    # The plate's ninth line cannot be right: the glass would have less than no thickness.
    outer, radius, along, across = _PLATE[8]
    assert math.sqrt(radius**2 - (outer + across) ** 2) - along < -17


def test_the_plate_s_lens_reaches_as_far_as_the_page_s() -> None:
    assert len(_PLATE) == PAGE.steps
    assert engine.figures(PAGE).width_mm / 2 == pytest.approx(_PLATE[-1][0], rel=0.005)


def test_stevensons_weight_and_brightness_are_not_the_models() -> None:
    face = 1300 * _INCH**2
    assert round(face / 1e6, 2) == 0.84
    assert round(109 * _POUND) == 49
    same = engine.figures(replace(PAGE, angle_deg=58.6))
    assert math.pi * same.width_mm**2 / 4 == pytest.approx(face, rel=0.01)
    assert (round(same.kg), round(same.gain)) == (41, 108)
    # "3000 Argand flames … about 16 … nearly equal to 180".
    assert abs(3000 / 16 - 180) < 9
    for number in ("0.84", "109", "49", "41", "108", "180"):
        _says(number)


def test_neither_clearer_glass_nor_the_taller_flame_brings_the_model_to_stevensons_180() -> None:
    same = replace(PAGE, angle_deg=58.6)
    assert round(engine.figures(replace(same, murk_percent=0)).gain) == 122
    # "1st Order, 10 to 11 centimètres = 3·94 to 4·33" inches: a taller flame's face is larger, so the quotient falls.
    assert [round(height * _INCH / 10) * 10 for height in (3.94, 4.33)] == list(_FLAME_MM)
    assert all(height > PAGE.flame_mm for height in _FLAME_MM)
    for number in ("122", "10", "11"):
        _says(number)


def test_the_flame_s_width_follows_from_the_beam_and_the_glass_s_loss_from_the_plate() -> None:
    assert round(2 * 920 * math.sin(math.radians((5 + 9 / 60) / 2))) == PAGE.flame_mm
    reflected = 1 - (1 - ((engine.INDEX - 1) / (engine.INDEX + 1)) ** 2) ** 2
    assert round(100 * reflected) == 8
    assert round(100 * (1 - (1 - 2 / 7) / (1 - reflected))) == PAGE.murk_percent
    for number in ("83", "22", "8"):
        _says(number)


def test_the_quotient_is_the_beam_but_for_what_the_surfaces_throw_back() -> None:
    clear = engine.figures(replace(WHOLE, murk_percent=0))
    quotient = clear.width_mm**2 / PAGE.flame_mm**2
    assert clear.gain == pytest.approx(quotient * (1 - clear.lost_percent / 100), rel=1e-6)


def test_the_lens_catches_what_its_opening_holds() -> None:
    # A cap of half-angle 31° on the ball round the lamp.
    assert engine.figures(PAGE).caught_percent == pytest.approx(100 * math.sin(math.radians(15.5)) ** 2)


def test_it_refuses_what_it_was_not_made_for() -> None:
    for wrong, says in (
        ({"steps": 0}, "steps"),
        ({"steps": 41}, "steps"),
        ({"steps": 2.5}, "whole number"),
        ({"angle_deg": 81}, "angle_deg"),
        ({"focal_mm": 100}, "focal_mm"),
        ({"edge_mm": 2}, "edge_mm"),
        ({"murk_percent": 31}, "murk_percent"),
        ({"flame_mm": math.nan}, "flame_mm"),
    ):
        with pytest.raises(ValueError, match=says):
            engine.figures(replace(PAGE, **wrong))
