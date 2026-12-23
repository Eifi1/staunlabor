"""Four colours are enough: Switzerland's map against swisstopo's own borders;
every country in one piece; the ring round Schwyz and why three colours fail;
the orders and what the rule without a second look needs in each, the unlucky
one's six never beaten in any order; the search that takes back; the number of
colourings against deletion and contraction; always a country with at most five
neighbours; the refusals; the checks and the figures the page's words name."""

from __future__ import annotations

from functools import cache
from itertools import pairwise, product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import map_colouring as e

#: The borders two cantons share, in km: computed on 2026-12-23 from swissBOUNDARIES3D (Bundesamt
#: für Landestopografie swisstopo), the canton areas of api3.geo.admin.ch, borders in lakes included.
SHARED_KM = {
    "JU-NE": 0.26,
    "BE-NW": 3.1,
    "AG-BE": 5.1,
    "NW-SZ": 9.9,
    "SH-TG": 10.4,
    "JU-SO": 13.0,
    "FR-NE": 13.1,
    "AG-ZG": 13.3,
    "LU-ZG": 13.7,
    "BL-JU": 14.1,
    "SZ-ZH": 14.4,
    "TI-VS": 15.5,
    "BL-BS": 15.9,
    "GL-UR": 17.5,
    "UR-VS": 19.3,
    "BE-UR": 19.8,
    "OW-UR": 20.4,
    "SG-SZ": 22.6,
    "SH-ZH": 24.3,
    "TI-UR": 24.5,
    "NW-UR": 25.6,
    "SZ-ZG": 27.4,
    "GE-VD": 29.0,
    "LU-NW": 31.0,
    "LU-SZ": 31.3,
    "BE-VD": 35.5,
    "AI-SG": 35.6,
    "ZG-ZH": 35.8,
    "SG-ZH": 37.7,
    "BE-OW": 38.0,
    "AG-BL": 38.2,
    "LU-OW": 38.4,
    "GL-GR": 42.9,
    "GR-UR": 46.0,
    "GL-SZ": 46.2,
    "GR-SG": 46.2,
    "AG-SO": 46.7,
    "SZ-UR": 48.5,
    "BE-NE": 49.2,
    "NE-VD": 50.1,
    "GL-SG": 52.4,
    "VD-VS": 60.2,
    "AG-ZH": 67.0,
    "NW-OW": 70.8,
    "AI-AR": 71.7,
    "BE-LU": 85.8,
    "AG-LU": 86.9,
    "TG-ZH": 91.2,
    "AR-SG": 96.7,
    "GR-TI": 105.0,
    "BE-JU": 106.9,
    "SG-TG": 130.1,
    "BE-FR": 132.1,
    "BL-SO": 132.5,
    "BE-VS": 142.4,
    "BE-SO": 168.3,
    "FR-VD": 302.0,
}
#: The one border that only an exclave makes: Engelberg belongs to Obwalden and lies beyond Nidwalden.
ENGELBERG = "OW-UR"

SWISS = e.atlas("swiss")
RING = e.atlas("ring")
TWELVE = e.atlas("twelve")
AT = {name: i for i, name in enumerate(e.CANTONS)}
DRAWN = [e.atlas("drawn", n, seed) for n in (5, 12, 20, 40) for seed in range(12)]
SHEETS = [SWISS, RING, TWELVE, *DRAWN]


def _pairs(net: e.Net) -> set[tuple[int, int]]:
    return {(a, b) for a, near in enumerate(net) for b in near if a < b}


def _named(codes: str) -> set[str]:
    return set(codes.split())


def _near(name: str) -> set[str]:
    return {e.CANTONS[n] for n in SWISS.net[AT[name]]}


def _colours(net: e.Net, attempt: e.Attempt) -> list[int]:
    """The map at the end of an attempt, held to the rule after every single step."""
    painted = [0] * len(net)
    for country, colour in attempt.steps:
        painted[country] = colour
        assert e.clashes(net, painted) == ()
    return painted


def _needs(net: e.Net, order: tuple[int, ...]) -> int:
    attempt = e.paint_in_order(net, order, e.MOST_COLOURS)
    assert attempt.done
    return max(_colours(net, attempt))


# ── the maps ─────────────────────────────────────────────────────────────────


def test_the_page_opens_with_switzerland_and_four_colours() -> None:
    assert e.Task() == e.Task(name="swiss", countries=20, seed=1, colours=4)
    assert len(e.CANTONS) == len(SWISS.net) == 26 and e.CANTONS[0] == "ZH"
    assert (e.COLS, e.ROWS) == (23, 17)


