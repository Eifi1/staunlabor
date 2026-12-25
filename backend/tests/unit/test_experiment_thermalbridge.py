"""The insulated wall's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: the 44.9 W of a storey with a concrete slab through it and
the 21.6 without, what ten centimetres more wool and what a closed gap save, forty centimetres of wool with the slab as good
as ten without, the steel plate's 0.4 % of the face, the cold place inside, the first and the later centimetres of wool; the
grid held to the second test case of ISO 10211 and to itself (as much heat out as in); the refusals; the checks' words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import thermalbridge_figures
from staunlabor.domain.experiments import wall_insulation as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

#: The page's words, English.
SAID = words_of("en")["experiments"]["thermalbridge"]
#: ISO 10211, test case 2 (as SimScale and QuickField print it, read on 2026-12-25): °C at the points A to I, W/m.
ISO_POINTS = {"A": 7.1, "B": 0.8, "C": 7.9, "D": 6.3, "E": 0.8, "F": 16.4, "G": 16.3, "H": 16.8, "I": 18.3}
ISO_HEAT = 9.5
#: The Austrian mould guide (2019): "Für Schimmelwachstum genügt eine relative Luftfeuchte von 70–80 % an der Oberfläche
#: des Materials, wenn diese über längere Zeit einwirkt."
MOULD_FROM_TO = (70, 80)

SLAB = engine.Wall()
PLAIN = engine.Wall(bridge="none")
STEEL = engine.Wall(bridge="steel", width_cm=1.0)
WOOD = engine.Wall(bridge="wood", width_cm=6.0)


def of(wall: engine.Wall) -> engine.WallFigures:
    return thermalbridge_figures(wall, engine.field(wall))


def test_the_slab_doubles_the_loss_and_closing_the_gap_saves_more_than_wool():
    f = of(SLAB)
    assert (f"{f.heat_w:.1f}", f"{f.closed_w:.1f}") == ("44.9", "21.6")
    assert (f"{f.closing_saves_w:.1f}", f"{f.wool_saves_w:.1f}") == ("23.2", "12.9")
    assert f.face_share == pytest.approx(8) and f"{f.heat_share:.0f}" == "52"
    assert f"{f.strips_w:.1f}" == "37.1"
    # Forty centimetres of wool with the slab are as good as ten without it.
    assert f"{of(replace(SLAB, wool_cm=40)).heat_w:.1f}" == f"{f.closed_w:.1f}" == "21.6"
    assert f"{f.psi:.2f}" == "0.93"


def test_from_which_wool_on_the_gap_is_the_larger_part():
    """Under 5 cm of wool more of it helps more, from 6 on the closed gap does."""
    for wool in range(41):
        f = of(replace(SLAB, wool_cm=wool))
        assert (f.closing_saves_w > f.wool_saves_w) == (wool >= 6), wool
    # The better the wall is insulated, the larger the gap's share.
    shares = [of(replace(SLAB, wool_cm=wool)).heat_share for wool in range(0, 41, 5)]
    assert shares == sorted(shares)


def test_a_plate_of_steel_as_thin_as_a_finger():
    f = of(STEEL)
    assert f"{f.face_share:.1f}" == "0.4" and f"{f.heat_share:.0f}" == "43"
    assert (f"{f.heat_w:.1f}", f"{f.closing_saves_w:.1f}", f"{f.strips_w:.1f}") == ("37.7", "16.0", "23.0")
    assert f"{f.strips_w - f.closed_w:.1f}" == "1.3" and f"{f.coldest_c:.1f}" == "9.8"
    # A wooden post is hardly a gap.
    assert f"{of(WOOD).closing_saves_w:.1f}" == "0.5"


def test_the_strip_takes_heat_from_the_wall_inside_and_gives_it_back_outside():
    """Beside the strip the blocks are warmer than it, layer by layer, and the bricks colder."""
    for wall in (STEEL, SLAB):
        shown = engine.field(wall)
        strip, beside = shown.celsius[engine.STRIP_CELLS - 1], shown.celsius[engine.STRIP_CELLS]
        warmer = [(b - a) * wide for a, b, wide in zip(strip, beside, shown.across, strict=True)]
        assert sum(warmer[: engine.LEAF_CELLS]) > 0 > sum(warmer[-engine.LEAF_CELLS :])


def test_the_guide_s_humidity_for_mould_stands_in_the_page_s_words():
    low, high = MOULD_FROM_TO
    assert high == engine.MOULD_PERCENT and f"{low} to {high} %" in SAID["model"]["mould"]


def test_without_wool_a_wooden_post_keeps_warmer_than_the_wall():
    f = of(replace(WOOD, wool_cm=0))
    assert f.closing_saves_w < 0 and f.heat_share < 0


def test_the_first_centimetres_of_wool_do_the_most():
    closed = [of(replace(PLAIN, wool_cm=wool)).heat_w for wool in (0, 10, 20, 30)]
    assert [f"{w:.1f}" for w in closed] == ["160.9", "21.6", "11.6", "7.9"]
    assert [f"{a - b:.1f}" for a, b in itertools.pairwise(closed)] == ["139.3", "10.0", "3.7"]
    total = 1 / engine.plain_u(10)
    assert f"{total:.2f}" == "2.89" and f"{0.1 / engine.WOOL_W_MK:.1f}" == "2.5"
    # Ten centimetres of concrete hold back as much as 1.6 mm of wool.
    assert 0.1 / engine.BRIDGE_W_MK["concrete"] * engine.WOOL_W_MK * 1000 == pytest.approx(1.6)


def test_the_cold_place_inside():
    f = of(SLAB)
    assert (f"{f.coldest_c:.1f}", f"{f.plain_face_c:.1f}") == ("11.4", "18.9")
    assert (f"{f.mould_c:.1f}", f"{f.dew_c:.1f}", f"{f.face_humidity:.0f}") == ("12.6", "9.3", "87")
    # With the gap closed, or with twice the wool, the coldest place is warmer than the limit.
    assert of(PLAIN).coldest_c > f.mould_c and of(replace(SLAB, wool_cm=20)).coldest_c > f.mould_c
    faces = engine.field(SLAB).face_c
    assert min(faces) == faces[0] and faces[-1] == pytest.approx(f.plain_face_c, abs=0.05)


def test_the_true_loss_lies_above_the_strips():
    for bridge, width, wool in itertools.product(
        ("wood", "concrete", "steel"), (0.3, 6.0, 30.0), (0.0, 2.0, 15.0, 40.0)
    ):
        f = of(engine.Wall(wool, bridge, width))
        assert f.heat_w > f.strips_w, (bridge, width, wool)


def test_a_finer_grid_changes_little(monkeypatch: pytest.MonkeyPatch):
    """Every cell halved: the storey's heat within 0.5 %, the coldest place within 0.1 degrees."""
    walls = (SLAB, STEEL, WOOD, replace(STEEL, wool_cm=40, width_cm=0.3), replace(SLAB, wool_cm=1, width_cm=30))
    coarse = [engine.field(wall) for wall in walls]
    for name in ("LEAF_CELLS", "WOOL_CELLS", "STRIP_CELLS", "BESIDE_CELLS"):
        monkeypatch.setattr(engine, name, 2 * getattr(engine, name))
    monkeypatch.setattr(engine, "WOOL_FIRST_M", engine.WOOL_FIRST_M / 2)
    for wall, was in zip(walls, coarse, strict=True):
        now = engine.field(wall)
        assert was.heat_w == pytest.approx(now.heat_w, rel=0.005), wall
        assert min(was.face_c) == pytest.approx(min(now.face_c), abs=0.1), wall


