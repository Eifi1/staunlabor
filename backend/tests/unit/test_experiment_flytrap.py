"""The trap that counts to two (the page ``flytrap``): the figures its texts state, the counting against a sum by hand, the leaf against
the least of its energy, the status line's cases, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import flytrap as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flytrap_count as engine
from staunlabor.domain.experiments.flytrap_count import (
    Setup,
    charge,
    closing,
    longest_gap_s,
    natural_bend,
    shuts_s,
    touches_needed,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/flytrap"
#: Two signals "within about 30 s", as Burri et al. (2020) and Suda et al. (2020) have it.
REPORTED_S = 30.0
#: Böhm et al. (2016): "about five APs were required" for the digesting; their time between two touches, s.
DIGEST_SIGNALS, BOEHM_S = "fünf", (15, 20)
#: Brown 1916, as Rahman's abstract (2026) has him: the year and the longest pause, min. Forterre et al. (2005): the filmed leaf's
#: first fifth, s, and its middle three. Ryu et al. (2026): the walls soften in "about one second".
BROWN, FILMED_S, SOFTENS = (1916, 20), (1 / 3, 1 / 10), "etwa einer Sekunde"


def _said(code: str) -> dict:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["flytrap"]


def _beat(gap_s: float, count: int = 8) -> list[float]:
    return [k * gap_s for k in range(count)]


def _energy(x: float, y: float, natural: float, alpha: float) -> float:
    return (x - natural) ** 2 + (y - 1) ** 2 + alpha * (x * y - 1) ** 2


def test_the_page_starts_with_the_typical_leaf() -> None:
    page = Setup()
    assert (page.gap_s, page.bulge_per_m) == (10, 10)
    # 10 1/m is a ball of 10 cm radius; the leaf is 1 cm in size and 1 mm thick.
    assert 100 / page.bulge_per_m == 10
    assert (engine.SIZE_M, engine.THICK_M) == (0.01, 0.001)
    assert engine.stretch(page.bulge_per_m) == pytest.approx(1)


def test_one_touch_does_nothing_and_a_second_in_time_shuts_the_trap() -> None:
    assert shuts_s([0.0]) is None
    assert shuts_s([0.0, 16.0]) == 16.0
    assert shuts_s([0.0, 16.2]) is None
    assert charge([0.0], 0.0) == engine.SIGNAL_UC == 6
    assert engine.THRESHOLD_UC == 10
    # "A little over a third" after 39.7 s, 37 % after 39.71.
    assert round(charge([0.0], 39.71) / 6, 2) == 0.37


def test_the_charge_is_the_sum_of_what_each_signal_left() -> None:
    by_hand = 6 * math.exp(-20 / 39.71) + 6 * math.exp(-5 / 39.71)
    assert charge([0.0, 15.0, 30.0], 20.0) == pytest.approx(by_hand)


def test_a_touch_too_soon_after_a_signal_sets_off_none() -> None:
    assert engine.APART_S == 1.03
    assert engine.signals([0.0, 0.5, 1.0, 1.1, 2.0]) == (0.0, 1.1)
    assert shuts_s([0.0, 0.5]) is None
    assert shuts_s([0.0, 0.5, 1.1]) == 1.1


def test_the_spacings_the_page_names() -> None:
    assert [round(longest_gap_s(count), 1) for count in (2, 3, 4, 5)] == [16.1, 31.1, 34.6, 35.7]
    assert round(engine.hopeless_gap_s(), 1) == 36.4
    assert longest_gap_s(400) == pytest.approx(engine.hopeless_gap_s(), abs=1e-6)


@pytest.mark.parametrize("gap_s", [2.0, 10.0, 16.1, 16.2, 31.0, 31.1, 34.6, 35.0, 36.0, 36.3])
def test_as_many_touches_as_needed_shut_it_and_one_fewer_does_not(gap_s: float) -> None:
    needed = touches_needed(gap_s)
    assert needed is not None
    # The page's clock stops after eight touches, which is enough for every spacing in tenths of a second that shuts at all.
    assert needed <= 8
    assert shuts_s(_beat(gap_s, needed)) == pytest.approx((needed - 1) * gap_s)
    assert shuts_s(_beat(gap_s, needed - 1)) is None


@pytest.mark.parametrize("gap_s", [36.4, 45.0, 60.0])
def test_too_slow_a_beat_never_shuts_it(gap_s: float) -> None:
    assert touches_needed(gap_s) is None
    assert shuts_s(_beat(gap_s, 200)) is None


def test_how_long_one_more_touch_is_enough() -> None:
    assert engine.left_s(6.0) == pytest.approx(longest_gap_s(2))
    assert engine.left_s(4.0) == engine.left_s(0.0) == 0
    held = charge([0.0], 7.0)
    assert shuts_s([0.0, 7.0 + engine.left_s(held) - 0.01]) is not None
    assert shuts_s([0.0, 7.0 + engine.left_s(held) + 0.01]) is None


def test_half_a_minute_of_memory_would_need_a_slower_fading() -> None:
    fades = REPORTED_S / math.log(1.5)
    assert round(fades) == 74
    # "Almost twice as slowly".
    assert 1.8 < fades / engine.FADES_S < 2


@pytest.mark.parametrize("alpha", [0.25, 0.8, 1.0, 2.25])
@pytest.mark.parametrize("bend", [-2.0, -1.2, 0.8, 1.0])
def test_the_leaf_rests_where_its_energy_is_level(alpha: float, bend: float) -> None:
    natural, cross, h = natural_bend(bend, alpha), engine.cross_bend(bend, alpha), 1e-5
    across = _energy(bend + h, cross, natural, alpha) - _energy(bend - h, cross, natural, alpha)
    along = _energy(bend, cross + h, natural, alpha) - _energy(bend, cross - h, natural, alpha)
    assert across / (2 * h) == pytest.approx(0, abs=1e-6)
    assert along / (2 * h) == pytest.approx(0, abs=1e-6)


def test_two_shapes_from_four_fifths_on() -> None:
    assert engine.critical_alpha() == pytest.approx(0.8, abs=1e-4)
    # There the curve is level at Kx = −1/2, Kn = −1: by hand from the closed form.
    assert natural_bend(-0.5, 0.8) == pytest.approx(-1)
    assert (natural_bend(-0.5 + 1e-4, 0.8) - natural_bend(-0.5 - 1e-4, 0.8)) / 2e-4 == pytest.approx(0, abs=1e-6)
    # The bulge at the limit, and the three leaves of the drawing.
    assert round(10 * math.sqrt(engine.critical_alpha()), 1) == 8.9
    assert [closing(Setup(10, bulge)).way for bulge in (7.0, 10.0, 15.0)] == ["smooth", "snap", "stuck"]


@pytest.mark.parametrize(
    ("bulge", "way"),
    [(5.0, "smooth"), (8.9, "smooth"), (9.0, "snap"), (14.0, "snap"), (14.1, "stuck"), (15.0, "stuck")],
)
def test_where_a_leaf_glides_flips_and_sticks(bulge: float, way: str) -> None:
    leaf = closing(Setup(10, bulge))
    assert leaf.way == way
    assert len(leaf.bends) == 1001
    # At rest at the end, within a hundredth.
    assert leaf.bends[-1] == pytest.approx(leaf.bends[-100], abs=0.01)
    assert (leaf.bends[-1] < -0.8) == (way != "stuck")
    # A stuck leaf has settled by the time the page says so.
    if way == "stuck":
        assert leaf.bends[500] == pytest.approx(leaf.bends[-1], abs=0.06)


def test_the_typical_leaf_creeps_and_then_flips() -> None:
    leaf = closing(Setup())
    assert round(leaf.quick_s, 2) == 0.10
    assert round(leaf.slow_s, 2) == 0.22
    # Filmed: a third of a second and a tenth. Slower to begin, quicker in the middle.
    assert leaf.slow_s > 2 * leaf.quick_s
    # Flatter leaves take longer for the middle part.
    assert closing(Setup(10, 7.0)).quick_s > 2 * leaf.quick_s


def test_a_flat_leafs_middle_part_is_not_its_quickest() -> None:
    # So the tile speaks of the middle part: three fifths of the way against the first fifth, shares a second.
    flat, typical = closing(Setup(10, 5.0)), closing(Setup())
    assert 0.6 / flat.quick_s < 0.2 / flat.slow_s
    assert 0.6 / typical.quick_s > 0.2 / typical.slow_s
    assert _said("de-CH")["play"]["quick_tile"] == "Mittlerer Teil"


def test_the_sources_figures_stand_in_the_text() -> None:
    model, sweet, computed = (_said("de-CH")[part] for part in ("model", "sweet", "computed"))
    assert f"von {BROWN[0]} mit Pausen bis zu {BROWN[1]} Minuten" in model["real_count"]
    assert f"etwa {DIGEST_SIGNALS} Signalen" in sweet["on"]
    assert f"{BOEHM_S[0]} bis {BOEHM_S[1]} s, mehrere rund {REPORTED_S:.0f} s" in model["reports"]
    assert SOFTENS in model["real_leaf"]
    leaf = closing(Setup())
    assert leaf.slow_s < FILMED_S[0]
    assert round(leaf.quick_s, 2) == FILMED_S[1]
    assert "gefilmt wurde etwa ein Drittel einer Sekunde" in computed["fit"]


def test_the_leaf_ends_in_a_shape_it_can_rest_in() -> None:
    leaf = closing(Setup())
    # Kn has come to −2 (1 − 3); the rest shape's Kx by halving.
    low, high = -3.0, -1.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if natural_bend(middle, 1.0) < -2 else (low, middle)
    assert leaf.bends[-1] == pytest.approx((low + engine.cross_bend(low, 1.0)) / 2, abs=1e-3)


def test_the_steps_and_numbers_the_text_names() -> None:
    assert round(engine.CLOSING_S / engine.SAMPLE_S) * engine.STEPS == 4000
    assert (engine.TURNS, engine.TURN_RATE) == (3, 0.05)
    assert pytest.approx(1 / 94) == engine.PORE_S
    assert round(engine.BRAKE, 2) == 2.01
    english, german = (json.dumps(_said(code), ensure_ascii=False) for code in ("en", "de-CH"))
    assert "4000 small steps" in english
    assert "4000 kleinen Schritten" in german
    for figure in (
        "16.1 s",
        "36.4 s",
        "39.7 s",
        "74 s",
        "8.9 1/m",
        "14.1 1/m",
        "0.10 s",
        "0.22 s",
        "1.03 s",
    ):
        assert figure in english
        assert figure in german


@pytest.mark.parametrize(
    "change", [{"gap_s": 1.9}, {"gap_s": 61}, {"gap_s": math.nan}, {"bulge_per_m": 4.9}, {"bulge_per_m": 15.1}]
)
def test_what_the_engine_refuses(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="must be"):
        Setup(**change)


def test_one_touch_has_no_spacing() -> None:
    with pytest.raises(ValueError, match="no spacing"):
        longest_gap_s(1)


def test_the_check_cases_hold() -> None:
    checked = {r.key: r for r in results("flytrap")}
    assert list(checked) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert checked["window"].measured == pytest.approx(39.71 * math.log(1.5))
    assert 15 < checked["window"].measured < 20
    assert checked["three"].expected == pytest.approx(31.0587, abs=1e-4)
    assert checked["never"].expected == pytest.approx(36.3859, abs=1e-4)
    assert checked["quick"].measured == pytest.approx(0.1006, abs=1e-4)
