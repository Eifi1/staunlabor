"""Why bones show in an X-ray (the page ``xrayvision``): the figures its texts state, bone and flesh put together from their atoms against
NIST's tables for the whole tissues, what calcium does beside as much oxygen, the grain of counted rays, and the refusals.
"""

from __future__ import annotations

import json
import math
from dataclasses import asdict, replace
from pathlib import Path
from statistics import fmean

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import xray_contrast as engine
from staunlabor.domain.experiments import xray_tube
from staunlabor.domain.experiments.xray_contrast import Setup, figures, missing, per_g, picture

pytestmark = pytest.mark.unit

PAGE = Setup()
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"


def said(code: str) -> dict:
    return json.loads((LOCALES / f"exhibits/xrayvision/{code}.json").read_text(encoding="utf8"))["experiments"]


def test_the_page_starts_with_rays_of_40_kev_through_5_cm() -> None:
    assert asdict(PAGE) == {"energy_kev": 40.0, "limb_cm": 5.0, "rays": 300, "seed": 1895}
    assert engine.BONE_CM == 1.0


@pytest.mark.parametrize("tissue", ["bone", "flesh"])
def test_the_atoms_add_up_to_nists_whole_tissues(tissue: str) -> None:
    """``xray_tube`` has NIST's rows for the whole tissues, an evaluation of its own."""
    mixture, density = {"bone": (engine.BONE, engine.BONE_G_CM3), "flesh": (engine.FLESH, engine.FLESH_G_CM3)}[tissue]
    assert sum(mixture.values()) == pytest.approx(1, abs=1e-9)
    assert xray_tube.DENSITY[tissue] == density
    rows = dict(zip(xray_tube.ROWS_KEV, xray_tube.PER_G[tissue], strict=True))
    for kev in engine.ROWS_KEV:
        assert sum(per_g(mixture, kev)) == pytest.approx(rows[kev], rel=6e-4)


def test_a_calcium_atom_swallows_57_times_as_many_rays_as_an_oxygen_atom() -> None:
    f = figures(replace(PAGE, energy_kev=30.0))
    assert f"{f.atom_ratio:.0f}" == "57" and f"{f.power:.1f}" == "4.4"
    assert engine.CALCIUM[0] - engine.OXYGEN[0] == 12
    # XCOM's rows at 30 keV by hand, a gram's cross section times the atom's weight.
    assert f.atom_ratio == pytest.approx(3.729 * 40.078 / (0.1641 * 15.999), rel=1e-12)
    thrown = 0.3498 * 40.078 / (0.21377 * 15.999)
    assert f"{thrown:.1f}" == "4.1"
    # "Between 4 and 5" holds at every energy of the page.
    assert all(4 < figures(replace(PAGE, energy_kev=float(kev))).power < 5 for kev in range(15, 151))


def test_calcium_is_22_5_per_cent_of_bone_and_stops_62_per_cent_of_its_rays() -> None:
    calcium, phosphorus, oxygen, rest = figures(PAGE).parts
    assert (calcium.name, calcium.weight, f"{100 * calcium.stopped:.0f}") == ("Ca", 0.225, "62")
    assert (phosphorus.name, oxygen.name, rest.name) == ("P", "O", "rest")
    assert sum(p.weight for p in figures(PAGE).parts) == pytest.approx(1, abs=1e-12)
    assert sum(p.stopped for p in figures(PAGE).parts) == pytest.approx(1, abs=1e-12)
    # The others are mostly carbon, nitrogen and hydrogen.
    assert engine.BONE["C"] + engine.BONE["N"] + engine.BONE["H"] > 0.95 * rest.weight


def test_behind_the_bone_63_per_cent_are_missing_and_27_without_calcium() -> None:
    told = {30.0: ("88", "43"), 40.0: ("63", "27"), 100.0: ("16", "12")}
    for kev, shares in told.items():
        assert tuple(f"{100 * share:.0f}" for share in missing(kev)) == shares
    # The remainder without calcium: density alone gives most of it, phosphorus the rest.
    bone, flesh = sum(per_g(engine.SWAPPED, 40.0)) * 1.92, sum(per_g(engine.FLESH, 40.0)) * 1.06
    dense = 1 - math.exp(-flesh * (1.92 / 1.06 - 1))
    without = {n: w for n, w in engine.SWAPPED.items() if n != "P"} | {"O": engine.SWAPPED["O"] + engine.BONE["P"]}
    no_phosphorus = 1 - math.exp(flesh - 1.92 * sum(per_g(without, 40.0)))
    assert no_phosphorus < 1 - math.exp(flesh - bone) and 0 < dense < 1 - math.exp(flesh - bone)
    # The left bone fades more than the right one from 40 to 100 keV, and the limb's thickness cancels.
    (left, right), (left_hard, right_hard) = missing(40.0), missing(100.0)
    assert left - left_hard > right - right_hard > 0
    assert figures(replace(PAGE, limb_cm=25.0)).missing == figures(PAGE).missing


def test_at_150_kev_a_gram_of_flesh_stops_a_trace_more_than_a_gram_of_bone() -> None:
    def ratio(kev: float) -> float:
        return sum(per_g(engine.FLESH, kev)) / sum(per_g(engine.BONE, kev))

    assert 1 < ratio(150.0) < 1.01 and ratio(100.0) < 1
    # Hard rays are mostly thrown aside, in both.
    hard = figures(replace(PAGE, energy_kev=100.0))
    assert hard.bone_swallowed < 0.15 and hard.flesh_swallowed < 0.02
    # Soft rays: calcium swallows far more than the atoms of flesh, by the gram too.
    assert engine.SWALLOWED["Ca"][2] > 15 * per_g(engine.FLESH, 30.0)[0]