def test_the_wall_gets_colder_outwards_and_the_drawing_may_count_on_it():
    for bridge, width, wool in itertools.product(
        ("wood", "concrete", "steel"), (0.3, 6.0, 30.0), (0.0, 1.0, 10.0, 40.0)
    ):
        shown = engine.field(engine.Wall(wool, bridge, width))
        assert sum(shown.along) == pytest.approx(engine.STOREY_M / 2)
        assert sum(shown.across) == pytest.approx(0.2 + wool / 100)
        for face, row in zip(shown.face_c, shown.celsius, strict=True):
            assert all(a >= b for a, b in itertools.pairwise([20.0, face, *row, -5.0]))


def _iso_materials(x: float, z: float) -> float:
    """ISO 10211's test case 2: concrete over wood over an aluminium T on a sheet, the rest insulation; mm."""
    if z > 41.5:
        return 1.15
    if z > 36.5:
        return 0.12 if x < 15 else 0.029
    if z < 1.5 or (x < 1.5 and z < 35) or (x < 15 and z > 35):
        return 230.0
    return 0.029


def _iso_cells(edges: tuple[float, ...], cells: tuple[int, ...]) -> list[float]:
    return [(b - a) / n for (a, b), n in zip(itertools.pairwise(edges), cells, strict=True) for _ in range(n)]