def test_switzerlands_map_has_swisstopos_borders_and_no_other_but_the_one_at_engelberg() -> None:
    drawn = {"-".join(sorted((e.CANTONS[a], e.CANTONS[b]))) for a, b in _pairs(SWISS.net)}
    assert set(SHARED_KM) - drawn == {ENGELBERG} and drawn < set(SHARED_KM)
    assert (len(SHARED_KM), e.borders(SWISS.net)) == (57, 56)
    shortest = min(SHARED_KM, key=lambda pair: SHARED_KM[pair])
    assert shortest == "JU-NE" and SHARED_KM[shortest] == pytest.approx(0.26, abs=0.005)


@pytest.mark.parametrize("sheet", SHEETS)
def test_every_country_is_in_one_piece(sheet: e.Atlas) -> None:
    assert len(sheet.cells) == e.COLS * e.ROWS
    for country in range(len(sheet.net)):
        cells = {i for i, c in enumerate(sheet.cells) if c == country}
        seen: set[int] = set()
        line = [min(cells)]
        while line:
            cell = line.pop()
            if cell not in seen:
                seen.add(cell)
                line += [b for b in e._beside(cell) if b in cells]
        assert seen == cells


def test_small_cantons_are_drawn_larger_than_they_are() -> None:
    # Their areas in km², all 26 together 41,291 (German Wikipedia's „Metadaten Fläche CH“).
    smallest = {"BS": 36.95, "AI": 172.48, "ZG": 238.73, "AR": 242.84, "NW": 275.84, "GE": 282.49}
    land = sum(1 for c in SWISS.cells if c != e.SEA)
    for name, area in smallest.items():
        assert SWISS.cells.count(AT[name]) > area / 41_291 * land, name


def test_bern_has_the_most_neighbours_and_the_two_basels_and_genevas_ends_the_fewest() -> None:
    assert len(_near("BE")) == max(len(n) for n in SWISS.net) == 11
    assert _near("SZ") == _named("UR GL SG ZH ZG LU NW")
    assert _near("GE") == {"VD"} and _near("BS") == {"BL"} and _near("AI") == _named("AR SG")


def test_the_ring_and_the_twelve_are_what_the_page_says() -> None:
    assert len(RING.net) == 6 and [len(n) for n in RING.net].count(5) == 1 and e.borders(RING.net) == 10
    assert len(TWELVE.net) == 12 and {len(n) for n in TWELVE.net} == {5} and e.borders(TWELVE.net) == 30
    # The twelfth lies all round the others: it alone reaches the sheet's edge.
    edge = {TWELVE.cells[r * e.COLS + c] for r in range(e.ROWS) for c in (0, e.COLS - 1)}
    assert edge - {e.SEA} <= {11}


def test_a_drawn_map_is_its_seeds_and_fills_the_sheet() -> None:
    assert e.atlas("drawn", 20, 7) == e.atlas("drawn", 20, 7) != e.atlas("drawn", 20, 8)
    assert all(e.SEA not in sheet.cells for sheet in DRAWN)


@pytest.mark.parametrize("sheet", SHEETS)
def test_no_map_has_more_borders_than_euler_allows_and_one_country_has_at_most_five_neighbours(sheet: e.Atlas) -> None:
    n = len(sheet.net)
    assert e.borders(sheet.net) <= 3 * n - 6
    assert 2 * e.borders(sheet.net) / n < 6 and min(len(near) for near in sheet.net) <= 5
    # So in the order that takes the fewest off first, none ever meets more than five.
    assert max(e.painted_before(sheet.net, e.peeled_order(sheet.net))) <= 5


# ── why three are too few ────────────────────────────────────────────────────


def _ring_ways(m: int, k: int) -> int:
    return (k - 1) ** m + (-1) ** m * (k - 1)


def test_an_odd_ring_cannot_be_painted_with_two_colours() -> None:
    for m in range(3, 9):
        painted = sum(all(a != b for a, b in pairwise((*ring, ring[0]))) for ring in product(range(2), repeat=m))
        assert painted == _ring_ways(m, 2) == (0 if m % 2 else 2)
        assert _ring_ways(m, 3) > 0
    assert _ring_ways(7, 2) == 0


def test_schwyz_lies_in_a_ring_of_seven_each_bordering_on_the_next() -> None:
    ring = ["ZH", "SG", "GL", "UR", "NW", "LU", "ZG"]
    assert set(ring) == _near("SZ") and len(ring) == 7
    assert all(b in _near(a) for a, b in pairwise((*ring, ring[0])))


