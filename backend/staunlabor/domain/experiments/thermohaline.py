"""Two states of one ocean: Stommel's two boxes, whose current runs or does not run under
the same rain (the page ``oceancurrent``).

**The model** is H. Stommel's of 1961 with the temperatures held fast, as E. Tziperman's
lecture notes write it: a warm box of sea and a cold one of the same volume ``V``, joined
above and below. The air carries fresh water ``F`` from the warm box to the cold one; the
flow ``q`` between them goes with the difference of their densities::

    q = k·(α·ΔT − β·ΔS)
    V·dΔS/dt = 2·(S₀·F − (|q| + d)·ΔS)

``ΔT`` and ``ΔS`` are how much warmer and saltier the warm box is. Cold makes the northern
water heavy and drives the flow, fresh water makes it light and brakes it. The absolute
value: whichever way the water goes round, it evens the salt out. ``d`` is an exchange that
does not ask for the density (eddies, the wind's gyres); W. Barham and I. Grooms
(arXiv:1705.06706) give Stommel's fluxes with both parts, the notes only the first.

**The rests** follow in closed form. With ``q₀ = k·α·ΔT``, the flow without fresh water, and
``c = k·β·S₀`` the running state is ``q = (q₀ − d)/2 + √(((q₀ + d)/2)² − c·F)``. It ends at
``F = (q₀ + d)²/(4c)``, for ``d = 0`` S. Rahmstorf's critical input (1996). The other state,
weak and the other way round, begins at ``F = d·q₀/c``. Between the two both are possible.

**The numbers.** ``α``, ``β``, ``S₀`` and ``V`` are those of S. Titz and others (2002). ``k`` is chosen
here: 1 Sv for every degree, so that 20 °C and 0.25 Sv of fresh water give some 18 Sv, the
size of the Atlantic's overturning. ``d = 3`` Sv is chosen too, near a sixth of ``q₀``, the ratio
of the two time scales in Barham and Grooms.

**What it leaves out.** Nearly everything: the ocean is two well-stirred boxes. No winds,
no Gulf Stream, no ice, no warming air, no other ocean, temperatures that never change
and no chance pushes. That the stopped flow runs backwards is the boxes' doing: the notes
call it an artefact that vanishes in fuller models. It forecasts nothing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: How much lighter a degree makes the water, and how much heavier a gram of salt a kilogram, as shares.
ALPHA_K = 1.7e-4
BETA_PSU = 0.8e-3
#: The salt a kilogram of sea water holds, g; one box, m³.
SALT_PSU = 35.0
BOX_M3 = 1e17
#: ``k·α``: the flow for every degree between the boxes, Sv. Chosen, see above.
FLOW_SV_K = 1.0
#: ``k·β``: what a gram a kilogram between them takes off the flow, Sv.
BRAKE_SV_PSU = FLOW_SV_K * BETA_PSU / ALPHA_K
SVERDRUP_M3_S = 1e6
YEAR_S = 365.25 * 86400
#: The loop's longest step, years, and the longest stretch asked for at once.
STEP_YEARS = 2.0
MOST_YEARS = 100_000.0
#: The bounds of a sea and of the slow change of its fresh water, Sv in a thousand years.
FRESH_SV = (0.0, 1.5)
CONTRASTS_K = (10.0, 25.0)
MIXINGS_SV = (0.0, 6.0)
RAMP_SV = 0.05


@dataclass(frozen=True)
class Sea:
    #: ``F``: the fresh water the air carries from the warm box to the cold one.
    fresh_sv: float = 0.25
    #: ``ΔT``: how much warmer the warm box is.
    contrast_k: float = 20.0
    #: ``d``: the exchange that does not ask for the density.
    mixing_sv: float = 3.0

    def __post_init__(self) -> None:
        def within(value: float, ends: tuple[float, float], what: str) -> None:
            if not ends[0] <= value <= ends[1]:
                raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")

        within(self.fresh_sv, FRESH_SV, "the fresh water, Sv,")
        within(self.contrast_k, CONTRASTS_K, "the boxes' difference in temperature, degrees,")
        within(self.mixing_sv, MIXINGS_SV, "the other exchange, Sv,")


def _salt_ok(salt_psu: float) -> None:
    if not 0 <= salt_psu <= SALT_PSU:
        raise ValueError(f"the boxes' difference in salt is 0 to {SALT_PSU:g} g/kg")


def flow_sv(sea: Sea, salt_psu: float) -> float:
    """``q``: the flow, above northwards when it is more than naught."""
    return FLOW_SV_K * sea.contrast_k - BRAKE_SV_PSU * salt_psu


def carried_sv(sea: Sea, salt_psu: float) -> float:
    """How much fresh water the exchange takes back out of the cold box, at this difference in salt."""
    return (abs(flow_sv(sea, salt_psu)) + sea.mixing_sv) * salt_psu / SALT_PSU


def stop_sv(sea: Sea) -> float:
    """The fresh water above which the running state is gone."""
    return (FLOW_SV_K * sea.contrast_k + sea.mixing_sv) ** 2 / (4 * BRAKE_SV_PSU * SALT_PSU)


def restart_sv(sea: Sea) -> float:
    """The fresh water below which the stopped state is gone."""
    return sea.mixing_sv * FLOW_SV_K * sea.contrast_k / (BRAKE_SV_PSU * SALT_PSU)


def rests_sv(sea: Sea) -> tuple[float | None, float | None, float | None]:
    """The flows at which the sea can rest: running, the tipping point between, stopped; ``None`` where there is none."""
    thermal = FLOW_SV_K * sea.contrast_k
    load = BRAKE_SV_PSU * SALT_PSU * sea.fresh_sv
    middle, half = (thermal - sea.mixing_sv) / 2, (thermal + sea.mixing_sv) / 2
    runs, stands = sea.fresh_sv <= stop_sv(sea), sea.fresh_sv >= restart_sv(sea)
    root = math.sqrt(max(0.0, half * half - load))
    return (
        middle + root if runs else None,
        middle - root if runs and stands else None,
        half - math.sqrt(middle * middle + load) if stands else None,
    )


def rest_psu(sea: Sea, salt_psu: float) -> float:
    """The difference in salt the sea comes to rest at, let go from ``salt_psu``."""
    _salt_ok(salt_psu)
    running, tipping, stopped = rests_sv(sea)
    if running is None or (tipping is not None and flow_sv(sea, salt_psu) < tipping):
        running = stopped
    assert running is not None
    return (FLOW_SV_K * sea.contrast_k - running) / BRAKE_SV_PSU


def advance(sea: Sea, salt_psu: float, years: float, ramp: int) -> tuple[float, float]:
    """The fresh water and the difference in salt ``years`` later, the fresh water growing (``ramp`` 1), falling (−1)
    or staying (0) on the way, by ``RAMP_SV`` in a thousand years and never past its bounds."""
    _salt_ok(salt_psu)
    if not 0 <= years <= MOST_YEARS:
        raise ValueError(f"the time is 0 to {MOST_YEARS:g} years")
    if ramp not in (-1, 0, 1):
        raise ValueError("the fresh water falls, stays or grows: -1, 0 or 1")

    def fresh(t: float) -> float:
        return min(FRESH_SV[1], max(FRESH_SV[0], sea.fresh_sv + ramp * RAMP_SV * t / 1000))

    pace = 2 * SALT_PSU * SVERDRUP_M3_S * YEAR_S / BOX_M3

    def rate(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        return (pace * (fresh(t) - carried_sv(sea, y[0])),)

    steps = math.ceil(years / STEP_YEARS)
    y: tuple[float, ...] = (salt_psu,)
    for i in range(steps):
        y = rk4(rate, i * years / steps, y, years / steps)
    return fresh(years), y[0]


@dataclass(frozen=True)
class OceancurrentFigures:
    flow_sv: float
    salt_psu: float
    #: The flow without any fresh water, and the weakest one that still holds by itself.
    thermal_sv: float
    weakest_sv: float
    #: Where the running state ends as fresh water is added, where the stopped one ends as it is taken away.
    stop_sv: float
    restart_sv: float
    #: The flows at rest: running, the tipping point, stopped.
    running_sv: float | None
    tipping_sv: float | None
    stopped_sv: float | None


def figures(sea: Sea, salt_psu: float) -> OceancurrentFigures:
    """The page's numbers for ``sea`` with ``salt_psu`` between its boxes."""
    _salt_ok(salt_psu)
    running, tipping, stopped = rests_sv(sea)
    thermal = FLOW_SV_K * sea.contrast_k
    return OceancurrentFigures(
        flow_sv=flow_sv(sea, salt_psu),
        salt_psu=salt_psu,
        thermal_sv=thermal,
        weakest_sv=(thermal - sea.mixing_sv) / 2,
        stop_sv=stop_sv(sea),
        restart_sv=restart_sv(sea),
        running_sv=running,
        tipping_sv=tipping,
        stopped_sv=stopped,
    )
