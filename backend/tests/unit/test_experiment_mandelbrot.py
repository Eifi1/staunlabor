"""The Mandelbrot set (``mandelbrot``): the rounds, the way of ``z``, where staying is proved, the two pictures and the end of the
computer's numbers, held against the sequences a source writes out, against exact fractions and against closed forms.

Every figure the page and its cards state is asserted here, with the engine's refusals and the check cases' words.
"""

from __future__ import annotations

import cmath
import json
import math
from fractions import Fraction
from pathlib import Path

import pytest

from staunlabor.domain.checks import mandelbrot as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mandelbrot_figures, mandelbrot_julia, mandelbrot_orbit, mandelbrot_picture
from staunlabor.domain.experiments import mandelbrot_set as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/mandelbrot"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: The page's spiral and its small copy (mandelbrot-page.tsx).
SPIRAL = (-0.7756837680090538, 0.1364673682946901)
COPY = -1.7548776662466927


def _figures(re: float, im: float = 0.0, shown: int = 40) -> engine.Figures:
    return mandelbrot_figures(engine.Setup(re, im, shown=shown))


def test_the_sequences_are_the_sources():
    assert mandelbrot_orbit(engine.Setup(1, 0, shown=3)) == ((0, 0), (1, 0), (2, 0), (5, 0))
    assert [x for x, _ in mandelbrot_orbit(engine.Setup(-1, 0, shown=4))] == [0, -1, 0, -1, 0]
    # The text goes one round on: 26.
    assert 5 * 5 + 1 == 26


def test_the_way_is_that_of_the_exact_numbers():
    re, im = Fraction(3, 8), Fraction(1, 4)
    x = y = Fraction(0)
    exact = [(x, y)]
    for _ in range(6):
        x, y = x * x - y * y + re, 2 * x * y + im
        exact.append((x, y))
    way = mandelbrot_orbit(engine.Setup(3 / 8, 1 / 4, shown=6))
    for place, held in zip(way, exact, strict=True):
        assert place == pytest.approx([float(part) for part in held], abs=1e-14)


def test_the_way_ends_in_the_round_in_which_it_flies_off():
    for re, im in ((1, 0), (0.4, 0.4), (-0.745, 0.1), (0.001, 1)):
        way = mandelbrot_orbit(engine.Setup(re, im, shown=200))
        far = [math.hypot(*place) for place in way]
        assert _figures(re, im).flown == len(way) - 1
        assert far[-1] > 2 >= max(far[:-1])
        assert _figures(re, im, 200).distance == far[-1]
    assert _figures(-0.123, 0.745, 0).distance == 0


def test_beyond_two_every_round_leads_further_out():
    for turn in range(24):
        for size in (2.001, 2.4, 5.0):
            z = cmath.rect(size, turn)
            for c in (cmath.rect(2, 0.7 * turn), cmath.rect(size, turn + math.pi), 0.3 + 0.1j):
                if abs(c) <= size:
                    assert abs(z * z + c) >= size * (size - 1) * (1 - 1e-12) > size


def test_staying_is_proved_in_the_heart_and_in_the_disc():
    for step in range(200):
        t = 2 * math.pi * step / 200
        # The heart's edge as MathWorld has it: 4x = 2 cos t - cos 2t, 4y = 2 sin t - sin 2t, seen from its inside at 0.
        x, y = (2 * math.cos(t) - math.cos(2 * t)) / 4, (2 * math.sin(t) - math.sin(2 * t)) / 4
        assert engine._sure(0.999 * x, 0.999 * y)
        assert not engine._sure(1.001 * x + 1e-6, 1.001 * y) or x < -0.74
        assert engine._sure(-1 + 0.2499 * math.cos(t), 0.2499 * math.sin(t))
    assert not engine._sure(-1.2501, 0)
    for re, im in ((0, 0), (-0.5, 0.5), (0.25, 0), (-1.2, 0.1), (-0.75, 0)):
        shown = _figures(re, im)
        assert shown.sure
        assert shown.flown is None


def test_the_status_lines_each_have_a_place():
    def kind(re: float, im: float = 0.0) -> tuple[bool, bool, int | None]:
        shown = _figures(re, im)
        return shown.flown is not None, shown.sure, shown.places

    assert kind(1) == (True, False, None)
    assert kind(0) == (False, True, 1)
    assert kind(-1) == (False, True, 2)
    assert kind(0.25, 0.5) == (False, True, None)
    assert kind(-2) == (False, False, 1)
    assert kind(-0.123, 0.745) == (False, False, 3)
    assert kind(-1.31) == (False, False, 4)
    assert kind(-1.9) == (False, False, None)
    assert (engine.LONG, engine.TRIP) == (100_000, 64)