def test_the_grain_and_the_clearest_energy() -> None:
    f = figures(PAGE)
    assert (f"{f.beside:.0f}", f"{f.behind:.0f}") == ("72", "27")
    assert (f"{f.clarity:.1f}", f"{f.clarity_swapped:.1f}") == ("4.6", "1.7")
    assert [figures(replace(PAGE, limb_cm=cm)).best_kev for cm in (5.0, 20.0)] == [32.0, 45.0]
    # Really the clearest, and for any number of rays.
    for rays in (10, 100_000):
        s = replace(PAGE, rays=rays)
        clear = {kev: figures(replace(s, energy_kev=float(kev))).clarity for kev in range(15, 151)}
        assert max(clear, key=clear.__getitem__) == figures(s).best_kev
    # Four times the rays: twice as far from the grain.
    assert figures(replace(PAGE, rays=1200)).clarity == pytest.approx(2 * f.clarity, rel=1e-12)
    # Very soft rays hardly get through the flesh.
    assert figures(replace(PAGE, energy_kev=15.0)).beside < 0.001 * PAGE.rays


def test_the_film_counts_as_many_rays_as_reckoned_and_scatters_by_the_root() -> None:
    for s in (PAGE, replace(PAGE, rays=60, seed=3)):
        shown = figures(s)
        film = picture(s, shown)
        assert len(film) == engine.ROWS * engine.COLS
        middle = range(engine.KNOB_ROWS, engine.ROWS - engine.KNOB_ROWS)
        for mean, at in ((shown.behind, engine.MIDDLES[0]), (shown.behind_swapped, engine.MIDDLES[1])):
            cols = range(at - engine.HALF, at + engine.HALF + 1)
            counts = [film[row * engine.COLS + col] for row in middle for col in cols]
            spread = math.sqrt(mean / len(counts))
            assert abs(fmean(counts) - mean) < 4 * spread
            assert fmean((c - mean) ** 2 for c in counts) == pytest.approx(mean, rel=0.4)
        # The edges are open air: every ray arrives.
        air = [film[row * engine.COLS] for row in range(engine.ROWS)]
        assert abs(fmean(air) - s.rays) < 4 * math.sqrt(s.rays / len(air))
        assert picture(s, shown) == film != picture(replace(s, seed=s.seed + 1), shown)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"energy_kev": 14.9}, "energy_kev must be 15 to 150"),
        ({"energy_kev": math.nan}, "energy_kev must be 15 to 150"),
        ({"limb_cm": 25.1}, "limb_cm must be 2 to 25"),
        ({"rays": 9}, "rays must be 10 to 100000"),
        ({"rays": 10.5}, "whole numbers"),
        ({"seed": -1}, "seed must be 0"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_every_check_holds_and_reads_as_its_words_say() -> None:
    held = {r.key: r for r in results("xrayvision")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    shown = {key: f"{r.measured:.4f}" for key, r in held.items()}
    assert shown == {
        "bone": "0.4537",
        "power": "4.4110",
        "crossing": "0.5023",
        "missing": "0.8839",
        "swapped": "0.2694",
        "grain": "4.5683",
    }
    f = figures(PAGE)
    assert (f"{f.beside:.1f}", f"{f.behind:.1f}") == ("72.2", "26.7")
    assert (f"{f.beside - f.behind:.1f}", f"{f.beside + f.behind:.1f}") == ("45.4", "98.9")
    assert f"{0.6655 - 0.225 * (1.830 - 0.2585):.4f}" == "0.3119"
    # Half a keV about 26 moves the share by about 3 per cent.
    near = [figures(replace(PAGE, energy_kev=kev)).flesh_swallowed for kev in (25.5, 26.0, 26.5)]
    assert all(0.02 < abs(share / near[1] - 1) < 0.035 for share in (near[0], near[2]))


def test_against_compton_scattering_alone_the_balance_lies_between_28_and_29_kev() -> None:
    # XCOM's incoherent scattering of the same soft tissue at 20 and 30 keV, summed over its atoms, cm²/g.
    at_20, at_30 = 0.17589, 0.18140

    def more_swallowed(kev: float) -> float:
        compton = at_20 * (at_30 / at_20) ** (math.log(kev / 20) / math.log(30 / 20))
        return per_g(engine.FLESH, kev)[0] / compton

    assert more_swallowed(28.0) > 1 > more_swallowed(29.0)


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = said(code)
    page, cases = words["xrayvision"], words["checks"]["cases"]["xrayvision"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{code}: {number}"

    has(page["model"]["power_numbers"], "20", "8", "30", "57", "4.4", "4.1")
    has(page["model"]["mixture_numbers"], "22.5", "40", "62", "1.92", "1.06")
    has(page["model"]["missing_numbers"], "40", "63", "27")
    has(page["model"]["grain_numbers"], "300", "72", "27", "4.6", "1.7")
    has(page["sweet"]["hard"], "30", "88", "43", "100", "16", "12", "150")
    has(page["sweet"]["between"], "5", "32", "20", "45")
    has(cases["bone"]["title"], "45.4")
    has(cases["missing"]["title"], "88.4")
    has(cases["swapped"]["title"], "26.9")
    has(cases["grain"]["step"], "72.2", "26.7", "45.4", "98.9")
    card = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["exhibits"]["xrayvision"]
    has(card["summary"], "30", "57")
