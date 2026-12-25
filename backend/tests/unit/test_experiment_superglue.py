"""Glue needs closeness: every figure the page's prose states, and the model against its own limits.

The words themselves are read here too: the numbers asserted below stand in the seven catalogues.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glue_contact as engine
from staunlabor.domain.experiments.glue_contact import Joint, figures, pull_pa

pytestmark = pytest.mark.unit

PAGE = Joint()
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/superglue"
WITH_COMMA = ("es", "fr", "it", "hu")
#: The pull well-wrung gauge blocks may withstand (Wikipedia, "Gauge block"), N, on faces of 35 by 9 mm.
GAUGE_BLOCK_N, GAUGE_BLOCK_M2 = 300.0, 35e-3 * 9e-3


def test_the_page_starts_with_a_bare_gap_of_a_micrometre_and_100_g_and_the_cube_falls():
    assert Joint("none", 1000.0, 0.1) == PAGE
    f = figures(PAGE)
    assert not f.holds and f"{f.weight_n:.3f}" == "1.005"
    # 10 nN, the weight of a millionth of a gram.
    assert f"{f.held_n * 1e9:.0f}" == "10" and f"{f.carries_kg * 1e9:.1f}" == "1.0"


def test_bare_glass_holds_35_kg_at_a_nanometre_and_hardly_anything_at_ten():
    near = figures(replace(PAGE, gap_nm=1.0))
    assert f"{near.held_n:.0f}" == "339" and f"{near.carries_kg:.0f}" == "35"
    assert f"{figures(replace(PAGE, gap_nm=10.0)).held_n:.2f}" == "0.26"


def test_100_g_hang_from_bare_glass_up_to_6_6_nm():
    widest = figures(PAGE).bare_nm
    assert widest is not None and f"{widest:.1f}" == "6.6" and f"{widest:.2f}" == "6.58"
    assert figures(replace(PAGE, gap_nm=widest)).holds
    assert not figures(replace(PAGE, gap_nm=widest * 1.001)).holds


def test_the_bare_pull_runs_from_the_cube_law_into_the_fourth_power():
    bend_nm = 6 * math.pi * engine.RETARDED_J_M / engine.HAMAKER_J * 1e9
    assert f"{bend_nm:.0f}" == "30"
    # Twice as far: an eighth in the near limit, a sixteenth in the far one.
    assert pull_pa("none", 0.002) / pull_pa("none", 0.001) == pytest.approx(1 / 8, rel=1e-3)
    assert pull_pa("none", 2e5) / pull_pa("none", 1e5) == pytest.approx(1 / 16, rel=1e-3)
    pulls = [pull_pa("none", 10 ** (k / 20)) for k in range(107)]
    assert pulls == sorted(pulls, reverse=True)


def test_water_holds_a_kilogram_under_1_4_um_and_less_over_wider_gaps():
    limit_nm = 2 * engine.WATER_N_M / engine.AIR_PA * 1e9
    assert f"{limit_nm / 1000:.1f}" == "1.4"
    f = figures(Joint("water", 1000.0))
    assert f"{f.held_n:.0f}" == "10" and f"{f.carries_kg:.0f}" == "1"
    assert figures(Joint("water", 1.0)).held_n == f.held_n
    assert figures(Joint("water", 20_000.0)).held_n == pytest.approx(0.728, rel=1e-9)


def test_gauge_blocks_hold_more_than_the_model_credits_to_a_film():
    assert GAUGE_BLOCK_N > 5 * engine.AIR_PA * GAUGE_BLOCK_M2


def test_superglue_carries_122_kg_whatever_the_gap_up_to_0_2_mm():
    assert engine.GLUE_PA == 12 * 1e6 and engine.GAP_NM[1] == 0.2 * 1e6
    held = {figures(Joint("glue", gap)).held_n for gap in (1.0, 1000.0, 200_000.0)}
    assert len(held) == 1
    f = figures(Joint("glue", 1000.0, 122.0))
    assert f.holds and f"{f.carries_kg:.0f}" == "122" and f.widest_nm == engine.GAP_NM[1]
    # The most the maker calls typical is 0.008 inch.
    assert abs(0.008 * 25.4 - 0.2) < 0.005


def test_a_load_too_heavy_hangs_at_no_gap():
    assert figures(Joint("none", 1.0, 35.0)).widest_nm is None
    assert figures(Joint("water", 1.0, 2.0)).widest_nm is None
    assert figures(Joint("glue", 1.0, 150.0)).widest_nm is None
    assert not figures(Joint("glue", 1.0, 150.0)).holds


def test_the_widest_gap_is_where_the_pull_is_the_weight():
    for filler, load in (("none", 0.001), ("none", 30.0), ("water", 0.01), ("water", 1.0)):
        f = figures(Joint(filler, 1.0, load))
        assert f.widest_nm is not None
        assert pull_pa(filler, f.widest_nm) * engine.FACE_M2 == pytest.approx(f.weight_n, rel=1e-12)


def test_the_cube_weighs_2_53_g():
    assert f"{engine.CUBE_KG * 1000:.2f}" == "2.53"
    # A square of 1 cm.
    assert math.isclose(engine.FACE_M2, 0.01**2)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"filler": "honey"}, "nothing, water or glue"),
        ({"gap_nm": 0.9}, "1 to 200 000 nm"),
        ({"gap_nm": math.nan}, "1 to 200 000 nm"),
        ({"load_kg": 0.0}, "0.001 to 200 kg"),
        ({"load_kg": 201.0}, "0.001 to 200 kg"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(wrong, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **wrong)


def test_every_check_holds_and_shows_the_figures_its_words_state():
    found = {row.key: row for row in results("superglue")}
    shown = {
        "film": ("1.46", "1.40", 2),
        "near": ("339", "350", 0),
        "far": ("0.64", "0.70", 2),
        "bare": ("6.58", "6.58", 2),
        "glue": ("122.4", "122.4", 1),
    }
    assert set(found) == set(shown)
    for key, (measured, expected, digits) in shown.items():
        row = found[key]
        assert row.deviation <= row.tolerance, key
        assert (f"{row.measured:.{digits}f}", f"{row.expected:.{digits}f}") == (measured, expected)
    # The film's source writes 110 N; its own figures multiplied out make 114.
    assert f"{math.pi * 0.05**2 * 72.7e-3 * 199_980:.0f}" == "114"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_prose_states_the_asserted_figures(code):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["superglue"]
    figures_in = {
        ("model", "bare_numbers"): ("339 N", "35 kg", "0.26 N", "10 nN", "100 g", "6.6 nm"),
        ("model", "water_numbers"): ("1.4 µm", "10 N", "1 kg", "300 N"),
        ("model", "glue_numbers"): ("12 N/mm²", "122 kg", "0.2 mm"),
        ("computed", "numbers"): ("6.6 · 10⁻²⁰ J", "1.05 · 10⁻²⁸ J·m", "1971", "350 nm", "30 nm"),
        ("computed", "left_out"): ("0.025 mm",),
        ("sweet", "hard"): ("0.2 mm",),
        ("play", "load_hint"): ("2.53 g",),
    }
    for (part, key), numbers in figures_in.items():
        for number in numbers:
            shown = number.replace(".", ",") if code in WITH_COMMA else number
            assert shown in page[part][key], (part, key, shown)
