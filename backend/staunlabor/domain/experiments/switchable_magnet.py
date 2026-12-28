"""Switching a permanent magnet off (the page ``magnetswitch``): two magnets in one iron body, one of them turned.

**The device.** Two round discs, magnetised across, lie on top of each other between two iron pole shoes; slits of a non-magnetic metal
keep the shoes apart. The lower disc is fixed, the upper one is turned by a knob. With their poles over like poles both feed the
same shoes, and the flux goes down through the steel plate below: on. Turned by 180° each feeds what the other takes back: off. So F.
Kocijan and P. Underwood's patent (EP 1 243 006 B1) and the "pin configuration" of F. Rochat and others (EPFL, CLAWAR 2010).

**The model.** A magnetic circuit with one drop, ``U``, between the two shoes (Wikipedia, "Magnetic circuit": flux is that drop times
the permeance ``μ₀·μ_r·A/l``). Each magnet drives ``Φ_r = B_r·D·h`` into the shoes, the turned one only the part ``cos θ`` that points from
shoe to shoe, and everything the shoes have between them shares ``Φ_r·(1 + cos θ)``: the magnets themselves, the slits, and the way
through the plate, two air gaps in a row. The gaps' field pulls with ``B²·A/(2μ₀)`` a pole face (Wikipedia, "Electromagnet").

**Derived here.** ``1 + cos θ = 2·cos²(θ/2)``, so the pull is ``F₀·cos⁴(θ/2)``. The field's energy is ``Φ²/(2P)``; its slope with the
angle is the moment on the turned magnet, ``U·Φ_r·sin θ``, always towards off. Turning on takes ``2·Φ_r²/P``.

**Assumed here:** every measure of the body, the magnets as blocks as long as a round disc is on average (``π·D/4``), ``μ_r = 1.05``.

**Left out:** the iron itself, which never saturates here and takes no drop, so a thin sheet, which holds less in truth, holds as
well as a thick plate; the field that bulges out of the gaps; how the flux finds its way at angles in between; friction; magnets that are
not quite alike, which leave a small pull at off; that heat or an opposing field can weaken a magnet for good.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The magnetic constant, N/A², and standard gravity, m/s².
MU0 = 4e-7 * math.pi
G0 = 9.80665
#: The body, m: a square block with a round bore; the slits between the shoes; one magnet's height.
BLOCK_M = 0.036
BORE_M = 0.020
SLIT_M = 0.004
MAGNET_M = 0.010
#: How much better than air the magnets' own material carries a further field.
MU_R = 1.05

ANGLE_DEG = (0.0, 180.0)
GAP_MM = (0.05, 3.0)
REMANENCE_T = (0.2, 1.3)
LOAD_KG = (1.0, 40.0)


@dataclass(frozen=True)
class Setup:
    """How far the upper magnet is turned from "on", degrees; the gap between each pole and the plate, mm; the magnets' remanence, T;
    the mass that hangs on the plate, the plate counted in, kg."""

    angle_deg: float = 0.0
    gap_mm: float = 0.2
    remanence_t: float = 1.2
    load_kg: float = 10.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the angle, degrees,", self.angle_deg, ANGLE_DEG),
            ("the gap, mm,", self.gap_mm, GAP_MM),
            ("the remanence, T,", self.remanence_t, REMANENCE_T),
            ("the load, kg,", self.load_kg, LOAD_KG),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class MagnetswitchFigures:
    #: What one magnet drives by itself, Wb; what goes through the fixed one, the turned one (from shoe to shoe) and the plate.
    source_wb: float
    fixed_wb: float
    turned_wb: float
    plate_wb: float
    #: The drop between the shoes, A; the field in the gaps, T; one pole's face, m².
    drop_a: float
    gap_t: float
    face_m2: float
    #: The pull on the plate, N, now and turned fully on; the mass whose weight it is, kg; the load's weight, N.
    pull_n: float
    most_pull_n: float
    pull_kg: float
    weight_n: float
    holds: bool
    #: The angle at which the load falls, degrees; None where it does not even hold fully on.
    release_deg: float | None
    #: The magnet's moment towards "off", Nm, on the plate and with no plate there; its greatest value on each, at 60°.
    moment_nm: float
    air_moment_nm: float
    peak_nm: float
    air_peak_nm: float
    #: The work of turning it on, J, on the plate and in the air.
    work_j: float
    air_work_j: float


def figures(s: Setup) -> MagnetswitchFigures:
    angle = math.radians(s.angle_deg)
    source = s.remanence_t * BORE_M * MAGNET_M
    # The permeances, H: both magnets, the two slits, the way through the plate with its two gaps in a row.
    magnets = 2 * MU0 * MU_R * BORE_M * MAGNET_M / (math.pi * BORE_M / 4)
    slits = MU0 * 2 * MAGNET_M * (BLOCK_M - BORE_M) / SLIT_M
    face = (BLOCK_M**2 - math.pi * BORE_M**2 / 4 - SLIT_M * (BLOCK_M - BORE_M)) / 2
    path = 2 * s.gap_mm / 1000
    plate = MU0 * face / path
    air = magnets + slits
    whole = air + plate

    drop = source * (1 + math.cos(angle)) / whole
    gap = MU0 * drop / path
    # Two faces, each B²·A/(2·μ₀).
    pull = gap**2 * face / MU0
    most = (MU0 * 2 * source / whole / path) ** 2 * face / MU0
    weight = s.load_kg * G0
    turn = source**2 * math.sin(angle) * (1 + math.cos(angle))
    peak = source**2 * 3 * math.sqrt(3) / 4
    return MagnetswitchFigures(
        source_wb=source,
        fixed_wb=source - magnets / 2 * drop,
        turned_wb=source * math.cos(angle) - magnets / 2 * drop,
        plate_wb=plate * drop,
        drop_a=drop,
        gap_t=gap,
        face_m2=face,
        pull_n=pull,
        most_pull_n=most,
        pull_kg=pull / G0,
        weight_n=weight,
        holds=pull >= weight,
        release_deg=math.degrees(2 * math.acos((weight / most) ** 0.25)) if weight <= most else None,
        moment_nm=turn / whole,
        air_moment_nm=turn / air,
        peak_nm=peak / whole,
        air_peak_nm=peak / air,
        work_j=2 * source**2 / whole,
        air_work_j=2 * source**2 / air,
    )
