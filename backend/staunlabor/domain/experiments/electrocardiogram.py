"""Three views of one heart (the page ``ecg``): one electric arrow that turns and grows with every beat, and what three
electrodes on two arms and a leg make of it.

While the heart's muscle is being excited, the excited part and the part at rest are a source of electricity, one end plus,
one end minus. All of it together is drawn as one arrow in the plane of the chest, the heart vector. An ECG does not record the
arrow but voltages between electrodes.

**The electrodes** (:func:`potentials`). Right arm, left arm and left leg are taken as the corners of an equilateral triangle
with the heart at its centre, in a body that conducts alike everywhere: Einthoven's triangle (Malmivuo and Plonsey,
*Bioelectromagnetism*, chapter 15.1). At one distance from a small source the potential goes with the cosine of the angle to its
arrow, so a corner in the direction ``β`` has ``p·cos(α − β)/√3``. The ``√3`` is the choice of the arrow's unit: ``p`` is then the
voltage that a pair of electrodes lying along the arrow shows. Angles are the clinic's: 0° to the person's left, 90° to the feet.

**The leads** (:func:`leads`) are the differences: I = left arm − right arm, II = leg − right arm, III = leg − left arm. Out of the
corners' cosines comes ``p·cos(α − λ)`` with ``λ`` = 0°, 60° and 120°: the arrow's shadow on the triangle's side. That I + III = II
needs no triangle, it follows from the differences alone.

**The mean direction** (:func:`figures`) is that of the arrow added up over the whole spike (the QRS complex). It is read back
from the leads I and II alone, ``atan2(2·II − I, √3·I)`` (Novosel, Noll and Lüscher, 1999), as a device reads it: from the cables
as they are plugged in. Plugged in wrongly, the same heart gives another reading.

**The beat is made up.** Six bell curves in time (:data:`WAVES`), each with a direction, follow Klabunde's four stages of the
ventricles (away from the septum, to the tip, to the left arm, up to the base) with a small wave before and a broad one after;
sizes, widths and moments are chosen so that the spike lasts what it does in adults. No measured heart is behind them.

**What it leaves out.** A real trunk is no triangle, its lungs, muscles and bones conduct differently, the source moves and is
spread out, and the arrow also points forwards and backwards, which only the electrodes on the chest see. The whole beat is turned
as one here; in a real heart the three waves turn each on its own. No reading of this model says anything about a person's heart.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Cables = Literal["right", "arms", "right_leg", "left_leg"]
#: Which limb each cable (right arm, left arm, leg) hangs on: 0 the right arm, 1 the left arm, 2 the left leg.
PLUGS: dict[Cables, tuple[int, int, int]] = {
    "right": (0, 1, 2),
    "arms": (1, 0, 2),
    "right_leg": (2, 1, 0),
    "left_leg": (0, 2, 1),
}
#: The directions of right arm, left arm and left leg as seen from the heart, degrees.
CORNERS_DEG = (-150.0, -30.0, 90.0)
#: One beat, ms: 60 a minute.
BEAT_MS = 1000
#: The beat: the moment of each wave's middle, ms, its width (standard deviation), ms, its size, mV, and its direction,
#: degrees, before the whole beat is turned. First the atria, then the four stages of the ventricles, then their recovery.
WAVES = (
    (110.0, 20.0, 0.15, 60.0),
    (230.0, 8.0, 0.25, 180.0),
    (252.0, 10.0, 1.2, 75.0),
    (272.0, 10.0, 0.55, 10.0),
    (292.0, 8.0, 0.3, -100.0),
    (500.0, 45.0, 0.3, 55.0),
)
#: The waves of the ventricles' excitation, the spike: from the second to the fifth.
SPIKE = (1, 5)
#: The spike lasts while its arrow is longer than this share of its longest.
SPIKE_SHARE = 0.05


@dataclass(frozen=True)
class Setup:
    """The mean direction of the arrow, degrees (0 to the person's left, 90 to the feet), and how the cables are plugged."""

    axis_deg: float = 60.0
    cables: Cables = "right"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.axis_deg) and -180 <= self.axis_deg <= 180):
            raise ValueError("the direction is -180 to 180 degrees")
        if self.cables not in PLUGS:
            raise ValueError(f"the cables one of {', '.join(PLUGS)}")


