"""Charging without a plug against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the coils of ten
turns, 19 to 40 mm across; the coupling of 0.625 in the middle and 0.103 at 20 mm;
the shares with a capacitor and without; the heat for 5 W; the dead spot at 25.0 mm
and the 66.8 % that arrive again at 30 mm; a held current's half at 9 mm and 2.7 % at
20 mm; 20 mm of table; two round turns against published numbers; the coupling
against Neumann's integral summed over pieces; the best load against its neighbours;
the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import resonant_coupling as engine

pytestmark = pytest.mark.unit

#: "Coupling factors in the range of 0.3 to 0.6 are typical" and "For mass production you may expect values around 100":
#: E. Waffenschmidt and others for the Wireless Power Consortium (2015).
TYPICAL_K = (0.3, 0.6)
MASS_PRODUCED_Q = 100.0

MIDDLE = engine.figures(engine.Setup())
ASIDE = engine.figures(engine.Setup(offset_mm=20.0))


def test_the_coils_are_ten_turns_from_19_to_40_mm_across():
    assert len(engine.RADII) == engine.TURNS == 10
    assert [round(2000 * r, 9) for r in (engine.RADII[0], engine.RADII[-1])] == [19.0, 40.0]
    page = engine.Setup()
    assert (page.gap_mm, page.offset_mm, page.quality, page.tuned) == (4.0, 0.0, 100.0, True)
    # The wire is thinner than the way from turn to turn.
    assert 2 * engine.WIRE_M == 0.001 < engine.RADII[1] - engine.RADII[0]


def test_in_the_middle_96_9_per_cent_arrive_and_at_20_mm_82_4():
    assert f"{MIDDLE.coupling:.3f}" == "0.625" and f"{ASIDE.coupling:.3f}" == "0.103"
    assert f"{100 * MIDDLE.share:.1f}" == "96.9" and f"{100 * ASIDE.share:.1f}" == "82.4"
    assert MIDDLE.share == MIDDLE.middle_share == ASIDE.middle_share
    assert engine.PHONE_W == 5.0
    assert f"{MIDDLE.heat_w:.1f}" == "0.2" and f"{ASIDE.heat_w:.1f}" == "1.1"


def test_the_middle_lies_just_above_the_typical_coupling_and_20_mm_aside_well_below():
    low, high = TYPICAL_K
    assert ASIDE.coupling < low / 2 and high < MIDDLE.coupling < high + 0.03
    assert engine.Setup().quality == MASS_PRODUCED_Q


def test_without_the_capacitor_little_is_lost_in_the_middle_and_much_aside():
    middle = engine.figures(engine.Setup(tuned=False))
    aside = engine.figures(engine.Setup(offset_mm=20.0, tuned=False))
    assert f"{100 * middle.share:.1f}" == "94.3" and f"{100 * aside.share:.1f}" == "34.5"
    assert f"{aside.heat_w:.1f}" == "9.5"
    assert aside.other_share == ASIDE.share and aside.share == ASIDE.other_share


def test_nothing_arrives_at_25_mm_though_the_coils_overlap_and_something_again_at_30():
    assert f"{MIDDLE.null_mm:.1f}" == "25.0" and MIDDLE.null_mm < 40
    spot = engine.figures(engine.Setup(offset_mm=MIDDLE.null_mm))
    assert spot.share < 1e-9 and spot.heat_w is None
    beyond = engine.figures(engine.Setup(offset_mm=30.0))
    assert beyond.coupling < 0 and f"{100 * beyond.share:.1f}" == "66.8"


@pytest.mark.parametrize("gap_mm", [3.0, 10.0, 20.0, 40.0])
def test_the_coupling_changes_its_sign_once_at_the_dead_spot(gap_mm: float):
    spot = engine.figures(engine.Setup(gap_mm=gap_mm)).null_mm
    signs = [engine.coupling(gap_mm / 1000, mm / 1000) > 0 for mm in range(0, 100, 2)]
    assert signs == [mm < spot for mm in range(0, 100, 2)]


def test_a_held_current_leaves_half_the_power_at_9_mm_and_2_7_per_cent_at_20():
    assert 0.45 < engine.figures(engine.Setup(offset_mm=9.0)).held < 0.55
    assert f"{100 * ASIDE.held:.1f}" == "2.7"
    assert MIDDLE.held == 1.0


def test_through_20_mm_of_table_85_9_per_cent_could_arrive():
    assert f"{100 * engine.figures(engine.Setup(gap_mm=20.0)).share:.1f}" == "85.9"


def test_two_coils_of_twice_the_quality_make_up_for_half_the_coupling():
    assert engine.efficiency(0.1, 200.0, True) == pytest.approx(engine.efficiency(0.2, 100.0, True), rel=1e-14)


@pytest.mark.parametrize(
    ("a", "b", "gap", "aside", "nano_h"),
    [
        # Poletkin and Korvink, arXiv:1903.10207, examples 1, 2, 6 and 7.
        (0.25, 0.20, 0.10, 0.0, 248.7874),
        (0.127, 0.0508, 0.1016, 0.0, 18.3811),
        (0.15, 0.15, 0.16, 0.12, 45.3342),
        (0.6096, 0.6096, 0.381, 1.21158, -24.5728),
    ],
)
def test_two_turns_share_what_the_article_prints(a: float, b: float, gap: float, aside: float, nano_h: float):
    assert 1e9 * engine.mutual_h(a, b, gap, aside) == pytest.approx(nano_h, abs=6e-5)
    # Whichever of the two lies below.
    assert engine.mutual_h(b, a, gap, aside) == pytest.approx(engine.mutual_h(a, b, gap, aside), rel=1e-9)


def test_the_flux_through_a_small_circle_is_the_field_on_the_axis_times_its_area():
    a, z, r = 0.02, 0.01, 1e-5
    field = engine.MU_0 * a * a / (2 * (a * a + z * z) ** 1.5)
    assert engine.flux_wb(a, r, z) == pytest.approx(field * math.pi * r * r, rel=1e-6)
    assert engine.flux_wb(a, 0.0, z) == 0.0


def test_the_steps_round_a_turn_are_fine_enough_at_the_least_distance(monkeypatch: pytest.MonkeyPatch):
    coarse = [engine.coupling(0.003, mm / 1000) for mm in (0, 12, 20, 50)]
    monkeypatch.setattr(engine, "STEPS", 256)
    fine = [engine.coupling(0.003, mm / 1000) for mm in (0, 12, 20, 50)]
    assert coarse == pytest.approx(fine, abs=1e-8)


@pytest.mark.parametrize("tuned", [True, False])
def test_no_other_load_gives_a_larger_share(tuned: bool):
    """The circuit solved with complex numbers: 1 A in the charger's coil, both coils' resistance 1."""
    k, quality = ASIDE.coupling, 100.0

    def share(x: float) -> float:
        phone = abs(1j * k * quality / (1 + x + (0 if tuned else 1j * quality))) ** 2
        return phone * x / (1 + phone * (1 + x))

    best = max(share(10 ** (n / 2000)) for n in range(8001))
    assert engine.efficiency(k, quality, tuned) == pytest.approx(best, rel=1e-5)
    assert engine.efficiency(k, quality, tuned) >= best * (1 - 1e-12)


@pytest.mark.parametrize(
    "bad",
    [
        {"gap_mm": 2.9},
        {"gap_mm": 41.0},
        {"gap_mm": math.nan},
        {"offset_mm": -1.0},
        {"offset_mm": 101.0},
        {"quality": 0.0},
        {"quality": math.inf},
    ],
)
def test_refuses_what_lies_outside(bad: dict[str, float]):
    with pytest.raises(ValueError):
        engine.Setup(**bad)


def test_the_checks_hold_and_say_what_their_titles_say():
    by_key = {result.key: result for result in results("wirelesscharge")}
    assert all(result.deviation <= result.tolerance for result in by_key.values())
    said = {"turns": "-24.57", "share": "0.824", "coils": "0.161", "bare": "0.345", "measured": "0.43"}
    assert {key: f"{by_key[key].expected:.{len(text.split('.')[1])}f}" for key, text in said.items()} == said
    # The model lies 8 per cent above the measurement.
    assert f"{by_key['measured'].measured:.2f}" == "0.46"
    assert f"{100 * (by_key['measured'].measured / 0.43 - 1):.0f}" == "8"
    # The measured coils' 5 mm grown to the page's coils.
    assert f"{5 * 40 / 30:.1f}" == "6.7"
