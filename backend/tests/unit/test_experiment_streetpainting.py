"""The hole in the pavement (:mod:`staunlabor.domain.experiments.anamorphic_floor`): every figure the page's prose states,
the painting held to a projection worked out here, the painting and the true thing alike from the painter's spot and apart
from any other, the leaning pit that explains the painting from there, the refusals and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import anamorphic_floor as engine
from staunlabor.domain.experiments.anamorphic_floor import Painting, figures

pytestmark = pytest.mark.unit

PAGE = Painting()
BLOCK = Painting(kind="block")
#: The mean distance between an adult's eyes, m (Dodgson 2004), as the page of the pendulum in depth has it.
EYES_M = 0.063


def _corners(patches: list[engine.Patch], face: str) -> list[tuple[float, float]]:
    return [corner for patch in patches if patch.face == face for corner in patch.corners]


def _painting(p: Painting) -> list[engine.Patch]:
    """What lies on the pavement: what the true thing covers for an eye at the painter's own spot."""
    return engine.real(replace(p, aside_m=0.0, back_m=0.0, viewer_m=p.eye_m))


def _direction(eye: tuple[float, float, float], point: tuple[float, float, float]) -> tuple[float, ...]:
    way = [b - a for a, b in zip(eye, point, strict=True)]
    length = math.hypot(*way)
    return tuple(v / length for v in way)


def test_the_pit_is_painted_smaller_than_it_is_and_inside_its_rim() -> None:
    f = figures(PAGE)
    assert f.stretch == pytest.approx(0.615, abs=5e-4)
    assert f.length_m == 2.0 and f.front_m is None
    assert f.far_width_m == pytest.approx(1.11, abs=0.005)
    assert f.floor_limit_m == pytest.approx(1.6)
    # The floor's far edge lies 2.46 m from the painter's spot: 46 cm of floor painted for 2 m.
    ends = [y for _, y in _corners(_painting(PAGE), "level")]
    assert max(ends) == pytest.approx(2.46, abs=0.005) and min(ends) == pytest.approx(2.0)
    for size in (0.2, 1.0, 4.0):
        for patch in _painting(replace(PAGE, size_m=size)):
            assert all(-0.9 - 1e-12 <= x <= 0.9 + 1e-12 and 2 - 1e-12 <= y <= 4 + 1e-12 for x, y in patch.corners)


def test_the_block_of_the_same_size_needs_more_than_four_times_the_length() -> None:
    f = figures(BLOCK)
    assert f.stretch == pytest.approx(2.67, abs=0.005)
    assert f.length_m == pytest.approx(8.67, abs=0.005)
    assert f.far_width_m == pytest.approx(4.8)
    assert f.front_m == pytest.approx(3.33, abs=0.005)
    assert f.floor_limit_m is None
    assert f.length_m / figures(PAGE).length_m > 4


def test_every_upright_edge_is_painted_as_a_line_to_the_spot_under_the_eye() -> None:
    for p in (PAGE, BLOCK):
        for corner in ((0.9, 2.0), (-0.9, 4.0)):
            for z in (-3.0, -0.4, 0.5, 1.0):
                x, y = engine.onto_floor((*corner, z), (0.0, 0.0), p.eye_m)
                assert x * corner[1] == pytest.approx(y * corner[0])


def test_the_floor_is_hidden_from_the_depth_the_page_names() -> None:
    assert _corners(_painting(replace(PAGE, size_m=1.59)), "level")
    assert not _corners(_painting(replace(PAGE, size_m=1.61)), "level")
    assert figures(replace(PAGE, size_m=1.61)).far_width_m is None
    # Beyond it the painted walls cover the same, however deep the pit: only the bands' edges on them differ.
    two, four = (_painting(replace(PAGE, size_m=size)) for size in (2.0, 4.0))
    assert two != four
    for face in ("back", "left", "right"):
        for axis in (0, 1):
            ends = [[f(c[axis] for c in _corners(patches, face)) for f in (min, max)] for patches in (two, four)]
            assert ends[0] == pytest.approx(ends[1])
    assert figures(replace(PAGE, size_m=1.59)).far_width_m is not None


def test_from_the_painters_spot_the_painting_and_the_true_thing_cover_the_same() -> None:
    for p in (PAGE, BLOCK, replace(PAGE, size_m=4.0, near_m=1.0, eye_m=2.0, viewer_m=2.0)):
        assert _painting(p) == engine.real(p)
        f = figures(p)
        assert f.lean_deg == pytest.approx(0, abs=1e-9) and f.shift_m == pytest.approx(0, abs=1e-12)
        assert f.read_size_m == pytest.approx(p.size_m)
    assert _painting(PAGE) != engine.real(replace(PAGE, aside_m=0.1))