def test_with_three_colours_the_search_fails_at_the_sixth_canton_obwalden() -> None:
    failed = e.search(SWISS.net, 3)
    assert not failed.done
    reached = {e.CANTONS[c] for c, colour in failed.steps}
    line = [e.CANTONS[c] for c in e._tight_order(SWISS.net)]
    assert reached == set(line[:5]) and line[5] == "OW"
    # Bern, Lucerne and Nidwalden border on each other, and Obwalden on all three.
    assert _named("BE LU NW") <= _near("OW") and "LU" in _near("BE") and "NW" in _near("BE") and "NW" in _near("LU")
    assert e.fewest(SWISS) == e.fewest(RING) == e.fewest(TWELVE) == 4


# ── the orders ───────────────────────────────────────────────────────────────


def test_in_the_constitutions_order_aargau_comes_nineteenth_and_needs_a_fifth_colour() -> None:
    order = e.listed_order(SWISS.net)
    assert e.CANTONS[order[18]] == "AG" and e.painted_before(SWISS.net, order)[18] == 6
    stuck = e.paint_in_order(SWISS.net, order, 4)
    assert (stuck.done, stuck.stuck, len(stuck.steps)) == (False, AT["AG"], 18)
    painted = _colours(SWISS.net, stuck)
    assert {painted[n] for n in SWISS.net[AT["AG"]] if painted[n]} == {1, 2, 3, 4}
    assert _needs(SWISS.net, order) == 5


def test_in_the_peeled_order_no_canton_meets_more_than_three_painted_ones() -> None:
    order = e.peeled_order(SWISS.net)
    assert sorted(order) == list(range(26)) and max(e.painted_before(SWISS.net, order)) == 3
    assert _needs(SWISS.net, order) == 4 and e.paint_in_order(SWISS.net, order, 4).done


def test_what_the_rule_needs_on_the_twelve_and_that_a_second_look_needs_four() -> None:
    needs = [_needs(TWELVE.net, o) for o in (e.listed_order(TWELVE.net), e.peeled_order(TWELVE.net))]
    assert needs == [5, 5]
    found = e.search(TWELVE.net, 4)
    assert found.done and max(_colours(TWELVE.net, found)) == 4
    assert any(colour == 0 for _, colour in found.steps)


def test_the_rule_never_needs_more_than_one_colour_above_the_painted_neighbours() -> None:
    for sheet in SHEETS:
        for order in (e.listed_order(sheet.net), e.peeled_order(sheet.net), e.unlucky_order(sheet.net)):
            before = e.painted_before(sheet.net, order)
            free = e.paint_in_order(sheet.net, order, e.MOST_COLOURS)
            assert all(colour <= before[i] + 1 for i, (_, colour) in enumerate(free.steps))


def _order_that_takes(net: e.Net, colour: int) -> list[int] | None:
    """Every way of making some country need ``colour``: a country with colour c needs, before
    it, a neighbour of each smaller colour, and these need theirs. An order, or ``None`` for
    never. No order at all is left out, since any that takes ``colour`` holds such a family."""
    painted: dict[int, int] = {}

    def fits(country: int, c: int) -> bool:
        return country not in painted and len(net[country]) >= c - 1 and all(painted.get(n) != c for n in net[country])

    def fill() -> bool:
        wanted: list[tuple[list[int], int]] = []
        for country, own in painted.items():
            have = {painted.get(n) for n in net[country]}
            wanted += [([n for n in net[country] if fits(n, c)], c) for c in range(1, own) if c not in have]
        if not wanted:
            return True
        candidates, c = min(wanted, key=lambda w: len(w[0]))
        for n in candidates:
            painted[n] = c
            if fill():
                return True
            del painted[n]
        return False

    for country in range(len(net)):
        painted.clear()
        painted[country] = colour
        if len(net[country]) >= colour - 1 and fill():
            return sorted(painted, key=lambda n: painted[n])
    return None


def test_the_unlucky_order_takes_six_colours_and_no_order_at_all_takes_seven() -> None:
    assert e.TRIES == 300
    unlucky = e.unlucky_order(SWISS.net)
    assert sorted(unlucky) == list(range(26)) and _needs(SWISS.net, unlucky) == 6
    assert not e.paint_in_order(SWISS.net, unlucky, 5).done
    six = _order_that_takes(SWISS.net, 6)
    assert six is not None
    rest = tuple(c for c in range(26) if c not in six)
    assert _needs(SWISS.net, (*six, *rest)) == 6
    assert _order_that_takes(SWISS.net, 7) is None


# ── with a second look ───────────────────────────────────────────────────────