def test_beside_a_bulb_s_foot_the_number_of_places_is_the_proof_s():
    # So near the foot z closes in on its one place so slowly that after 100 000 rounds it still looks like a round trip.
    for re, im, seen in ((-0.7499, 0.0, 2), (-0.12499999875, 0.64943245246, 3)):
        shown = _figures(re, im)
        assert (shown.sure, shown.places) == (True, 1)
        assert engine._places(re, im) == seen
        # The multiplier of the fixed point z = (1 - sqrt(1 - 4c))/2 is 2z: below 1, so it draws z in.
        assert 0.999 < abs(1 - cmath.sqrt(1 - 4 * complex(re, im))) < 1
    assert _figures(-0.7501).places == 2
    # On the edge itself, where the heart and the disc touch and at the disc's far end, no number is given.
    for re in (-0.75, -1.25, 0.25):
        assert (_figures(re).sure, _figures(re).places) == (True, None)


def test_a_thousand_times_closer_to_the_edge_costs_seven_or_eight_rounds():
    assert _figures(0, 1).flown is None
    assert _figures(0, 1).places == 2
    rounds = [_figures(10.0**-noughts, 1).flown for noughts in (3, 6, 9)]
    assert rounds == [11, 19, 26]
    # Until shortly before, the curves of the chart lie on the edge's.
    edge = [math.hypot(*place) for place in mandelbrot_orbit(engine.Setup(0, 1, shown=30))]
    for noughts, last in ((3, 5), (6, 13), (9, 20)):
        beside = [math.hypot(*place) for place in mandelbrot_orbit(engine.Setup(10.0**-noughts, 1, shown=30))]
        assert max(abs(a - b) for a, b in zip(edge[:last], beside[:last], strict=True)) < 0.03


def test_pi_turns_up_in_the_gap():
    rounds = _figures(-0.75, 1e-4).flown
    assert rounds == 31_417
    assert round(rounds * 1e-4, 4) == 3.1417
    errors = [abs((_figures(-0.75, off).flown or 0) * off - math.pi) for off in (1e-2, 1e-3, 1e-4)]
    assert errors == sorted(errors, reverse=True)


def test_ten_rounds_written_out_hold_c_to_the_power_of_512():
    # Coefficients of the powers of c, from the lowest on.
    written = [0, 1]
    degrees = [1]
    for _ in range(9):
        squared = [0] * (2 * len(written) - 1)
        for i, a in enumerate(written):
            for k, b in enumerate(written):
                squared[i + k] += a * b
        squared[1] += 1
        written = squared
        degrees.append(len(written) - 1)
    assert written[-1] == 1
    assert degrees == [2 ** (n - 1) for n in range(1, 11)]
    assert degrees[-1] == 512
    assert 2**19 == 524_288


def test_the_map_asks_every_place_and_is_its_own_mirror_image():
    columns, rows = 30, 24
    drawn = mandelbrot_picture(engine.Setup(limit=60), columns, rows)
    assert len(drawn) == columns * rows
    lines = [drawn[k * columns : (k + 1) * columns] for k in range(rows)]
    assert lines == lines[::-1]
    # The first point lies at the top left, the picture spans -2 to 1 and -1.2 to 1.2.
    assert drawn[0] == engine._rounds(-1.95, 1.15, 60)
    assert drawn[12 * columns + 20] is None
    more = mandelbrot_picture(engine.Setup(limit=200), columns, rows)
    assert sum(one is None for one in more) <= sum(one is None for one in drawn)
    assert (engine.COLUMNS, engine.COLUMNS * engine.TALL, engine.COLUMNS * engine.COLUMNS * engine.TALL) == (
        400,
        320,
        128_000,
    )


def test_the_small_copy_has_a_heart_and_a_disc_of_its_own():
    c = COPY
    assert abs(c**3 + 2 * c**2 + c + 1) < 1e-12
    assert _figures(c).places == 3
    setup = engine.Setup(c, 0, c, 0, 1.7, 300)
    drawn = mandelbrot_picture(setup, 40, 32)
    black = sum(one is None for one in drawn)
    assert 0.1 < black / len(drawn) < 0.3
    assert drawn[16 * 40 + 20] is None


