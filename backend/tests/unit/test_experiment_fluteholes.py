"""The engine of the hole that shortens the flute against the physics its page states.

Every figure in the page's sentences is asserted here: the manual's pipe and its six holes; the seven tones from
392 to 735 Hz, none more than 13 cents off; the 21 to 28 mm an open hole of 8.7 mm lets the tube go on; the same at
5 and 11 mm; the plug as hard to move as 54 mm of the flute's own tube; the fingers below an open hole, 90 cents in
the low register and 239 in the high one; the octave that is flat; where narrow holes belong; the wave's equation
stepped along the tube by hand; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import fluteholes as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import fluteholes_figures, tone_holes

pytestmark = pytest.mark.unit

PAGE = tone_holes.Flute()
FORK = (True, True, True, False, True, True)
#: How far out the open end's air acts, mm.
FAR = tone_holes.END * tone_holes.BORE_MM / 2


def beyond(flute: tone_holes.Flute) -> float:
    f = fluteholes_figures(flute)
    assert f.first_open is not None
    return f.sawn_mm - flute.places_mm[f.first_open]


def with_holes(width: float) -> tone_holes.Flute:
    return replace(PAGE, widths_mm=(width,) * 6)


def test_the_pipe_is_the_manual_s_and_a_schedule_40_pipe():
    assert tone_holes.TUBE_MM == 383.0 and tone_holes.PLACES_MM == (152.0, 178.0, 208.0, 248.0, 267.0, 305.0)
    # 11/32 inch; 26.67 mm outside less two walls.
    assert pytest.approx(11 / 32 * 25.4, abs=0.005) == tone_holes.WIDTH_MM
    assert pytest.approx(26.67 - 2 * 2.87) == tone_holes.BORE_MM
    assert f"{tone_holes.BORE_MM:.0f}" == "21" and f"{FAR:.1f}" == "6.4"
    # The one fitted number: the blow hole's length, for the G4 of the whole tube.
    assert f"{tone_holes.MOUTH_MM:.1f}" == "57.0"


def test_the_scale_runs_from_392_to_735_hz_and_is_never_more_than_13_cents_off():
    f = fluteholes_figures(PAGE)
    assert [f"{hz:.0f}" for hz in f.scale_hz] == ["392", "442", "491", "527", "590", "660", "735"]
    assert [round(c) for c in f.scale_cents] == [0, 6, -9, 13, 9, 1, -13]
    assert [(tone_holes.note(hz).key, tone_holes.note(hz).octave) for hz in f.scale_hz] == [
        (7, 4), (9, 4), (11, 4), (0, 5), (2, 5), (4, 5), (6, 5)
    ]  # fmt: skip
    assert f.first_open is None and f.sawn_mm == pytest.approx(383.0) and f.fork_cents == 0.0


def test_an_open_hole_lets_the_tube_go_on_for_21_to_28_mm():
    ways = [beyond(replace(PAGE, closed=tone_holes.fingering(opened))) for opened in range(1, 7)]
    assert f"{min(ways):.0f}" == "21" and f"{max(ways):.0f}" == "28"
    assert f"{ways[0]:.0f}" == "28" and f"{ways[2]:.0f}" == "21"


def test_a_narrow_hole_ends_the_tube_later_and_lets_more_past_the_open_hole():
    plain, fork = tone_holes.fingering(3), FORK
    ways = {w: [round(beyond(replace(with_holes(w), closed=c))) for c in (plain, fork)] for w in (5.0, 8.73, 11.0)}
    assert ways == {5.0: [40, 66], 8.73: [21, 38], 11.0: [15, 29]}
    lower = [round(fluteholes_figures(replace(with_holes(w), closed=fork)).fork_cents) for w in (5.0, 8.73, 11.0)]
    assert lower == [-126, -90, -71]
    # The holes left where they are and only narrower: every tone but the lowest is too low, most of all the highest.
    narrow = fluteholes_figures(with_holes(5.0)).scale_cents
    assert all(c < -60 for c in narrow[1:]) and round(min(narrow)) == round(narrow[6])
    wide = [beyond(replace(with_holes(w / 10), closed=plain)) for w in range(50, 111, 5)]
    assert all(a > b for a, b in itertools.pairwise(wide))


def test_the_plug_of_air_is_as_hard_to_move_as_54_mm_of_the_tube():
    lengths = [tone_holes.hole_mm(w, 1e-7) for w in (5.0, 8.73, 11.0)]
    assert [f"{h:.0f}" for h in lengths] == ["116", "54", "40"]
    assert lengths[1] == pytest.approx((20.93 / 8.73) ** 2 * (2.87 + 1.5 * 8.73 / 2))
    # The lowest hole alone: two ways out side by side, 27 mm beyond the hole; the page's own tone says 28.
    rest = tone_holes.TUBE_MM + FAR - 305
    assert f"{rest:.0f}" == "84"
    assert f"{1 / (1 / lengths[1] + 1 / rest) - FAR:.0f}" == "27"
    assert f"{beyond(replace(PAGE, closed=tone_holes.fingering(1))):.0f}" == "28"


def test_fingers_below_an_open_hole_lower_the_tone_by_90_cents_and_by_239_blown_harder():
    low, high = (fluteholes_figures(replace(PAGE, closed=FORK, upper=upper)) for upper in (False, True))
    assert round(low.fork_cents) == -90 and round(high.fork_cents) == -239
    assert f"{low.plain_hz:.0f}" == "527" and f"{low.tone_hz:.0f}" == "501"
    # Closing any hole never raises a tone, in either register.
    for closed in itertools.product((True, False), repeat=6):
        for upper in (False, True):
            f = fluteholes_figures(tone_holes.Flute(closed=closed, upper=upper))
            assert f.fork_cents <= 1e-9 and f.octave_cents <= 1e-9


def test_blown_harder_the_octave_is_flat_by_21_to_190_cents_once_a_hole_is_open():
    flat = [fluteholes_figures(replace(PAGE, closed=tone_holes.fingering(n))).octave_cents for n in range(7)]
    assert flat[0] == pytest.approx(0, abs=1e-9)
    assert round(max(flat[1:])) == round(flat[1]) == -21 and round(min(flat)) == round(flat[6]) == -190
    # That holds with every hole beyond the first open one open; with fingers back on beyond it, it can be much more.
    every = {
        c: fluteholes_figures(replace(PAGE, closed=c)).octave_cents for c in itertools.product((True, False), repeat=6)
    }
    worst = min(every, key=lambda c: every[c])
    assert worst == (False, False, False, True, True, True) and round(every[worst]) == -934
    assert fluteholes_figures(replace(PAGE, upper=True)).tone_hz == pytest.approx(2 * 391.9954, abs=1e-3)


def test_drilled_to_order_narrow_holes_stand_two_to_three_centimetres_nearer_the_mouth():
    usual, narrow = tone_holes.tuned_mm((8.73,) * 6), tone_holes.tuned_mm((5.0,) * 6)
    # The manual's own places, from the model, to 4 mm.
    assert max(abs(a - b) for a, b in zip(usual, tone_holes.PLACES_MM, strict=True)) < 4.5
    assert max(map(abs, fluteholes_figures(replace(PAGE, places_mm=usual)).scale_cents)) < 1
    assert all(20 < a - b < 30 for a, b in zip(usual, narrow, strict=True))
    # One tone stays out of tune at 5 mm: holes 4 and 5 would have to stand closer than 12 mm.
    off = [round(c) for c in fluteholes_figures(tone_holes.Flute(narrow, (5.0,) * 6)).scale_cents]
    assert off == [0, 0, 0, 25, 0, 0, 0] and narrow[4] - narrow[3] == pytest.approx(12.0)
    # Widths no allowed place can serve still give a flute the engine takes.
    for widths in ((5.0, 11.0) * 3, (11.0, 5.0) * 3, (11.0,) * 4 + (5.0,) * 2):
        fluteholes_figures(tone_holes.Flute(tone_holes.tuned_mm(widths), widths))


@pytest.mark.parametrize("upper", [False, True])
@pytest.mark.parametrize("closed", [tone_holes.fingering(0), tone_holes.fingering(4), FORK])
def test_the_tone_and_the_wave_solve_the_equation_stepped_along_the_tube(closed, upper):
    """``p″ = −k²p`` from the far end by classical Runge–Kutta steps of a tenth of a millimetre and less, the slope jumping
    by ``p/h`` at each open hole: at the mouth's end the pressure is naught again, and between them it is the page's wave."""
    flute = replace(PAGE, closed=closed, upper=upper)
    f = fluteholes_figures(flute)
    k = 2 * math.pi * f.tone_hz / 350_000
    stops = {tone_holes.TUBE_MM * i / tone_holes.POINTS for i in range(tone_holes.POINTS + 1)}
    stops |= set(flute.places_mm) | {-tone_holes.MOUTH_MM}
    at, p, slope = tone_holes.TUBE_MM + FAR, 0.0, 1.0
    seen = {}
    for stop in sorted(stops, reverse=True):
        steps = math.ceil((at - stop) / 0.1)
        h = (at - stop) / max(1, steps)
        for _ in range(steps):
            k1, s1 = slope, -k * k * p
            k2, s2 = slope + h / 2 * s1, -k * k * (p + h / 2 * k1)
            k3, s3 = slope + h / 2 * s2, -k * k * (p + h / 2 * k2)
            k4, s4 = slope + h * s3, -k * k * (p + h * k3)
            p += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            slope += h / 6 * (s1 + 2 * s2 + 2 * s3 + s4)
        at = stop
        seen[stop] = p
        if stop in flute.places_mm and not closed[flute.places_mm.index(stop)]:
            slope += p / tone_holes.hole_mm(8.73, k)
    greatest = max(map(abs, seen.values()))
    assert abs(seen[-tone_holes.MOUTH_MM]) < 1e-7 * greatest
    along = [seen[tone_holes.TUBE_MM * i / tone_holes.POINTS] for i in range(tone_holes.POINTS + 1)]
    largest = max(along, key=abs)
    assert f.wave == pytest.approx([v / largest for v in along], abs=1e-7)
    assert max(map(abs, f.wave)) == 1.0


def test_the_fingerings_measured_on_three_flutes_are_the_source_s():
    """The page's figures for real flutes: they stand in the source's quote, and the model leans the same way."""
    quote = checks.CASES[4].sources[-1].quote
    assert "First resonance −50±20 [baroque] −25±5 [classical] −15±5 [modern]" in quote
    assert "second resonance −215±20" in quote


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"closed": (True,)}, "6 holes"),
        ({"widths_mm": (4.9,) * 6}, "5 to 11 mm wide"),
        ({"widths_mm": (math.nan,) * 6}, "5 to 11 mm wide"),
        ({"places_mm": (59.0, 178.0, 208.0, 248.0, 267.0, 305.0)}, "60 to 370 mm"),
        ({"places_mm": (152.0, 178.0, 208.0, 248.0, 259.0, 305.0)}, "at least 12 mm apart"),
        ({"places_mm": (178.0, 152.0, 208.0, 248.0, 267.0, 305.0)}, "in order from the mouth"),
    ],
)
def test_a_flute_that_cannot_be_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("fluteholes")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {key: (f"{r.expected:.1f}", f"{r.measured:.1f}") for key, r in found.items()}
    assert said == {
        "whole": ("392.0", "392.0"),
        "drilled": ("305.0", "306.8"),
        "all_open": ("740.0", "734.6"),
        "coltman": ("438.0", "441.6"),
        "forked": ("500.6", "500.6"),
        "forked_high": ("904.2", "904.2"),
    }
    # The manual's rule: the tube ends 37 mm beyond the hole, the end's addition included, and 0.8 % off the page's.
    rule = 350_000 / (2 * found["coltman"].expected) - 305 - tone_holes.MOUTH_MM
    assert f"{rule:.0f}" == "37" and f"{found['coltman'].measured / found['coltman'].expected - 1:.1%}" == "0.8%"
    assert f"{found['drilled'].measured / found['drilled'].expected - 1:.1%}" == "0.6%"
    assert [key for key, r in found.items() if r.derived] == ["forked", "forked_high"]