@pytest.mark.parametrize("sheet", SHEETS)
def test_four_colours_are_enough_on_every_map_and_the_search_finds_them(sheet: e.Atlas) -> None:
    found = e.search(sheet.net, 4)
    assert found.done and 0 not in _colours(sheet.net, found) and len(found.steps) < 200


def test_the_search_fails_with_three_exactly_where_there_is_no_way() -> None:
    for sheet in SHEETS:
        assert e.search(sheet.net, 3).done == (e.ways(sheet, 3) > 0)


# ── the number of ways ───────────────────────────────────────────────────────


@cache
def _split(n: int, pairs: frozenset[tuple[int, int]], k: int) -> int:
    """Deletion and contraction (Birkhoff, Whitney): the ways without one border, less those
    in which its two countries are alike."""
    if not pairs:
        return k**n
    a, b = max(pairs)
    rest = pairs - {(a, b)}
    name = {c: (a if c == b else c - (c > b)) for c in range(n)}
    merged = frozenset((min(name[x], name[y]), max(name[x], name[y])) for x, y in rest)
    return _split(n, rest, k) - _split(n - 1, merged, k)


def test_the_count_of_the_ways_agrees_with_deletion_and_contraction() -> None:
    small = [RING, TWELVE, *(e.atlas("drawn", n, seed) for n in (5, 8, 11) for seed in range(4))]
    for sheet in small:
        for k in range(1, 8):
            assert e.ways(sheet, k) == _split(len(sheet.net), frozenset(_pairs(sheet.net)), k)


def test_five_exams_that_one_person_must_all_sit_need_five_times() -> None:
    each_with_each = frozenset((a, b) for b in range(5) for a in range(b))
    assert _split(5, each_with_each, 4) == 0 and _split(5, each_with_each, 5) == 120


def test_switzerland_has_over_six_million_ways_with_four_colours_and_none_with_three() -> None:
    assert [e.ways(SWISS, k) for k in (1, 2, 3)] == [0, 0, 0]
    assert e.ways(SWISS, 4) == 6_314_112 == 24 * 263_088
    assert e.ways(SWISS, 5) == 639_109_232_640
    # Engelberg's border would leave fewer.
    pairs = _pairs(SWISS.net) | {(AT["UR"], AT["OW"])}
    net = tuple(tuple(sorted({a + b - c for a, b in pairs if c in (a, b)})) for c in range(26))
    assert e.ways(e.Atlas(SWISS.cells, net), 4) == 4_292_352


def test_the_twelve_have_the_icosahedrons_polynomial() -> None:
    # OEIS A218514, n = 1 to 8.
    listed = [0, 0, 0, 240, 80_400, 4_012_560, 76_848_240, 825_447_840]
    assert [e.ways(TWELVE, k) for k in range(1, 9)] == listed


# ── the refusals and the checks ──────────────────────────────────────────────


@pytest.mark.parametrize(
    ("wrong", "why"),
    [
        ({"name": "europe"}, "the maps are swiss, ring, twelve, drawn"),
        ({"countries": 4}, "5 to 40 countries"),
        ({"countries": 41}, "5 to 40 countries"),
        ({"seed": -1}, "a seed is a whole number"),
        ({"colours": 2}, "the pot holds 3 to 7"),
        ({"colours": 8}, "the pot holds 3 to 7"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_offer(wrong: dict[str, object], why: str) -> None:
    with pytest.raises(ValueError, match=why):
        e.Task(**wrong)  # type: ignore[arg-type]


def test_a_wrong_pot_is_refused_by_both_ways_of_painting() -> None:
    with pytest.raises(ValueError, match="the pot holds 3 to 7"):
        e.search(RING.net, 2)
    with pytest.raises(ValueError, match="the pot holds 3 to 7"):
        e.paint_in_order(RING.net, (0,), 8)


def test_a_clash_is_two_neighbours_alike_and_white_is_no_colour() -> None:
    painted = [0] * 26
    assert e.clashes(SWISS.net, painted) == ()
    painted[AT["ZH"]] = painted[AT["ZG"]] = painted[AT["GE"]] = 2
    assert e.clashes(SWISS.net, painted) == ((AT["ZH"], AT["ZG"]),)


def test_the_checks_hold_exactly() -> None:
    results = {r.key: r for r in checks.results("fourcolours")}
    assert {key: (r.expected, r.measured) for key, r in results.items()} == {
        "ring": (120, 120),
        "twelve": (240, 240),
        "edges": (30, 30),
        "schwyz": (4, 4),
        "bern": (11, 11),
        "peeled": (4, 4),
    }
