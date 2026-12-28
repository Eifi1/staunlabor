"""The engine of the numbers that nuclei like against the physics its page states.

Every figure in the page's sentences is asserted here: what the last neutron costs in tin-132 (7.35 MeV, 2.40 for an
83rd) and lead-208 (7.37 and 3.94), and how much deeper the price falls at every magic number than elsewhere in the
element; how much better than the drop two nuclei hold together (14.2 and 8.0 MeV; under 1 for tin's 62 to 70); the ladder's rungs (16.7
and 7.1 MeV); how far spin and orbit part a level (0.18, 0.42, 0.78 rungs); the gaps at 28 and 40 (0.36 and 0.33) and
what another flattening would do; the model within 22 % below and 6 % above the measured steps; the wrong gaps without
the coupling in both wells; tin's ten nuclei; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import magicnuclei, results
from staunlabor.domain.experiments import nuclear_shells as engine
from staunlabor.domain.experiments.binding_energy import drop_mev

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
NATURE = replace(PAGE, coupling=1.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/magicnuclei"
#: The magic places the page's five elements reach.
PLACES = (("oxygen", 8), ("calcium", 20), ("calcium", 28), ("zirconium", 50), ("tin", 82), ("lead", 126))
#: Hydrogen's mass excess, keV (AME2020).
HYDROGEN_KEV = 7288.971064


def _over_the_drop(element: str, neutrons: int) -> float:
    """How much better the nucleus holds together than the drop has it, MeV."""
    row = engine.ELEMENTS[element]
    z, a = row.protons, row.protons + neutrons
    parts = z * HYDROGEN_KEV + neutrons * engine.NEUTRON_KEV
    return (parts - row.excess_kev[neutrons - row.first]) / 1000 - a * drop_mev(a, z)


def test_the_page_starts_at_tin_s_82_without_the_coupling():
    f = engine.figures(PAGE)
    assert engine.Setup("tin", 82, 0.0, "flat") == PAGE and f.nucleons == 132
    assert f"{f.last_mev:.2f} {f.next_mev:.2f}" == "7.35 2.40"
    assert f.gap == 0 and not f.closed
    assert f.hits == (2, 8, 20) and f.wrong == (40, 70, 92)


def test_lead_s_126th_costs_7_37_and_the_127th_3_94():
    f = engine.figures(engine.Setup("lead", 126))
    assert f"{f.last_mev:.2f} {f.next_mev:.2f}" == "7.37 3.94"


@pytest.mark.parametrize(("element", "magic"), PLACES)
def test_nowhere_else_near_does_the_price_fall_as_far(element: str, magic: int):
    def falls(n: int) -> float:
        return engine.last_mev(element, n) - engine.last_mev(element, n + 1)

    evens = [n for n in range(engine.fewest(element), engine.most(element) + 1) if n % 2 == 0]
    others = [falls(n) for n in evens if n not in engine.MAGIC and abs(n - magic) <= 8]
    assert falls(magic) > max(others)


def test_every_even_neutron_costs_more_than_the_odd_one_after_it():
    for element in engine.ELEMENTS:
        for n in range(engine.fewest(element), engine.most(element) + 1):
            if n % 2 == 0:
                assert engine.last_mev(element, n) > engine.last_mev(element, n + 1)


def test_tin_132_and_lead_208_hold_better_than_the_drop_has_it():
    assert f"{_over_the_drop('tin', 82):.1f}" == "14.2"
    assert f"{_over_the_drop('lead', 126):.1f}" == "8.0"
    # Between the magic 50 and 82 the drop is good, and towards either it is off again.
    assert all(abs(_over_the_drop("tin", n)) < 1 for n in range(62, 71))
    assert f"{_over_the_drop('tin', 56):.1f}" == "5.2" and _over_the_drop("tin", 76) > 5


def test_the_drop_s_step_is_its_energies_difference():
    f = engine.figures(PAGE)
    assert f.drop_next_mev == pytest.approx(133 * drop_mev(133, 50) - 132 * drop_mev(132, 50), rel=1e-12)
    assert f"{f.drop_next_mev:.2f}" == "3.24"


def test_the_model_s_seven_big_gaps_are_the_magic_numbers():
    f = engine.figures(NATURE)
    assert f.hits == engine.MAGIC == (2, 8, 20, 28, 50, 82, 126) and f.wrong == ()
    assert f.closed and f"{f.gap:.3f} {f.step_mev:.2f} {f.gap_mev:.2f}" == "0.552 8.25 4.55"
    # On the page's slider, in steps of five, they are met from 95 to 105 per cent, and in the round well nowhere.
    met = {
        (well, percent)
        for well in engine.WELLS
        for percent in range(0, 151, 5)
        if engine.closings(engine.levels(percent / 100, well)) == list(engine.MAGIC)
    }
    assert met == {("flat", 95), ("flat", 100), ("flat", 105)}


def test_without_the_coupling_both_wells_give_40_and_70():
    assert engine.closings(engine.levels(0, "round")) == [2, 8, 20, 40, 70, 112]
    assert engine.closings(engine.levels(0, "flat")) == [2, 8, 20, 40, 70, 92]


def test_28_is_just_over_the_bar_and_40_just_under():
    gaps = dict(engine.gaps(engine.levels(1, "flat")))
    assert f"{gaps[28]:.2f} {gaps[40]:.2f}" == "0.36 0.33"
    assert engine.BIG_GAP == 0.35 and engine.KAPPA == 0.06 and engine.MU == 0.4
    assert gaps[28] == min(gaps[n] for n in engine.MAGIC)


def test_with_the_usual_flattening_14_would_beat_126(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(engine, "MU", 0.5)
    gaps = dict(engine.gaps(engine.levels(1, "flat")))
    assert 0 < gaps[14] - gaps[126] < 0.05


def test_spin_and_orbit_part_a_level_by_the_orbit_s_momentum():
    ladder = engine.levels(1, "flat")

    def energy(orbit: int, along: bool) -> float:
        return next(v.energy for v in ladder if v.group == v.orbit == orbit and v.along == along)

    parted = [f"{energy(orbit, False) - energy(orbit, True):.2f}" for orbit in (1, 3, 6)]
    assert parted == ["0.18", "0.42", "0.78"]


def test_the_ladder_has_36_levels_with_every_place_once():
    ladder = engine.levels(0.7, "flat")
    assert len(ladder) == 36
    # The oscillator's (k + 1)(k + 2)(k + 3)/3 for eight groups.
    assert sum(level.places for level in ladder) == 8 * 9 * 10 // 3 == 240
    assert [v.energy for v in ladder] == sorted(v.energy for v in ladder)
    # The coupling parts a pair but leaves its middle, weighed by the places, where it was.
    still = engine.levels(0, "flat")
    for ladder_ in (ladder, still):
        assert math.fsum(v.places * v.energy for v in ladder_) == pytest.approx(
            math.fsum(v.places * (v.group + 1.5) for v in still), rel=1e-12
        )


def test_a_rung_is_16_7_mev_in_oxygen_and_7_1_in_lead():
    assert f"{engine.figures(engine.Setup('oxygen', 8)).step_mev:.1f}" == "16.7"
    assert f"{engine.figures(engine.Setup('lead', 126)).step_mev:.1f}" == "7.1"


def test_the_model_is_22_per_cent_under_to_6_over_the_measured_steps():
    shares = []
    for element, neutrons in PLACES:
        f = engine.figures(engine.Setup(element, neutrons, 1.0))
        shares.append(100 * (f.gap_mev / (f.last_mev - f.next_mev) - 1))
    assert round(min(shares)) == -22 and round(max(shares)) == 6
    tin = engine.figures(NATURE)
    assert f"{tin.gap_mev:.1f} {tin.last_mev - tin.next_mev:.1f}" == "4.6 5.0"


def test_tin_s_ten_nuclei_have_62_to_74_neutrons():
    quote = next(s.quote for case in magicnuclei.CASES for s in case.sources if "stable isotopes" in s.quote)
    listed = quote.split("Their mass numbers are ")[1].split(". ")[0].replace("and ", "").split(", ")
    neutrons = [int(a) - 50 for a in listed]
    assert len(neutrons) == 10 and (neutrons[0], neutrons[-1]) == (62, 74)


def test_a_full_level_without_a_big_gap_is_not_a_closed_group():
    # Calcium's 32 fill a level with a small step above it; at tin's 81 a place is left on the level.
    f = engine.figures(engine.Setup("calcium", 32, 1.0))
    assert 0.05 < f.gap < engine.BIG_GAP and not f.closed
    assert engine.figures(engine.Setup("tin", 81, 1.0)).gap == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"element": "iron"}, "no such element"),
        ({"neutrons": 54}, "55 to 84"),
        ({"neutrons": 85}, "55 to 84"),
        ({"neutrons": 70.0}, "55 to 84"),
        ({"neutrons": True}, "55 to 84"),
        ({"coupling": -0.1}, "0 to 1.5"),
        ({"coupling": 1.6}, "0 to 1.5"),
        ({"coupling": math.nan}, "0 to 1.5"),
        ({"well": "square"}, "round or flat"),
    ],
)
def test_it_refuses_what_it_does_not_know(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_functions_refuse_too():
    with pytest.raises(ValueError, match=r"0 to 1\.5"):
        engine.levels(2, "flat")
    with pytest.raises(ValueError, match="round or flat"):
        engine.levels(1, "square")
    with pytest.raises(ValueError, match="no such element"):
        engine.last_mev("iron", 30)
    with pytest.raises(ValueError, match="no mass"):
        engine.last_mev("tin", 86)


def test_the_checks_hold_with_the_figures_their_words_give():
    checked = {r.key: r for r in results("magicnuclei")}
    assert list(checked) == ["oscillator", "magic", "twentyeight", "tin", "lead", "gap"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert [key for key, r in checked.items() if r.derived] == ["twentyeight", "gap"]
    assert checked["oscillator"].measured == 70 and checked["magic"].measured == 126
    assert f"{checked['twentyeight'].measured:.2f}" == "0.36"
    assert f"{checked['tin'].measured:.2f} {checked['lead'].measured:.2f}" == "7.35 3.94"
    assert f"{checked['gap'].measured:.2f} {checked['gap'].expected:.4f}" == "4.55 4.9546"


@pytest.mark.parametrize("language", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_give_these_figures_in_every_language(language: str):
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8")
    words = json.loads(text)["experiments"]["magicnuclei"]
    point = "." if language in ("de-CH", "en", "zh") else ","
    for key, figures in {
        "numbers": ("7.35", "2.40", "7.37", "3.94"),
        "drop": ("14.2", "8.0", "62", "70", "50", "82"),
        "spin_numbers": ("0.18", "0.42", "0.78"),
        "step": ("16.7", "7.1"),
        "compared": ("4.6", "5.0", "22", "6"),
        "chosen": ("0.06", "0.4", "0.5", "0.35", "0.36", "0.33"),
    }.items():
        assert all(figure.replace(".", point) in words["model"][key] for figure in figures), key
    assert "36" in words["computed"]["closed"] and "62" in words["at"]["tin"] and "74" in words["at"]["tin"]
