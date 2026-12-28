"""Chance with stripes (the page ``badrandom``): the figures its texts state, the planes' normals searched anew, the machines' rounds,
and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import badrandom as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bad_random as engine

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = engine.Setup()


def words(code: str) -> dict:
    return json.loads((LOCALES / f"exhibits/badrandom/{code}.json").read_text(encoding="utf8"))["experiments"][
        "badrandom"
    ]


def of(machine: str, **change: float) -> engine.Figures:
    return engine.figures(replace(PAGE, machine=machine, **change))


@pytest.mark.parametrize(("machine", "reach"), [("randu", 12), ("minstd", 640), ("tiny", 4)])
def test_the_normal_is_the_shortest_there_is(machine: str, reach: int) -> None:
    k = engine.MACHINES[machine]
    p, q, r = k.normal
    assert (p + k.a * q + k.a**2 * r) % k.m == 0
    length = p * p + q * q + r * r
    assert length < reach**2
    for z in range(reach):
        for y in range(-reach, reach):
            if y * y + z * z >= length or (y, z) == (0, 0):
                continue
            x = -(k.a * y + k.a**2 * z) % k.m
            x = min(x, k.m - x)
            assert x * x + y * y + z * z >= length


def test_the_machines_start_over_when_they_say() -> None:
    randu, minstd = engine.MACHINES["randu"], engine.MACHINES["minstd"]
    assert randu.period == 536_870_912
    assert pow(randu.a, randu.period, randu.m) == 1
    assert pow(randu.a, randu.period // 2, randu.m) != 1
    assert pow(minstd.a, minstd.period, minstd.m) == 1
    # 2^31 - 2 taken apart: no shorter round goes into it.
    primes = (2, 3, 7, 11, 31, 151, 331)
    assert math.prod(primes) * 3 == minstd.period
    assert all(pow(minstd.a, minstd.period // prime, minstd.m) != 1 for prime in primes)
    tiny = engine.numbers("tiny", 1, 257)
    assert len(set(tiny[:128])) == 128
    assert tiny[128:256] == tiny[:128]


def test_randu_lies_on_fifteen_planes_and_the_others_as_stated() -> None:
    randu, minstd, tiny = (of(name) for name in ("randu", "minstd", "tiny"))
    assert (randu.planes, randu.planes_used, randu.different) == (15, 15, 2000)
    assert (minstd.planes, tiny.planes, tiny.planes_used, tiny.different) == (764, 4, 4, 128)
    assert (randu.most_planes, minstd.most_planes, tiny.most_planes) == (2344, 2344, 9)
    assert round(100 * randu.gap, 1) == 9.2
    assert round(randu.gap, 3) == 0.092
    assert 1 / 11 < randu.gap < 1 / 10.5
    assert round(100 * minstd.gap, 2) == 0.16
    assert round(randu.gap / minstd.gap) == 59
    for seed in (1, 77, 1_234_567, engine.MOST_SEED):
        u = [x / 2**31 for x in engine.numbers("randu", seed, 4002)]
        planes = {9 * u[i] - 6 * u[i + 1] + u[i + 2] for i in range(4000)}
        assert planes <= set(range(-5, 10))


def test_the_rule_for_three_numbers_in_a_row() -> None:
    assert 65539 == 2**16 + 3
    assert 65539**2 == 2**32 + 6 * 65539 - 9
    x = engine.numbers("randu", 1, 500)
    assert all(x[i + 2] == (6 * x[i + 1] - 9 * x[i]) % 2**31 for i in range(498))


def test_single_numbers_look_fair() -> None:
    for name in engine.MACHINES:
        assert abs(of(name, points=4000).sixes - 1 / 6) < 0.01


def test_the_planes_are_seen_from_their_edge_at_56_degrees_and_vanish_5_beside() -> None:
    edge = engine.edge_yaw("randu", 20, 0)
    assert round(edge, 1) == 56.3
    assert engine.off_deg("randu", edge, 0) < 1e-9
    # Over the depth of one edge a plane then smears as far as the next one lies.
    assert round(math.degrees(math.atan(of("randu").gap))) == 5
    for machine, normal in ((name, k.normal) for name, k in engine.MACHINES.items()):
        for tilt in (0, 15, 45, 80, 90):
            best = engine.off_deg(machine, engine.edge_yaw(machine, 200, tilt), tilt)
            # Never worse than any other turn at this tilt.
            assert all(best <= engine.off_deg(machine, yaw, tilt) + 1e-6 for yaw in range(0, 361, 3)), normal


def slice_through(machine: str) -> list[tuple[float, float]]:
    """The page's slice through the cloud (``SliceView``): first and third number where the middle one is from 0.49 to 0.51."""
    u = [x / engine.MACHINES[machine].m for x in engine.numbers(machine, 1, 30_002)]
    return [(first, third) for first, middle, third in zip(u, u[1:], u[2:], strict=False) if abs(middle - 0.5) <= 0.01]


def test_the_slice_shows_stripes_for_randu_alone() -> None:
    randu, minstd = slice_through("randu"), slice_through("minstd")
    assert 500 < len(randu) < 700
    assert 500 < len(minstd) < 700
    # The third is six halves minus nine times the first: 9x + z stays near a whole number.
    assert all(abs(9 * x + z - round(9 * x + z)) <= 0.06 + 1e-9 for x, z in randu)
    assert sum(abs(9 * x + z - round(9 * x + z)) <= 0.06 for x, z in minstd) < 0.2 * len(minstd)


def test_the_words_state_these_figures() -> None:
    for code in CODES:
        text = json.dumps(words(code), ensure_ascii=False).replace("\u00a0", " ")
        comma = "." if code in ("de-CH", "en", "zh") else ","
        assert f"56{comma}3°" in text
        assert f"0{comma}49" in text and f"0{comma}51" in text
        for whole in ("65539", "2147483648", "16807", "2147483647", "2344", "128", "37"):
            assert whole in text, (code, whole)
        assert re.search(r"59", text)
        assert "ß" not in text and "'" not in text


def test_it_refuses_what_it_cannot_reckon() -> None:
    for change, says in (
        ({"machine": "dice"}, "no such machine"),
        ({"seed": 2}, "odd"),
        ({"seed": 0}, "odd"),
        ({"seed": engine.MOST_SEED + 2}, "odd"),
        ({"points": 199}, "points"),
        ({"points": 200.5}, "points"),
        ({"yaw_deg": math.nan}, "turn"),
        ({"tilt_deg": 91}, "tilt"),
    ):
        with pytest.raises(ValueError, match=says):
            engine.figures(replace(PAGE, **change))


def test_the_checks_hold() -> None:
    held = {r.key: r for r in results("badrandom")}
    assert set(held) == {case.key for case in checks.CASES} == {"sequence", "planes", "bound", "round", "gap", "edge"}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert {key for key, r in held.items() if r.derived} == {"gap", "edge"}
    for case in checks.CASES:
        engine.figures(engine.Setup(**case.setting))
