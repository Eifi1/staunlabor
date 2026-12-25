"""What others do not see (``colourblind``): every figure the page, its checks and its catalogue text state."""

from __future__ import annotations

from dataclasses import replace
from statistics import mean

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour_vision_types as engine
from staunlabor.domain.experiments import colourblind_figures
from staunlabor.domain.experiments.colour_vision_types import BASE, CONES, LACKS, MOST, Setup

PAGE = Setup()
#: A few plates, one of each number among them.
SEEDS = range(14)


def answers(light: engine.Triple) -> engine.Triple:
    """The three cones' sums, written out again."""
    long, middle, short = (sum(m * c for m, c in zip(row, light, strict=True)) for row in engine.TO_CONES)
    return long, middle, short


def stored(light: engine.Triple, eye: str) -> list[int]:
    return [round(255 * channel) for channel in engine.seen(light, eye)]


def test_the_two_matrices_undo_each_other() -> None:
    for k in range(3):
        unit = tuple(float(k == row) for row in range(3))
        there = answers(unit)  # type: ignore[arg-type]
        back = [sum(m * c for m, c in zip(row, there, strict=True)) for row in engine.TO_LIGHT]
        assert back == pytest.approx(unit, abs=2e-5)


@pytest.mark.parametrize("cone", CONES)
def test_number_and_ground_differ_for_one_kind_of_cone_alone(cone: str) -> None:
    f = colourblind_figures(replace(PAGE, cone=cone))
    for k, name in enumerate(CONES):
        brown = 100 * answers(BASE)[k] / answers((1.0, 1.0, 1.0))[k]
        apart = (f.number[k] - f.ground[k]) / brown
        assert apart == pytest.approx(MOST[cone] if name == cone else 0.0, abs=2e-5)
        assert f.apart[k] == (MOST[cone] if name == cone else 0.0)


def test_the_eye_without_that_cone_sees_one_colour_and_the_others_two() -> None:
    for cone in CONES:
        for eye, lost in LACKS.items():
            setup = replace(PAGE, cone=cone, eye=eye)
            number, ground = (engine.paint(setup, which, 0.3) for which in (True, False))
            gap = max(abs(a - b) for a, b in zip(number, ground, strict=True))
            if lost is not None and CONES[lost] == cone:
                assert gap < 1e-4
                assert not colourblind_figures(setup).told
            else:
                assert gap > 0.02
                assert colourblind_figures(setup).told
    none = replace(PAGE, strength=0.0)
    assert engine.paint(none, True, 0.0) == engine.paint(none, False, 0.0)
    assert not colourblind_figures(none).told


def test_what_two_kinds_of_cones_leave_is_yellow_grey_and_blue() -> None:
    lights = [(r / 4, g / 4, b / 4) for r in range(5) for g in range(5) for b in range(5)]
    for eye in ("no_l", "no_m"):
        for light in lights:
            red, green, _ = engine.seen(light, eye)
            assert red == pytest.approx(green, abs=2e-3)
        factor, lift = engine.DRAWN_IN[eye]
        for grey in (0.2, 1.0):
            # A grey, a blue and a yellow stay what they are, but for the drawing in of the range.
            same = (factor * grey + lift) ** (1 / 2.2)
            assert engine.seen((grey, grey, grey), eye) == pytest.approx((same, same, same), abs=1e-3)


def test_the_colours_of_the_screen_the_page_names() -> None:
    assert stored((1.0, 0.0, 0.0), "no_l") == [96, 96, 28]
    assert stored((1.0, 0.0, 0.0), "no_m") == [148, 148, 0]
    assert stored((0.0, 1.0, 0.0), "no_l")[0] == 241
    assert stored((0.0, 1.0, 0.0), "no_m") == [217, 217, 61]
    # The paper's table, one of the page's own kind of colours: 153, 102, 102 for either eye.
    mixed = tuple((n / 255) ** 2.2 for n in (153, 102, 102))
    assert stored(mixed, "no_l") == [110, 110, 103]  # type: ignore[arg-type]
    assert stored(mixed, "no_m") == [123, 123, 106]  # type: ignore[arg-type]


def test_no_dot_of_any_plate_leaves_the_screens_range() -> None:
    for cone in CONES:
        for sign in (-0.5, 0.5):
            light = engine.moved(cone, sign * MOST[cone])
            assert min(light) > 0
            assert max(light) * (1 + engine.MOST_SPREAD) < 1
        # The trick's lines go twice as far.
        for share in (-MOST[cone], MOST[cone]):
            if cone != "S":
                assert all(0 < channel < 1 for channel in engine.moved(cone, share))