def test_a_julia_set_of_a_place_that_flies_off_is_dust():
    dust = mandelbrot_julia(engine.Setup(1, 0), 40, 32)
    whole = mandelbrot_julia(engine.Setup(), 40, 32)
    assert all(one is not None for one in dust)
    assert sum(one is None for one in whole) > 30
    # z and -z have the same square: a half turn changes nothing.
    assert whole == whole[::-1]
    assert engine.JULIA_LIMIT == 150


def test_the_numbers_give_out_at_the_spiral_just_under_fourteen_noughts():
    def grain(zeros: float) -> float:
        return mandelbrot_figures(engine.Setup(*SPIRAL, *SPIRAL, zeros, 1000, 40)).grain

    assert grain(13.8) > 1 > grain(13.9)
    assert grain(13) == pytest.approx(3e-13 / 400 / 2**-53)
    assert round(grain(13), 2) == 6.76
    # The engine's spacing is the computer's own.
    for size in (0.5, 0.77, 0.9999, 1.0, 1.75, 2.0, 3.5):
        assert engine._spacing(size) == math.ulp(size)
    assert 1.0e-16 < 2**-53 < 1.2e-16
    # The page's last picture is past the end: its points fall on far fewer numbers.
    width = engine.WIDTH * 10**-14.7
    places = {SPIRAL[0] + ((k + 0.5) / 400 - 0.5) * width for k in range(400)}
    assert len(places) < 100


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"re": -2.01}, "between -2 and 1 sideways"),
        ({"re": math.nan}, "between -2 and 1 sideways"),
        ({"at_re": 1.1}, "between -2 and 1 sideways"),
        ({"im": 1.21}, "between -1.2 and 1.2 upwards"),
        ({"at_im": -1.21}, "between -1.2 and 1.2 upwards"),
        ({"zeros": -0.1}, "0 to 15 noughts"),
        ({"zeros": 15.1}, "0 to 15 noughts"),
        ({"limit": 9}, "10 to 1000 rounds"),
        ({"limit": 1001}, "10 to 1000 rounds"),
        ({"limit": 10.5}, "10 to 1000 rounds"),
        ({"shown": -1}, "0 to 200 rounds"),
        ({"shown": 201}, "0 to 200 rounds"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change, message):
    with pytest.raises(ValueError, match=message):
        engine.Setup(**change)


def test_the_check_cases_hold(monkeypatch):
    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"mandelbrot": checks.CASES})
    found = {r.key: r for r in results("mandelbrot")}
    assert list(found) == ["flight", "two", "rabbit", "cusp", "valley", "grain"]
    assert all(r.deviation <= case.tolerance for r, case in zip(found.values(), checks.CASES, strict=True))
    assert [r.measured for r in found.values()] == pytest.approx([5, 2, 3, 312, 3.1417, 6.7553994])
    for case in checks.CASES:
        engine.Setup(**case.setting)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_figures(code):
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]
    page, cases = words["mandelbrot"], words["checks"]["cases"]["mandelbrot"]

    def states(where: str, *values: str) -> None:
        for value in values:
            if code in ("en", "zh"):
                value = value.replace(" ", ",")
            elif code != "de-CH":
                value = value.replace(".", ",")
            assert value in where

    states(page["at"]["rule"], "26", "−1")
    states(page["at"]["history"], "1978", "1980")
    states(page["play"]["caption_map"], "42")
    states(page["play"]["caption_whole"], "150")
    states(page["play"]["caption_dust"], "150")
    states(page["computed"]["solved"], "128 000", "400", "320", "100 000", "64")
    states(page["computed"]["honest"], "53", "0.5", "2⁻⁵³", "14")
    states(page["sweet"]["answer"], "512", "524 288")
    states(page["sweet"]["near"], "11", "19", "26")
    right = {
        "de-CH": "rechts",
        "en": "right",
        "es": "derecha",
        "fr": "droite",
        "it": "destra",
        "hu": "jobbra",
        "zh": "右",
    }
    assert right[code] in page["sweet"]["near"] and right[code] in page["near"]["caption"]
    states(page["sweet"]["copies"], "2")
    states(page["sweet"]["pi"], "−0.75", "0.0001", "31 417", "3.1417")
    states(cases["cusp"]["why"], "312")
    states(cases["valley"]["why"], "31 417", "3.1417")
    states(cases["grain"]["why"], "6.76")
    assert set(cases) == {case.key for case in checks.CASES}
    assert all(("step" in cases[case.key]) == case.derived for case in checks.CASES)