def test_the_true_thing_shows_the_sides_the_onlooker_stands_before() -> None:
    def seen(p: Painting) -> set[str]:
        return {patch.face for patch in engine.real(p)}

    assert seen(PAGE) == {"back", "left", "right", "level"}
    assert seen(replace(PAGE, aside_m=2.0)) == {"back", "left", "level"}
    assert seen(BLOCK) == {"front", "level"}
    assert seen(replace(BLOCK, aside_m=2.0)) == {"front", "right", "level"}
    assert seen(replace(BLOCK, aside_m=-2.0)) == {"front", "left", "level"}


@pytest.mark.parametrize("kind", ["pit", "block"])
@pytest.mark.parametrize(
    ("aside", "back", "viewer"), [(0.8, 0.0, 1.6), (-3.0, 3.0, 1.1), (1.0, -0.5, 2.0), (0, 0, 1.2)]
)
def test_from_elsewhere_a_leaning_box_gives_the_same_picture(
    kind: engine.Kind, aside: float, back: float, viewer: float
) -> None:
    p = Painting(kind=kind, aside_m=aside, back_m=back, viewer_m=viewer)
    eye = (aside, -back, viewer)
    rim = [(-0.9, 2.0), (0.9, 2.0), (0.9, 4.0), (-0.9, 4.0)]
    level = -1.0 if kind == "pit" else 1.0
    read = engine.read_corners(p)
    for corner, stands in zip(rim, read, strict=True):
        painted = engine.onto_floor((*corner, level), (0.0, 0.0), p.eye_m)
        assert _direction(eye, stands) == pytest.approx(_direction(eye, (*painted, 0.0)))
    # Level, and as large as it is.
    assert len({round(z, 12) for _, _, z in read}) == 1
    assert read[1][0] - read[0][0] == pytest.approx(1.8) and read[2][1] - read[1][1] == pytest.approx(2.0)
    f = figures(p)
    assert f.read_size_m == pytest.approx(viewer / 1.6)
    assert f.shift_m == pytest.approx(math.hypot(aside, back) / 1.6)
    assert f.lean_deg == pytest.approx(math.degrees(math.atan(math.hypot(aside, back) / viewer)))
    # A pit's floor goes the other way than the onlooker, a block's top the same way.
    if aside:
        assert (read[0][0] + 0.9) * aside * (-1 if kind == "pit" else 1) > 0


def test_the_figures_of_a_step_aside_a_child_and_the_second_eye() -> None:
    step = figures(replace(PAGE, aside_m=0.8))
    assert step.lean_deg == pytest.approx(26.6, abs=0.05)
    assert step.shift_m == pytest.approx(0.5)
    assert figures(replace(PAGE, aside_m=0.8, size_m=3.0)).lean_deg == pytest.approx(step.lean_deg)
    assert figures(replace(PAGE, viewer_m=1.2)).read_size_m == pytest.approx(0.75)
    assert figures(replace(PAGE, aside_m=EYES_M)).lean_deg == pytest.approx(2.3, abs=0.05)


def test_the_engine_refuses_what_it_cannot_paint() -> None:
    for wrong, words in (
        ({"kind": "dome"}, "a pit or a block"),
        ({"size_m": 4.1}, "a pit of 0.2 to 4 m"),
        ({"kind": "block", "size_m": 1.1}, "a block of 0.2 to 1 m"),
        ({"near_m": 0.9}, "1 to 4 m to the front edge"),
        ({"eye_m": 1.3}, "a painter's eye"),
        ({"aside_m": -3.1}, "3 m aside"),
        ({"back_m": -0.6}, "0.5 m nearer"),
        ({"viewer_m": math.nan}, "an onlooker's eye"),
    ):
        with pytest.raises(ValueError, match=words):
            Painting(**wrong)  # type: ignore[arg-type]


def test_the_checks_hold_and_their_words_have_their_figures() -> None:
    found = {r.key: r for r in results("streetpainting")}
    assert list(found) == ["cone", "cylinder", "lean", "child", "edge", "floor"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["edge", "floor"]
    for key, value in (
        ("cone", 6),
        ("cylinder", 1.5),
        ("lean", 26.57),
        ("child", 0.75),
        ("edge", 1.108),
        ("floor", 1.6),
    ):
        assert found[key].expected == pytest.approx(value, abs=0.005)