@dataclass(frozen=True)
class Figures:
    #: Each lead's spike, up less down, as a share of what a lead along the mean direction would show: a cosine.
    shares: tuple[float, ...]
    #: The mean direction as read from the leads I and II, degrees, above -180 and up to 180.
    read_deg: float
    #: How far that is from the arrow's own, degrees, the short way round.
    off_deg: float
    #: The longest arrow, mV, when it comes, ms, and how long the spike lasts, ms.
    longest_mv: float
    longest_ms: int
    spike_ms: int


def _sum(t_ms: float, first: int, last: int) -> tuple[float, float]:
    """The arrow of some waves before the beat is turned: along to the person's left and down to the feet, mV."""
    x = y = 0.0
    for middle, width, size, direction in WAVES[first:last]:
        now = size * math.exp(-0.5 * ((t_ms - middle) / width) ** 2)
        x += now * math.cos(math.radians(direction))
        y += now * math.sin(math.radians(direction))
    return x, y


def _whole() -> tuple[float, float]:
    """The spike's arrow added up over time, before the beat is turned, mV·ms: a bell's area is size·width·√(2π)."""
    x = y = 0.0
    for _, width, size, direction in WAVES[SPIKE[0] : SPIKE[1]]:
        area = size * width * math.sqrt(2 * math.pi)
        x += area * math.cos(math.radians(direction))
        y += area * math.sin(math.radians(direction))
    return x, y


def _turned(setup: Setup, x: float, y: float) -> tuple[float, float]:
    """An arrow of the beat turned so that the spike's mean points along ``axis_deg``."""
    whole = _whole()
    turn = math.radians(setup.axis_deg) - math.atan2(whole[1], whole[0])
    c, s = math.cos(turn), math.sin(turn)
    return c * x - s * y, s * x + c * y


def arrow(setup: Setup, t_ms: float) -> tuple[float, float]:
    """The heart's arrow ``t_ms`` into the beat: to the person's left and down to the feet, mV."""
    if not (math.isfinite(t_ms) and 0 <= t_ms <= BEAT_MS):
        raise ValueError(f"a beat lasts {BEAT_MS} ms")
    return _turned(setup, *_sum(t_ms, 0, len(WAVES)))


def _potentials(x: float, y: float) -> tuple[float, ...]:
    corners = [math.radians(corner) for corner in CORNERS_DEG]
    return tuple((x * math.cos(corner) + y * math.sin(corner)) / math.sqrt(3) for corner in corners)


def _leads(setup: Setup, x: float, y: float) -> tuple[float, float, float]:
    limbs = _potentials(x, y)
    right, left, leg = (limbs[limb] for limb in PLUGS[setup.cables])
    return left - right, leg - right, leg - left


def potentials(setup: Setup, t_ms: float) -> tuple[float, ...]:
    """The potential at the right arm, the left arm and the left leg, mV, whatever cable hangs there."""
    return _potentials(*arrow(setup, t_ms))


def leads(setup: Setup, t_ms: float) -> tuple[float, float, float]:
    """What the leads I, II and III show, mV."""
    return _leads(setup, *arrow(setup, t_ms))


def shares(setup: Setup) -> tuple[float, ...]:
    """Each lead's spike, up less down over its whole time, as a share of what a lead along the mean direction would show."""
    whole = _whole()
    return tuple(lead / math.hypot(*whole) for lead in _leads(setup, *_turned(setup, *whole)))


def _read_deg(one: float, two: float) -> float:
    """The direction in the plane from the leads I and II; the seam at 180° is given from its upper side."""
    read = math.degrees(math.atan2(2 * two - one, math.sqrt(3) * one))
    return read + 360 if read <= -180 + 1e-9 else read


def figures(setup: Setup) -> Figures:
    seen = shares(setup)
    read = _read_deg(seen[0], seen[1])
    lengths = [math.hypot(*_sum(float(t), *SPIKE)) for t in range(BEAT_MS + 1)]
    longest = max(lengths)
    return Figures(
        shares=seen,
        read_deg=read,
        off_deg=abs((read - setup.axis_deg + 180) % 360 - 180),
        longest_mv=longest,
        longest_ms=lengths.index(longest),
        spike_ms=sum(length > SPIKE_SHARE * longest for length in lengths),
    )