def test_the_grid_meets_the_second_test_case_of_iso_10211():
    """Nine temperatures within 0.1 degrees and the heat within 0.1 W/m, as the standard asks of a method."""
    across = _iso_cells((0, 1.5, 35, 36.5, 41.5, 47.5), (3, 16, 3, 8, 8))
    along = _iso_cells((0, 1.5, 15), (3, 12)) + engine.growing(485, 1.2, 26)
    z = [end - size / 2 for size, end in zip(across, itertools.accumulate(across), strict=True)]
    x = [end - size / 2 for size, end in zip(along, itertools.accumulate(along), strict=True)]
    k = [[_iso_materials(at, height) for height in z] for at in x]
    found = engine.temperatures([v / 1000 for v in across], [v / 1000 for v in along], k, (20.0, 0.11), (0.0, 0.06))

    def seam(row: int, below: int) -> float:
        """The temperature where a cell meets the one above it."""
        one, two = (k[row][c] / across[c] for c in (below, below + 1))
        return (found[row][below] * one + found[row][below + 1] * two) / (one + two)

    def corner(row: int, below: int) -> float:
        """The temperature where four cells meet: their mean, each counting as well as it leads to the corner."""
        cells = [(r, c) for r in (row, row + 1) for c in (below, below + 1)]
        leads = [k[r][c] / math.hypot(along[r], across[c]) for r, c in cells]
        return sum(found[r][c] * lead for (r, c), lead in zip(cells, leads, strict=True)) / sum(leads)

    def inflow(row: int) -> float:
        return (20 - found[row][0]) / (0.11 + across[0] / 2000 / k[row][0])

    def outflow(row: int) -> float:
        return found[row][-1] / (0.06 + across[-1] / 2000 / k[row][-1])

    under_concrete, under_wood, edge = 29, 21, 14
    points = {
        "A": outflow(0) * 0.06,
        "B": outflow(-1) * 0.06,
        "C": seam(0, under_concrete),
        "D": corner(edge, under_concrete),
        "E": seam(-1, under_concrete),
        "F": seam(0, under_wood),
        "G": corner(edge, under_wood),
        "H": 20 - inflow(0) * 0.11,
        "I": 20 - inflow(-1) * 0.11,
    }
    for name, celsius in ISO_POINTS.items():
        assert points[name] == pytest.approx(celsius, abs=0.1), name
    heat = [sum(flow(row) * along[row] / 1000 for row in range(len(along))) for flow in (inflow, outflow)]
    assert heat[0] == pytest.approx(heat[1], rel=1e-9) and heat[0] == pytest.approx(ISO_HEAT, abs=0.1)


def test_the_chart_s_two_lines():
    pairs = engine.losses(SLAB, (10.0, 40.0))
    assert [f"{gap:.1f} {closed:.1f}" for gap, closed in pairs] == ["44.9 21.6", "21.6 6.0"]


def test_what_the_engine_refuses():
    for change, words in (
        ({"bridge": "gold"}, "none, wood, concrete or steel"),
        ({"wool_cm": -1.0}, "0 to 40"),
        ({"wool_cm": math.nan}, "0 to 40"),
        ({"width_cm": 0.2}, "0.3 to 30"),
        ({"outside_c": 16.0}, "-20 to 15"),
        ({"inside_c": 25.0}, "16 to 24"),
        ({"humidity": 81.0}, "20 to 80"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(SLAB, **change)


def test_the_figures_stand_in_the_page_s_words():
    said = " ".join(text for part in ("at", "model", "computed", "sweet") for text in SAID[part].values())
    for number in (
        "44.9",
        "21.6",
        "23 W",
        "13 W",
        "52 %",
        "8 %",
        "0.4 %",
        "43 %",
        "1.3 W",
        "16.0",
        "139",
        "3.7",
        "1.6 mm",
    ):
        assert number in said, number
    for number in ("11.4", "18.9", "12.6", "9.3", "2.89", "9.5 W", "37.1", "0.93"):
        assert number in said, number


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("thermalbridge")}
    assert list(found) == ["cavity", "mould", "dew", "face", "plain", "strips"]
    assert f"{found['face'].expected:.1f}" == "18.0" and f"{found['plain'].expected:.1f}" == "21.6"
    assert f"{found['strips'].expected:.1f}" == "23.0"
    # The steps' own numbers.
    assert f"{0.13 / 1.6384 * 25:.2f}" == "1.98" and f"{1 / engine.plain_u(5):.2f}" == "1.64"
    assert f"{0.01 / 0.176 * 25:.2f}" == "1.42" and f"{2.49 / 2.8884 * 25:.2f}" == "21.55"