def test_the_first_plate_and_its_figures() -> None:
    f = colourblind_figures(PAGE)
    assert f.digit == 5
    assert f.apart == (0.2, 0.0, 0.0)
    assert round(100 * f.brighter) == 13
    # L and M cones make up the brightness: their sensitivities add up to the observer's Y.
    lum = [sum(answers(engine.moved("L", part))[:2]) for part in (0.1, -0.1)]
    assert (lum[0] - lum[1]) / sum(answers(BASE)[:2]) == pytest.approx(f.brighter, abs=1e-4)
    assert colourblind_figures(replace(PAGE, cone="S")).brighter == 0


def test_the_spread_hides_the_numbers_brightness_only_in_part() -> None:
    _, dots = engine.plate(PAGE.seed)

    def brighter(spread: float) -> float:
        """How often a dot of the number is brighter than one of the ground, of all pairs."""
        number, ground = (
            [
                (1 + spread * dot.light) * sum(answers(engine.moved("L", part))[:2])
                for dot in dots
                if dot.number == (part > 0)
            ]
            for part in (0.1, -0.1)
        )
        return mean(a > b for a in number for b in ground)

    assert brighter(0.0) == 1
    assert brighter(PAGE.spread) == pytest.approx(0.86, abs=0.005)
    assert brighter(engine.MOST_SPREAD) == pytest.approx(0.71, abs=0.005)


def test_the_dots_touch_nothing_and_fill_every_plate_alike() -> None:
    counts, digits = [], set()
    for seed in SEEDS:
        digit, dots = engine.plate(seed)
        digits.add(digit)
        counts.append(len(dots))
        numbered = sum(dot.number for dot in dots)
        assert 40 <= numbered <= 90
        for i, a in enumerate(dots):
            assert a.x**2 + a.y**2 <= (1 - a.r) ** 2 + 1e-12
            assert -1 <= a.light < 1
            for b in dots[:i]:
                assert (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= (a.r + b.r + engine.GAP) ** 2
    assert digits == set(engine.STROKES) == {2, 3, 4, 5, 6, 7, 9}
    # "Some 280 dots", of 8600 places tried in four sizes.
    assert round(mean(counts), -1) == 280
    assert min(counts) >= 260 and max(counts) <= 300
    assert sum(tries for _, tries in engine.SIZES) == 8600
    assert len(engine.SIZES) == 4


def test_the_shares_of_men_and_women() -> None:
    f = colourblind_figures(PAGE)
    lacks_l, shifted_l, lacks_m, shifted_m = engine.KINDS
    assert (f"{100 * PAGE.l_share:.1f}", f"{100 * PAGE.m_share:.1f}") == ("2.2", "5.7")
    # Of a thousand men 79, 21 of them without one kind of cone, 58 with a shifted one; of a thousand women 4.
    assert round(1000 * f.men) == 79
    assert round(1000 * (lacks_l + lacks_m)) == 21
    assert round(1000 * (shifted_l + shifted_m)) == 58
    assert round(1000 * f.women) == 4
    assert f"{100 * f.women:.2f}" == "0.37"
    assert f"{100 * f.both:.2f}" == "0.62" == f"{100 * f.men**2:.2f}"
    assert round(1 / f.both) == 160
    assert f"{100 * f.carriers:.1f}" == "14.6"
    # Two faults are twice the same or one of each, and with one, none or two every woman is counted.
    assert f.both == pytest.approx(f.women + f.crossed)
    assert f.both + f.carriers + (1 - f.men) ** 2 == pytest.approx(1)


def test_a_number_out_of_bounds_is_refused() -> None:
    for change, words in (
        ({"eye": "no_s"}, "no such eye"),
        ({"cone": "X"}, "no such cone"),
        ({"strength": 1.1}, "0 to 1 of the greatest"),
        ({"spread": float("nan")}, r"spreads by 0 to 0\.3"),
        ({"seed": -1}, "a whole number"),
        ({"seed": 1.5}, "a whole number"),
        ({"l_share": 0.2}, r"share is 0 to 0\.15"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)  # type: ignore[arg-type]


def test_the_six_checks_hold_with_the_figures_their_words_state() -> None:
    found = {r.key: r for r in results("colourblind")}
    assert list(found) == ["red_no_l", "red_no_m", "green_no_m", "women", "carriers", "both"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert [f"{r.expected:.3g}" for r in found.values()] == ["96", "148", "217", "0.4", "15", "0.667"]
