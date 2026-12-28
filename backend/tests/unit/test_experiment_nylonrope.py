"""The thread from two liquids: the engine against the numbers its page states and against what others measured.

Every figure in the page's sentences is asserted here: how much thread the school experiment's two portions give, how
long pulling it takes, what is left over and what soda in the water changes; the patent's thread; the strengths
measured, drawn and undrawn; how far the chains turn; the refusals; the check cases.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import nylon_drawing as n
from staunlabor.domain.experiments import nylonrope_figures as figures
from staunlabor.domain.experiments.nylon_drawing import Setup, strength_mpa

pytestmark = pytest.mark.unit

#: RSC, "Making nylon": grams in 50 cm³ of each liquid, cm³ taken of each, and "about half a metre per second".
RSC_ACID_G, RSC_AMINE_G, RSC_CM3, RSC_TAKEN_CM3, RSC_M_S = 1.5, 2.2, 50, 5, 0.5
#: US 2,708,617, example 3: yards a minute from an open interface. US 2,130,523, example X: kg/mm² of a melt-spun thread.
PATENT_YARDS_MIN, MELT_SPUN_KG_MM2 = 20, 33
#: Wikipedia, "Sebacoyl chloride", "Hydrogen chloride", g/mol.
LISTED_G_MOL = (239.14, 36.46)
#: Nagano and Uosumi, table 1: crystals, %, in the undrawn thread, the only one not heat-treated, and fourfold at 180 and 200 °C.
CRYSTALS_PCT = (20.0, 41.1, 48.5)
ATOMS = {"C": 12.011, "H": 1.008, "N": 14.007, "O": 15.999, "Cl": 35.45}


def _mass(**atoms: int) -> float:
    return sum(ATOMS[a] * k for a, k in atoms.items())


def test_the_molar_masses_are_their_atoms():
    amine = _mass(C=6, H=16, N=2)
    hcl = _mass(H=1, Cl=1)
    assert pytest.approx(amine) == n.AMINE_G
    assert pytest.approx(hcl) == n.HCL_G
    for kind, carbons in (("six_ten", 10), ("six_six", 6)):
        acid, link, _ = n.KINDS[kind]
        assert acid == pytest.approx(_mass(C=carbons, H=2 * carbons - 4, Cl=2, O=2))
        assert link == pytest.approx(acid + amine - 2 * hcl)
    assert (round(n.KINDS["six_ten"][0], 2), round(n.HCL_G, 2)) == LISTED_G_MOL


def test_the_school_experiment_gives_nearly_eighteen_metres_in_35_seconds():
    page = Setup()
    assert page.acid_g == pytest.approx(RSC_ACID_G * RSC_TAKEN_CM3 / RSC_CM3)
    assert page.amine_g == pytest.approx(RSC_AMINE_G * RSC_TAKEN_CM3 / RSC_CM3)
    assert page.speed_m_s == RSC_M_S
    f = figures(page)
    assert (round(f.length_m, 1), round(f.time_s), round(f.thread_g, 2)) == (17.7, 35, 0.18)
    assert (f.ends, round(f.left_g, 2), round(f.hcl_mg)) == ("acid", 0.07, 46)
    assert round(f.thickness_mm, 2) == 0.11
    # Three molecules of diamine for each of acid chloride, where two are used up.
    assert f.amine_mmol + 2 * figures(page, 0).acid_mmol == pytest.approx(figures(page, 0).amine_mmol)
    assert round(figures(page, 0).amine_mmol / figures(page, 0).acid_mmol, 1) == 3.0


def test_with_too_little_diamine_soda_makes_the_thread_longer():
    short, long = figures(Setup(amine_g=0.1)), figures(Setup(amine_g=0.1, taker="soda"))
    assert (short.ends, round(short.length_m, 1)) == ("amine", 12.2)
    assert (long.ends, round(long.length_m, 1)) == ("acid", 17.7)


def test_what_goes_in_comes_out_again():
    for kind, taker, acid, amine in itertools.product(n.KINDS, n.TAKERS, n.ACID, n.AMINE):
        setup = Setup(kind=kind, taker=taker, acid_g=acid, amine_g=amine)
        f = figures(setup)
        # The acid that the diamine took up stays with it in the water.
        links = f.hcl_mg / (2 * n.HCL_G)
        used = links * (n.KINDS[kind][0] + n.AMINE_G) / 1000
        assert used == pytest.approx(f.thread_g + f.hcl_mg / 1000)
        assert min(f.acid_mmol, f.amine_mmol) == pytest.approx(0, abs=1e-12)
        start = figures(setup, 0)
        assert start.acid_mmol - f.acid_mmol == pytest.approx(links)
        assert start.amine_mmol - f.amine_mmol == pytest.approx(n.TAKERS[taker] * links)


def test_both_run_out_together_where_they_are_weighed_so():
    acid, _, _ = n.KINDS["six_ten"]
    f = figures(Setup(acid_g=0.2, amine_g=2 * 0.2 / acid * n.AMINE_G))
    assert f.ends == "both"
    assert f.left_g < n.LEAST_LEFT_G


def test_a_share_of_the_thread_uses_a_share_of_the_liquids():
    none, half, whole = (figures(Setup(), share) for share in (0, 0.5, 1))
    assert (none.pulled_m, half.pulled_m) == (0, whole.length_m / 2)
    assert half.acid_mmol == pytest.approx(none.acid_mmol / 2)
    assert none.length_m == half.length_m == whole.length_m


def test_the_patent_s_thread_reaches_about_four_fifths_of_the_most_its_liquid_could_give():
    f = figures(Setup(kind="six_six", acid_g=0.1, amine_g=2.0, fineness_mg_m=0.333, speed_m_s=0.508))
    assert round(f.length_m) == 371
    assert round(10 * 100 * 0.3048) == 305
    assert round(100 * 304.8 / f.length_m) == 82
    assert round(1000 / 9000 * 3, 3) == 0.333
    # "About 0.1 gram of solution per minute": that rounding alone moves the share between 75 and 91 %.
    reached = [
        round(100 * 304.8 / figures(Setup(kind="six_six", acid_g=g, amine_g=2.0, fineness_mg_m=0.333)).length_m)
        for g in (0.09, 0.11)
    ]
    assert reached == [91, 75]
    # From an open skin it was drawn off at 0.3 m/s.
    assert round(PATENT_YARDS_MIN * 0.9144 / 60, 1) == 0.3


def test_drawn_fourfold_the_thread_is_five_times_as_strong_and_carries_a_quarter_more():
    undrawn, drawn = figures(Setup()), figures(Setup(stretch=4.0))
    assert (round(undrawn.strength_mpa), round(drawn.strength_mpa)) == (29, 148)
    assert round(drawn.strength_mpa / undrawn.strength_mpa) == 5
    assert drawn.section_mm2 == pytest.approx(undrawn.section_mm2 / 4)
    assert drawn.thickness_mm == pytest.approx(undrawn.thickness_mm / 2)
    assert (round(undrawn.load_g), round(drawn.load_g)) == (27, 35)
    assert 1.25 < drawn.load_g / undrawn.load_g < 1.3
    assert round(drawn.drawn_m, 1) == 70.9
    assert drawn.drawn_m * drawn.section_mm2 == pytest.approx(undrawn.drawn_m * undrawn.section_mm2)


def test_the_line_runs_through_the_measured_means():
    # σ = 29 + 40·(λ − 1), as the page writes it.
    assert (round(strength_mpa(1.0)), round(strength_mpa(2.0) - strength_mpa(1.0))) == (29, 40)
    for stretch, values in n.MEASURED:
        mean = n.KG_MM2 * sum(values) / len(values)
        assert strength_mpa(stretch) == pytest.approx(mean, abs=4)
    # Single measurements lie up to 22 MPa from it.
    off = [abs(n.KG_MM2 * v - strength_mpa(x)) for x, values in n.MEASURED for v in values]
    assert round(max(off)) == 22
    assert sum(len(values) for _, values in n.MEASURED) == 25
    # A thread spun from the melt was far stronger.
    assert round(MELT_SPUN_KG_MM2 * n.KG_MM2, -1) == 320
    assert MELT_SPUN_KG_MM2 * n.KG_MM2 / strength_mpa(4.0) > 2


def test_the_stretched_threads_were_heated_and_held_more_crystals_too():
    # So the measurements do not tell apart what the stretching alone does.
    undrawn, *fourfold = CRYSTALS_PCT
    assert all(share > 2 * undrawn for share in fourfold)


def test_nylon_66_has_no_measured_strength_here():
    f = figures(Setup(kind="six_six", stretch=3.0))
    assert f.strength_mpa is None
    assert f.load_g is None


def test_the_chains_turn_towards_the_thread():
    aligned = [figures(Setup(stretch=x)).aligned for x in (1.0, 1.0001, 1.5, 2.0, 3.0, 4.0)]
    assert aligned[0] == 0
    assert aligned == sorted(aligned)
    assert [round(100 * a) for a in aligned[2:]] == [26, 43, 64, 75]
    # The series near 1 joins the formula.
    assert aligned[1] == pytest.approx(0.6 * 1e-4, rel=1e-3)
    tilts = figures(Setup(stretch=4.0)).tilts_deg
    start = figures(Setup()).tilts_deg
    assert all(a < b for a, b in zip(tilts, start, strict=True))
    # Half of the pieces lie more than 60 degrees from the thread at first, and within 12 degrees in the end.
    assert sorted(start)[n.PIECES // 2] > 60
    assert sorted(tilts)[n.PIECES // 2 - 1] < 12
    for stretch in (1.0, 2.0, 4.0):
        f = figures(Setup(stretch=stretch))
        mean = sum(math.cos(math.radians(a)) ** 2 for a in f.tilts_deg) / n.PIECES
        assert (3 * mean - 1) / 2 == pytest.approx(f.aligned, abs=0.01)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"kind": "silk"}, "six_ten, six_six"),
        ({"taker": "vinegar"}, "amine, soda"),
        ({"acid_g": 0.0}, "0.05 to 1.5"),
        ({"amine_g": 3.0}, "0.05 to 2.5"),
        ({"fineness_mg_m": 0.1}, "0.2 to 50"),
        ({"speed_m_s": math.nan}, "0.1 to 1"),
        ({"stretch": 4.1}, "1 to 4"),
    ],
)
def test_the_engine_refuses_what_it_cannot_answer(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        Setup(**change)


def test_the_engine_refuses_a_share_beyond_the_thread():
    with pytest.raises(ValueError, match="0 to 1"):
        figures(Setup(), 1.1)


def test_every_check_case_holds():
    held = {r.key: r for r in results("nylonrope")}
    assert set(held) == {"spun", "undrawn", "drawn", "weighed", "turned", "carries"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = " ".join(f"{held[k].expected:.1f}" for k in ("spun", "undrawn", "drawn", "weighed", "turned", "carries"))
    assert shown == "304.8 27.5 146.1 45.7 74.6 35.0"
