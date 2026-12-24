"""The hologram's engine against the optics its page states: the stripes, the beam's three waves, what an
eye sees through the film and through a piece of it, and what the light of the wrong colour does.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hologram as h
from staunlabor.domain.experiments import hologram_figures

#: Wikipedia, "Physics of optical holography": Kodak's professional black and white film "starts falling
#: off at 20 lines/mm"; the Edinburgh slides: "10E75 Normal material for thin amplitude or phase holograms",
#: "2000 lines/mm. Use with He-Ne".
PHOTO_FILM_MM = 20
HOLOGRAM_FILM_MM = 2000


def look(**values: float | str) -> h.HologramFigures:
    return hologram_figures(h.Setup(**values))  # type: ignore[arg-type]


def gathered(piece_mm: float, aside_mm: float, behind_mm: float, beam_deg: float, step_um: float = 0.1) -> float:
    """The light that leaves the stripes of one point (straight behind the middle of a piece) run back to
    the point's depth, ``aside_mm`` from it, over what meets at the point itself: every place of the piece
    summed, the straight beam and the twin included."""
    n = round(piece_mm * 1000 / step_um)
    k = 2 * math.pi / (h.LASER_NM * 1e-6)
    tilt = k * h.beam_sin(beam_deg)
    here = [0.0, 0.0]
    there = [0.0, 0.0]
    for i in range(n):
        x = ((i + 0.5) / n - 0.5) * piece_mm
        own = k * (math.hypot(x, behind_mm) - behind_mm)
        met = 1 + h.CARD_LIGHT**2 + 2 * h.CARD_LIGHT * math.cos(tilt * x - own)
        for total, back in ((here, own), (there, k * (math.hypot(x - aside_mm, behind_mm) - behind_mm))):
            total[0] += met * math.cos(tilt * x - back)
            total[1] += met * math.sin(tilt * x - back)
    return (there[0] ** 2 + there[1] ** 2) / (here[0] ** 2 + here[1] ** 2)


def test_the_film_carries_a_thousand_stripes_to_the_millimetre():
    f = look()
    assert f"{f.lines_mm:.0f}" == "1117" and f"{f.spacing_um:.1f}" == "0.9"
    # Across the film's width they get denser towards the beam's far side: from 280 to 1954.
    across = [h.stripes_per_mm(float(x), 0.0, h.CARD_MM, 45.0) for x in range(-50, 51)]
    assert (f"{across[0]:.0f}", f"{across[-1]:.0f}") == ("1954", "280")
    assert (max(across), min(across)) == (across[0], across[-1])
    # All of it within what the usual film for holograms takes, all of it too fine for a camera's.
    assert min(across) > PHOTO_FILM_MM and max(across) < HOLOGRAM_FILM_MM
    # On the whole film, more than a hundred thousand of them.
    assert f"{f.stripes:.0f}" == "111707"


def test_every_place_has_stripes_of_its_own():
    lines = [h.stripes_per_mm(x, 0.0, h.CARD_MM, 45.0) for x in (-30.0, 0.0, 30.0)]
    assert [f"{n:.0f}" for n in lines] == ["1672", "1117", "562"]
    # Each sends the beam on as if from the card: the directions run back to one point 80 mm behind.
    for x in (-30.0, 0.0, 30.0):
        s = h.leaving_sin(x, 0.0, h.CARD_MM, 45.0, h.LASER_NM)
        assert x - h.CARD_MM * s / math.sqrt(1 - s * s) == pytest.approx(0.0, abs=1e-12)


def test_the_stripes_counted_are_the_stripes_drawn():
    for beam, piece, middle in ((45.0, 100.0, 0.0), (20.0, 100.0, 0.0), (0.0, 60.0, 10.0)):
        s = h.Setup(beam_deg=beam, piece_mm=piece, middle_mm=middle)
        n = 20_000
        step = piece / n
        total = sum(
            step * h.stripes_per_mm(middle - piece / 2 + (i + 0.5) * step, 0.0, h.CARD_MM, beam) for i in range(n)
        )
        assert h.figures(s).stripes == pytest.approx(total, rel=1e-6)


def test_the_brightness_on_the_film_rises_and_falls_once_a_stripe():
    # A place the card shades from the ball: one point's light and the beam, from (1 − 0.3)² to (1 + 0.3)².
    assert h.card_hides(0.0, 0.0) and not h.card_hides(30.0, 0.0)
    # 11.17 stripes in 10 µm.
    values = [h.intensity(i * 1e-6, 45.0) for i in range(10_000)]
    assert min(values) == pytest.approx(0.49, abs=1e-4) and max(values) == pytest.approx(1.69, abs=1e-4)
    risen = sum(a < 1.09 <= b for a, b in itertools.pairwise(values))
    assert risen in (11, 12)
    # Where the ball's light arrives too, it is brighter still.
    assert max(h.intensity(30 + i * 1e-5, 45.0) for i in range(10_000)) > 1.7


def test_an_eye_in_front_of_the_middle_sees_the_card_alone():
    f = look()
    assert f.card.share == 1.0 and f.card.hidden == 0.0
    assert f.ball.share == 0.0 and f.ball.hidden == 1.0
    assert f.card.at_mm == pytest.approx(0.0, abs=1e-9) and f.card.deep_mm == pytest.approx(80.0)


def test_the_eye_looks_round_the_card():
    # 7·410/80 = 35.9 mm aside half the ball is out; at 60 mm all of it, on either side.
    assert look(eye_mm=35.0).ball.share < 0.5 < look(eye_mm=37.0).ball.share
    for eye in (-60.0, 60.0):
        assert look(eye_mm=eye).ball.share == 1.0 and look(eye_mm=eye).card.share == 1.0
    # As if both stood there: the eye's straight lines to them, through the film.
    f = look(eye_mm=60.0)
    assert f.card.at_mm == pytest.approx(60 * 80 / 330)
    assert f.ball.at_mm == pytest.approx(60 * 160 / 410)
    assert f"{f.card.at_mm:.0f} {f.ball.at_mm:.0f}" == "15 23"


def test_every_piece_shows_the_whole_card_to_an_eye_that_moves():
    # The right half, quarter, tenth, hundredth, from near by: one after another all of the card's points show.
    for piece in (50.0, 25.0, 10.0, 1.0):
        middle = 50 - piece / 2
        seen = set()
        for eye in range(-150, 151):
            s = h.Setup(eye_mm=float(eye), away_mm=100.0, piece_mm=piece, middle_mm=middle)
            for i in range(-7, 8):
                at = h.place_mm(s.eye_mm, s.away_mm, float(i), h.CARD_MM, s.beam_deg, s.nm)
                if middle - piece / 2 <= at <= middle + piece / 2:
                    seen.add(i)
        assert seen == set(range(-7, 8)), piece


def test_a_piece_blurs_what_it_shows_only_when_it_is_tiny():
    two = look(piece_mm=2.0)
    assert f"{two.detail_mm:.3f}" == "0.025"
    # The light of the stripes themselves, summed over the piece: dark at that distance, not before.
    for piece in (1.0, 2.0):
        d = h.detail_mm(h.Setup(piece_mm=piece))
        assert gathered(piece, d, h.CARD_MM, 45.0) < 1e-4
        assert gathered(piece, d / 2, h.CARD_MM, 45.0) == pytest.approx((2 / math.pi) ** 2, abs=2e-3)
    # An eye takes a point's light through a millimetre of the film, whatever is left beside it.
    assert f"{look().patch_mm:.2f}" == "0.97" and look(piece_mm=2.0).patch_mm == look().patch_mm


def test_the_wrong_colour_turns_the_picture_and_moves_it_back():
    green = look(nm=532.0)
    assert f"{green.turned_deg:.1f}" == "7.4" and f"{green.card.deep_mm:.0f}" == "96"
    assert look().turned_deg == pytest.approx(0.0, abs=1e-9)
    # The depth is where neighbouring rays cross.
    place = green.card.at_mm
    t = [
        s / math.sqrt(1 - s * s) for s in (h.leaving_sin(place + d, 0.0, h.CARD_MM, 45.0, 532.0) for d in (-1e-4, 1e-4))
    ]
    assert 2e-4 / (t[1] - t[0]) == pytest.approx(green.card.deep_mm, rel=1e-6)
    # Longer waves turn it the other way and bring it nearer.
    assert look(nm=650.0).turned_deg < 0 and look(nm=650.0).card.deep_mm < 80


def test_white_light_smears_it():
    f = look(light="white")
    assert f"{f.smear_mm:.0f}" == "17"
    # More than the card is wide on the film.
    assert f"{f.card.right_mm - f.card.left_mm:.0f}" == "11"
    assert look(beam_deg=0.0).smear_mm == pytest.approx(0.0, abs=1e-9)


def test_the_beam_from_straight_behind_dazzles_and_the_twin_lies_in_line():
    on_axis = look(beam_deg=0.0)
    assert on_axis.glare and on_axis.twin_deg == pytest.approx(0.0, abs=1e-9)
    assert on_axis.spacing_um is None
    # From 12° on it passes an eye before the middle by; from beyond 30° on there is no twin there.
    assert look(beam_deg=11.0).glare and not look(beam_deg=12.0).glare
    assert f"{look(beam_deg=20.0).twin_deg:.0f}" == "43"
    assert look(beam_deg=29.0).twin_deg is not None and look(beam_deg=31.0).twin_deg is None
    # Half the film gone, the beam to the other side goes with it.
    assert not look(beam_deg=10.0, piece_mm=50.0, middle_mm=25.0).glare


def test_every_setting_of_the_page_has_an_answer():
    for eye in (-150.0, 0.0, 150.0):
        for away in (100.0, 300.0):
            for beam in (0.0, 60.0):
                for nm in (450.0, 650.0):
                    f = look(eye_mm=eye, away_mm=away, beam_deg=beam, nm=nm)
                    for thing in (f.card, f.ball):
                        assert thing.left_mm < thing.at_mm < thing.right_mm
                        assert thing.deep_mm > 0 and 0 <= thing.share + thing.hidden <= 1


def test_it_refuses_what_is_no_setting():
    for wrong in (
        {"eye_mm": 151.0},
        {"eye_mm": math.nan},
        {"away_mm": 99.0},
        {"piece_mm": 0.5},
        {"middle_mm": 1.0},
        {"beam_deg": 61.0},
        {"light": "candle"},
        {"nm": 700.0},
    ):
        with pytest.raises(ValueError):
            look(**wrong)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="behind the film"):
        h.arriving_sin(0.0, 0.0, 0.0)
    with pytest.raises(ValueError, match="no light leaves"):
        h.deep_mm(-2000.0, 0.0, 80.0, 60.0, 650.0)


def test_the_checks_hold_and_say_what_the_page_says():
    got = {r.key: r for r in results("hologram")}
    assert list(got) == ["stripes", "rings", "twin", "look_round", "piece", "green"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    assert [key for key, r in got.items() if r.derived] == ["rings", "look_round", "piece", "green"]
    assert f"{got['stripes'].expected:.3f}" == "1.266"
    assert (f"{got['rings'].expected:.1f}", f"{got['rings'].measured:.1f}") == ("493.7", "493.2")
    assert f"{got['twin'].expected:.1f}" == "43.2"
    assert f"{got['look_round'].setting['eye_mm']:.1f}" == "35.9"
    assert f"{got['piece'].expected:.4f}" == "0.0253"
    assert f"{got['green'].expected:.2f}" == "6.48" and f"{got['green'].setting['eye_mm']:.1f}" == "28.4"
