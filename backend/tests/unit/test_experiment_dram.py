"""The memory that forgets (``dram_refresh``): the page's figures as its prose states them, the refresh that keeps the picture
and the one that writes the mistake down, the warmth, the weak cells of a large memory, the refusals, and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dram_figures, dram_weak_cells
from staunlabor.domain.experiments import dram_refresh as engine

ON = engine.Memory()
OFF = engine.Memory(power=False)
ELECTRON_C = 1.602176634e-19
#: Halderman et al., "Lest We Remember", USENIX Security 2008, §3.1 and table 2: when their machines at 25.5 to 44.1 °C had
#: lost everything, s; machine A's errors after 60 s without power, %, warm and at about -50 °C (none), and after 300 s.
ALL_LOST_S = (2.5, 35.0)
MACHINE_A = {60: (41, 0.0), 300: (50, 0.000095)}
#: Liu et al., "RAIDR", ISCA 2012, §2: a refresh command's length and the time between two below 85 °C, in the DRAM of then, ns.
COMMAND_NS, BETWEEN_NS = 300, 7800


def test_the_picture_has_40_full_cells_of_80() -> None:
    cells = engine.full_cells()
    assert len(cells) == len(set(cells)) == dram_figures(ON, 0).full == 40
    assert engine.ROWS * engine.COLUMNS == 80
    assert (len(engine.PICTURE), {len(row) for row in engine.PICTURE}) == (engine.ROWS, {engine.COLUMNS})


def test_the_cells_hold_from_2_to_46_seconds_the_middle_one_10_at_45_degrees() -> None:
    f = dram_figures(ON, 0)
    assert (f"{f.weakest_s:.1f}", f"{f.middle_s:.1f}", f"{f.strongest_s:.0f}") == ("2.2", "10.2", "46")
    holds = [engine.holds_s(45, cell) for cell in engine.full_cells()]
    assert holds == sorted(holds)
    # No cell of the 80 is shorter than the shortest time tested, in which no measured cell had failed.
    assert min(engine.holds_s(45, cell) for cell in range(80)) > engine.SHORTEST_S


def test_a_cell_is_at_half_after_its_holding_time() -> None:
    cell = engine.full_cells()[0]
    holds = engine.holds_s(45, cell)
    assert engine.level(OFF, cell, holds) == pytest.approx(0.5)
    assert engine.level(OFF, cell, 2 * holds) == pytest.approx(0.25)


def test_without_power_the_picture_goes_in_seconds_not_at_once() -> None:
    wrong = {t: dram_figures(OFF, t).wrong for t in (0, 2, 5, 10, 20, 50)}
    assert wrong == {0: 0, 2: 0, 5: 4, 10: 20, 20: 37, 50: 40}
    # The measured machines had lost everything after 2.5 to 35 s; this memory after 46 s is slower than they.
    assert dram_figures(OFF, 0).strongest_s > ALL_LOST_S[1]


def test_refreshed_every_64_ms_the_picture_stays_even_at_85_degrees() -> None:
    for temperature in (-50, 45, 85):
        m = replace(ON, temperature_c=temperature)
        assert dram_figures(m, 0).keeps
        assert all(dram_figures(m, t / 7).wrong == 0 for t in range(400))
    # The weakest cell has lost 2 % at most before it is filled up again.
    lost = 1 - 2 ** (-engine.STANDARD_S / dram_figures(ON, 0).weakest_s)
    assert f"{100 * lost:.0f}" == "2"
    assert min(dram_figures(ON, t / 97).weakest_level for t in range(2000)) >= 1 - lost - 1e-9


def test_refreshed_every_10_s_half_the_picture_is_gone_for_good() -> None:
    late = replace(ON, interval_s=10.0)
    assert not dram_figures(late, 0).keeps
    assert [dram_figures(late, t).wrong for t in (20, 50, 1000)] == [20, 20, 20]
    cells = engine.full_cells()
    assert {engine.level(late, cell, 50) for cell in cells[:20]} == {0.0}
    assert all(engine.level(late, cell, 50) > 0.5 for cell in cells[20:])


def test_the_loss_never_heals_and_the_longest_safe_interval_is_the_weakest_cells() -> None:
    weakest = dram_figures(ON, 0).weakest_s
    assert dram_figures(replace(ON, interval_s=weakest), 0).keeps
    for interval in (weakest * 1.01, 3.0, 7.3, 20.0, 64.0):
        m = replace(ON, interval_s=interval)
        assert not dram_figures(m, 0).keeps
        wrong = [dram_figures(m, t / 4).wrong for t in range(1000)]
        assert wrong == sorted(wrong) and wrong[-1] >= 1


def test_cold_makes_it_last_113_times_longer_by_the_law_carried_on() -> None:
    cold = replace(OFF, temperature_c=-50.0)
    assert f"{math.exp(engine.COMMON * 95):.0f}" == "113"
    f = dram_figures(cold, 0)
    assert (f"{f.weakest_s / 60:.0f}", f"{f.middle_s / 60:.0f}") == ("4", "19")
    # Machine A warm had 41 % errors after a minute and none in the cold; here none either after a minute, one after five,
    # where the machine had 0.000095 %: the page's few cells differ more than a machine's.
    assert dram_figures(cold, 60).wrong == 0 == MACHINE_A[60][1]
    assert dram_figures(cold, 300).wrong == 1 and MACHINE_A[300][1] < 100 / 40


def test_the_warmth_takes_39_percent_or_46_in_ten_degrees() -> None:
    assert f"{100 * (1 - math.exp(-10 * engine.COMMON)):.1f}" == "39.2"
    assert f"{100 * (1 - math.exp(-10 * engine.WORST)):.0f}" == "46"
    # Nearly twice the 64 ms.
    assert 1.9 < dram_figures(replace(ON, temperature_c=85), 0).tested_s / engine.STANDARD_S < 2
    tested = [dram_figures(replace(ON, temperature_c=t), 0).tested_s for t in (45, 85)]
    assert (f"{tested[0]:.1f}", f"{1000 * tested[1]:.0f}") == ("1.5", "126")


def test_a_cell_shifts_its_wire_by_86_mv_with_180_000_electrons() -> None:
    assert f"{dram_figures(ON, 0).nudge_mv:.0f}" == "86"
    assert f"{dram_figures(replace(OFF, interval_s=64.0), 50).nudge_mv:.0f}" == "-86"
    assert round(engine.CELL_F * engine.FULL_V / ELECTRON_C, -4) == 180_000
    assert round(engine.WIRE_F / engine.CELL_F, 9) == 6


def test_refreshing_takes_0_4_percent_of_the_time_a_row_every_7_8_microseconds() -> None:
    f = dram_figures(ON, 0)
    assert (f"{f.row_us:.1f}", f"{100 * f.busy:.2f}") == ("7.8", "0.38")
    # That is an older SDRAM chip's; in the DRAM of 2012 nearly 4 %, ten times as much.
    assert 3.8 < 100 * COMMAND_NS / BETWEEN_NS < 4 and BETWEEN_NS / 1000 == 7.8
    assert 9 < COMMAND_NS / BETWEEN_NS / f.busy < 11


def test_thirty_of_275_billion_cells_set_the_pace() -> None:
    assert f"{engine.CELLS_32GB / 1e9:.0f}" == "275"
    assert [(i, n) for i, n, _ in dram_weak_cells()] == [(0.128, 30), (0.256, 1000)]
    assert [f"{one_in / 1e6:.0f}" for *_, one_in in dram_weak_cells()] == ["9163", "275"]


@pytest.mark.parametrize(
    "change",
    [
        {"interval_s": 0.05},
        {"interval_s": 65.0},
        {"interval_s": math.nan},
        {"temperature_c": -51.0},
        {"temperature_c": 86.0},
    ],
)
def test_a_memory_outside_the_sliders_is_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(ON, **change)


@pytest.mark.parametrize("t", [-0.1, 10_001.0, math.nan])
def test_a_time_outside_the_run_is_refused(t: float) -> None:
    with pytest.raises(ValueError):
        dram_figures(ON, t)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("dram")}
    assert list(found) == ["gap", "busy", "ten_warmer", "hot", "nudge"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in found.values())
