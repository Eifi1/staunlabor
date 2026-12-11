"""The electrostatic dance: beads of foam between a rubbed plastic plate and a
copper plate hop up and down, quickly at first, then ever slower, until they
lie still (the page ``dance``).

The exhibit: a plastic plate is rubbed with leather, which charges it, and
laid on a copper plate with a rim that keeps it a little above; in the gap
lie small pieces of polystyrene foam. They start to jump between the two
plates, many times a second, then slower and slower, and after a while they
lie still again, though the plate has not lost all its charge.

**Why they hop.** The rubbed plate's charge ``Q`` makes a field
``E = Q/(ε₀·A)`` across the gap down to the copper, which is earthed and
takes the opposite charge. A bead lying on the copper takes the copper's
charge: a conducting sphere touching a plane in the field ``E`` holds
``q = (2/3)·π³·ε₀·E·r²`` (Maxwell's solution: ``π²/6`` times the plane's own
charge on as much surface; B. R. Fish, MSc thesis, Tennessee 1967, Eq. (4);
P. M. Mednis, arXiv:0904.0760, Eq. (25), ``1.644·q₀``). Charged like the
copper, it is pushed up, and it leaves once the push at contact,
``F₀ = (ζ(3) + 1/6)·4π·ε₀·r²·E²``, ``1.3687·4π·ε₀·r²·E²`` (Aranson et
al., arXiv:cond-mat/9909459, Eq. (1); Mednis, Eq. (26), 1.368; Fish within
1 %), is more than its weight: ``E² > ρ·g·r/(3·1.3687·ε₀)`` (Mednis,
Eq. (28); Aranson et al., Eq. (2)). At the plastic plate
it takes the plate's sign, ``+q``, and is pushed back down; at the copper
``−q`` again, and up. Each round trip carries ``2q`` from the plate to the
copper (the ping-pong current ``I = 2q/Δt``, IPhO 2004, Theoretical Question
1), so the plate's charge runs down, the field weakens, and the beads hop
ever slower until they stop.

**The model.** Each bead a point in one dimension between the plates, its
lowest point from the copper (``0``) to the plate's underside less its
diameter, charged ``±q`` from its last touch. In flight
``m·dv/dt = −q·E − m·g − ½·ρ_air·c_d·π·r²·v·|v|``: a constant force and the
air's quadratic drag, solved exactly (the Riccati equation's ``tanh`` and
``tan`` with the addition theorems, ``log1p`` against cancellation), touch by
touch. A touch keeps ``e`` of the speed (the restitution) and gives the bead
the charge of the plane it touches at the field of that moment. At the
plastic plate the charge the bead exchanges, ``q_new − q_arriving``, leaves
the plate, which lowers ``E`` for every bead at once; at the copper the earth
supplies it. A bead lies on the copper (and takes its charge as ``E``
changes) until ``F₀`` exceeds its weight; one that falls back on the copper
with a rebound shorter than :data:`SHORTEST_HOP_S` lies still. With
:attr:`Box.held` the plate is wired to a supply that keeps its charge, as
the classroom's coated balls between a capacitor's plates.

**What it assumes for polystyrene.** Foam is an insulator, and the formulas
are a conductor's: the model takes each bead to conduct along its surface (a
film of moisture) well enough to take the full charge while it touches. Fish
says the formulas presuppose the contact lasts until the equilibrium charge is
reached, which good conductors do, while for materials with a finite
relaxation time the sphere "may be repelled … before the equilibrium charge is
transferred"; a ball stripped of its foil bounces "extremely slowly or stick[s]
to the one plate" (Sydney's "Ball in a Capacitor"). Real foam takes less and
later, so the real dance is slower and lasts longer than the model's. It also
takes the plastic plate's underside as a conductor where a bead touches it.

**What it leaves out.** The beads' charges in the gap acting on the field and
on one another, their sideways motion and their knocks; the plate's edge
(the gap is small against its width, so the field is the parallel plates');
their shapes (pieces, not spheres) and spin; the force near a plate, which
the model takes as ``q·E`` in flight and ``F₀`` only for a bead at rest;
charge leaking away through the air. The values are an illustrative box: 25
beads of 1.2 to 1.8 mm radius, foam of 20 kg/m³ (Wikipedia, "Polystyrene":
expanded polystyrene "11 to 32 kg/m³"), a restitution of 0.5, a plate of
20 cm by 20 cm charged to 100 nC, a gap of 3 cm; the museum states none.

**Why it is stepped touch by touch.** Between two touches every bead's push
is constant, so its flight is exact; only a touch of the plastic plate changes
the field, and with it every bead's push. :func:`advance` finds the next touch
of all beads, restarts each flight there and applies the touch, so a step of a
frame and a step of a second end in the same place.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The vacuum's permittivity, F/m (CODATA 2022), the air's taken as the same.
EPSILON_0 = 8.8541878188e-12

#: ``q/(ε₀·E·r²)`` of a conducting sphere touching a plane: ``4π·π²/6 = (2/3)·π³``
#: (Maxwell's solution, Fish 1967).
CHARGE_FACTOR = 2 / 3 * math.pi**3

#: Apéry's constant, ``ζ(3) = 1 + 1/2³ + 1/3³ + …``.
APERY = 1.2020569031595942

#: ``F₀/(4π·ε₀·r²·E²)``: the push on a conducting sphere at contact,
#: ``ζ(3) + 1/6`` (Aranson et al. 2000, Eq. (1), in Gaussian units' ``c·a²·E²``;
#: Mednis 2009, Eq. (26), ``1.368·q₀·E₀`` with ``q₀ = 4π·ε₀·r²·E₀``).
CONTACT_FACTOR = APERY + 1 / 6

#: Air at 20 °C, kg/m³, and a smooth sphere's drag coefficient (as the bouncing ball's).
AIR_DENSITY = 1.204
DRAG_COEFFICIENT = 0.47

#: The beads' radii run evenly from ``1 − SPREAD`` to ``1 + SPREAD`` times the
#: box's radius: pieces of foam are never alike, and alike beads would hop in step.
SPREAD = 0.2

#: A rebound on the copper whose hop, without the air, would last less than
#: this ends the bead's dance: the rest of its bounces, each half as long, is
#: a buzz of a fifth of a millisecond, and it lies still.
SHORTEST_HOP_S = 1e-4

#: Air's breakdown field, V/m: a plate charged more would spark, not dance.
BREAKDOWN_V_M = 3.0e6

#: The page's frame, s: the step :func:`run` takes, as the page does.
FRAME_S = 1 / 60

#: The longest run the engine takes, s.
MAX_DURATION_S = 120.0

#: Touches one step may hold at most: a guard against a step of minutes at the
#: dance's quickest, some 3000 touches a second.
MAX_TOUCHES = 2_000_000

#: The steady round trip: iterated until the speed leaving the copper changes
#: by less than this share, at most :data:`STEADY_ROUNDS` times.
STEADY_TOLERANCE = 1e-14
STEADY_ROUNDS = 400

#: Halvings of the field when the stop is sought between nought and the lift-off.
STOP_HALVINGS = 64


@dataclass(frozen=True)
class Box:
    #: ``Q``: the plastic plate's charge after rubbing (its sign does not matter).
    plate_charge_c: float = 100e-9
    #: The beads' middle radius; they run from 0.8 to 1.2 of it.
    radius_m: float = 0.0015
    #: From the copper to the plastic plate's underside.
    gap_m: float = 0.03
    #: The plate wired to a supply that keeps its charge, as a capacitor's.
    held: bool = False
    #: With the air's drag; without it, as in a vacuum.
    air: bool = True
    beads: int = 25
    #: ``A``: the plastic plate, 20 cm by 20 cm.
    plate_area_m2: float = 0.04
    #: ``ρ``: expanded polystyrene, some 20 kg/m³ (an assumption).
    foam_kg_m3: float = 20.0
    #: ``e``: the share of its speed a bead keeps at a touch (an assumption).
    restitution: float = 0.5

    def __post_init__(self) -> None:
        if not 2e-4 <= self.radius_m <= 5e-3:
            raise ValueError("the beads' middle radius is between 0.2 mm and 5 mm")
        if not 2 * (1 + SPREAD) * self.radius_m + 1e-3 <= self.gap_m <= 0.1:
            raise ValueError("the gap leaves the largest bead a millimetre to hop and is at most 10 cm")
        if not (isinstance(self.beads, int) and 1 <= self.beads <= 60):
            raise ValueError("between 1 and 60 beads")
        if not 1e-3 <= self.plate_area_m2 <= 1.0:
            raise ValueError("the plate is between 10 cm² and 1 m²")
        if not 5.0 <= self.foam_kg_m3 <= 8000.0:
            raise ValueError("a bead's density is between 5 and 8000 kg/m³, foam to steel")
        if not 0.0 <= self.restitution <= 0.95:
            raise ValueError("a touch keeps between nothing and 95 % of the speed")
        if not 0 < self.plate_charge_c <= BREAKDOWN_V_M * EPSILON_0 * self.plate_area_m2:
            raise ValueError("the plate holds more than nothing and less than sparks across the gap")


def radii_m(box: Box) -> tuple[float, ...]:
    """The beads' radii, smallest first, evenly from 0.8 to 1.2 of the box's."""
    n = box.beads
    if n == 1:
        return (box.radius_m,)
    return tuple(box.radius_m * (1 - SPREAD + 2 * SPREAD * k / (n - 1)) for k in range(n))


def mass_kg(box: Box, radius_m: float) -> float:
    """``m = (4/3)·π·r³·ρ``."""
    return 4 / 3 * math.pi * radius_m**3 * box.foam_kg_m3


def drag_per_m(box: Box, radius_m: float) -> float:
    """``k = ρ_air·c_d·π·r²/(2m)``: the drag's deceleration is ``k·v²``; nought without air."""
    if not box.air:
        return 0.0
    return AIR_DENSITY * DRAG_COEFFICIENT * math.pi * radius_m**2 / (2 * mass_kg(box, radius_m))


def travel_m(box: Box, radius_m: float) -> float:
    """How far a bead's lowest point rises from the copper to the plate: the gap less its diameter."""
    return box.gap_m - 2 * radius_m


def field_v_m(box: Box, plate_c: float) -> float:
    """``E = Q/(ε₀·A)``: the plate's field across the gap down to the earthed copper."""
    return plate_c / (EPSILON_0 * box.plate_area_m2)


def bead_charge_c(radius_m: float, field: float) -> float:
    """``q = (2/3)·π³·ε₀·E·r²``: what a bead takes touching a plate, its size."""
    return CHARGE_FACTOR * EPSILON_0 * field * radius_m**2


def contact_force_n(radius_m: float, field: float) -> float:
    """``F₀ = (ζ(3) + 1/6)·4π·ε₀·r²·E²``: the field's push on a bead lying on a plate."""
    return CONTACT_FACTOR * 4 * math.pi * EPSILON_0 * radius_m**2 * field**2


def lift_field_v_m(box: Box, radius_m: float) -> float:
    """``E`` at which ``F₀`` is the weight: ``√(ρ·g·r/(3·(ζ(3) + 1/6)·ε₀))``."""
    return math.sqrt(mass_kg(box, radius_m) * G / (CONTACT_FACTOR * 4 * math.pi * EPSILON_0 * radius_m**2))


def balance_field_v_m(box: Box, radius_m: float) -> float:
    """``E`` at which ``q·E`` is the weight, ``√(2ρ·g·r/(π²·ε₀))``: a bead in
    flight is pushed up harder than it weighs above it, though it would not
    leave the copper from rest below :func:`lift_field_v_m`."""
    return math.sqrt(mass_kg(box, radius_m) * G / (CHARGE_FACTOR * EPSILON_0 * radius_m**2))


# ── one flight: a constant force and the air's quadratic drag ───────────────
#
# ``A`` the force per mass along its own direction, ``k`` the drag per metre,
# ``V = √(A/k)`` the terminal speed, ``u = w/V`` a speed in its units and
# ``s = A·t/V``. Along the force ``du/ds = 1 − u²``: ``u = (u₀ + tanh s)/(1 + u₀·tanh s)``
# and the distance ``ln(cosh s + u₀·sinh s)/k``, for ``u₀`` above 1 as well.
# Against it ``du/ds = −1 − u²``: ``u = (u₀ − tan s)/(1 + u₀·tan s)`` up to the
# turn at ``s = atan u₀``, the distance ``ln(cos s + u₀·sin s)/k``.


def _along(w0: float, a: float, k: float, t: float) -> tuple[float, float]:
    """``(distance, speed)`` after ``t`` moving with the force at ``w0`` (≥ 0)."""
    if k == 0.0:
        return w0 * t + a * t * t / 2, w0 + a * t
    terminal = math.sqrt(a / k)
    u0 = w0 / terminal
    s = a * t / terminal
    th = math.tanh(s)
    distance = math.log1p(2 * math.sinh(s / 2) ** 2 + u0 * math.sinh(s)) / k
    return distance, terminal * (u0 + th) / (1 + u0 * th)


def _along_time(w0: float, a: float, k: float, distance: float) -> float:
    """How long moving with the force from ``w0`` takes to cover ``distance``."""
    if k == 0.0:
        return 2 * distance / (w0 + math.sqrt(w0 * w0 + 2 * a * distance))
    terminal = math.sqrt(a / k)
    u0 = w0 / terminal
    m = math.expm1(k * distance)
    grown = m * (m + 2)
    # cosh s + u₀·sinh s = 1 + m, for e^s; the root that grows from s = 0.
    return terminal / a * math.log1p((m + grown / (math.sqrt(grown + u0 * u0) + u0)) / (1 + u0))


def _turn(w0: float, a: float, k: float) -> tuple[float, float]:
    """``(time, distance)`` moving against the force from ``w0`` until it stands."""
    if k == 0.0:
        return w0 / a, w0 * w0 / (2 * a)
    terminal = math.sqrt(a / k)
    u0 = w0 / terminal
    return terminal / a * math.atan(u0), math.log1p(u0 * u0) / (2 * k)


def _against(w0: float, a: float, k: float, t: float) -> tuple[float, float]:
    """``(distance, speed)`` after ``t``, before the turn, moving against the force."""
    if k == 0.0:
        return w0 * t - a * t * t / 2, w0 - a * t
    terminal = math.sqrt(a / k)
    u0 = w0 / terminal
    s = a * t / terminal
    tn = math.tan(s)
    distance = math.log1p(u0 * math.sin(s) - 2 * math.sin(s / 2) ** 2) / k
    return distance, terminal * (u0 - tn) / (1 + u0 * tn)


def _against_time(w0: float, a: float, k: float, distance: float) -> float:
    """How long moving against the force from ``w0`` takes to cover ``distance``
    (no more than it goes before turning)."""
    if k == 0.0:
        return 2 * distance / (w0 + math.sqrt(max(0.0, w0 * w0 - 2 * a * distance)))
    terminal = math.sqrt(a / k)
    u0 = w0 / terminal
    m = math.expm1(k * distance)
    # cos s + u₀·sin s = 1 + m with tan(s/2) = T: the smaller root.
    return 2 * terminal / a * math.atan(m / (u0 + math.sqrt(max(0.0, u0 * u0 - m * (m + 2)))))


def _coast(v: float, k: float, t: float) -> tuple[float, float]:
    """``(displacement, velocity)`` after ``t`` with no force but the air's."""
    if k == 0.0:
        return v * t, v
    w = abs(v)
    return math.copysign(math.log1p(k * w * t) / k, v), v / (1 + k * w * t)


def move(y: float, v: float, a: float, k: float, t: float) -> tuple[float, float]:
    """``(y, v)`` after ``t`` from height ``y`` at the upward speed ``v``, the
    upward acceleration ``a`` and the drag ``k``, no plate in the way."""
    if t == 0.0:
        return y, v
    if a == 0.0:
        dy, v1 = _coast(v, k, t)
        return y + dy, v1
    sign = 1.0 if a > 0 else -1.0
    strength = abs(a)
    if v * sign >= 0:
        distance, w = _along(abs(v), strength, k, t)
        return y + sign * distance, sign * w
    turn_s, turn_m = _turn(abs(v), strength, k)
    if t <= turn_s:
        distance, w = _against(abs(v), strength, k, t)
        return y - sign * distance, -sign * w
    distance, w = _along(0.0, strength, k, t - turn_s)
    return y - sign * turn_m + sign * distance, sign * w


def to_plate(y: float, v: float, a: float, k: float, travel: float) -> tuple[float, bool]:
    """``(time, top)``: how long until the bead touches a plate, and whether it
    is the plastic plate above (``travel`` up) or the copper below (``0``)."""
    if a == 0.0:
        if v == 0.0:
            return math.inf, False
        ahead = travel - y if v > 0 else y
        w = abs(v)
        return (ahead / w if k == 0.0 else math.expm1(k * ahead) / (k * w)), v > 0
    up = a > 0
    strength = abs(a)
    ahead = travel - y if up else y
    behind = y if up else travel - y
    if v == 0.0 or (v > 0) == up:
        return _along_time(abs(v), strength, k, ahead), up
    w0 = abs(v)
    turn_s, turn_m = _turn(w0, strength, k)
    if turn_m >= behind:
        return _against_time(w0, strength, k, behind), not up
    return turn_s + _along_time(0.0, strength, k, ahead + turn_m), up


# ── the dance ───────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Dance:
    #: The plastic plate's charge now.
    plate_c: float
    #: Each bead's lowest point over the copper, m (``0`` on it), smallest bead first.
    heights_m: tuple[float, ...]
    #: Upward.
    speeds_m_s: tuple[float, ...]
    #: Signed: the plate's sign positive.
    charges_c: tuple[float, ...]
    #: Lying on the copper, its charge the copper's at the field of the moment.
    resting: tuple[bool, ...]
    #: The beads' touches of the plastic plate since the start: round trips.
    hops: int
    #: The charge the beads have taken from the plate since the start (with the
    #: plate held, the supply's).
    carried_c: float


def start(box: Box) -> Dance:
    """The rubbed plate laid on: every bead on the copper, holding its charge."""
    field = field_v_m(box, box.plate_charge_c)
    radii = radii_m(box)
    return Dance(
        plate_c=box.plate_charge_c,
        heights_m=(0.0,) * len(radii),
        speeds_m_s=(0.0,) * len(radii),
        charges_c=tuple(-bead_charge_c(r, field) for r in radii),
        resting=(True,) * len(radii),
        hops=0,
        carried_c=0.0,
    )


class _Step:
    """One step's bookkeeping, for :func:`advance`: each bead's flight since
    its last change (from ``ys``, ``vs`` at ``since``, its push ``accs``), when
    it next touches a plate and which; the plate's charge and field."""

    def __init__(self, box: Box, dance: Dance) -> None:
        self.box = box
        self.radii = radii_m(box)
        n = len(self.radii)
        if len(dance.heights_m) != n:
            raise ValueError("the dance has another number of beads than the box")
        self.masses = [mass_kg(box, r) for r in self.radii]
        self.drags = [drag_per_m(box, r) for r in self.radii]
        self.travels = [travel_m(box, r) for r in self.radii]
        self.plate = dance.plate_c
        self.field = field_v_m(box, self.plate)
        self.hops = dance.hops
        self.carried = dance.carried_c
        self.charges = list(dance.charges_c)
        self.resting = list(dance.resting)
        self.since = [0.0] * n
        self.ys = list(dance.heights_m)
        self.vs = list(dance.speeds_m_s)
        self.accs = [0.0] * n
        self.hits = [math.inf] * n
        self.tops = [False] * n
        for i in range(n):
            if self.resting[i]:
                self.ys[i], self.vs[i] = 0.0, 0.0
                self.lie_or_lift(i, 0.0)
            else:
                self.aim(i, 0.0)

    def aim(self, i: int, now: float) -> None:
        """The bead's push from its charge and weight, and its next touch."""
        self.accs[i] = -self.charges[i] * self.field / self.masses[i] - G
        wait, top = to_plate(self.ys[i], self.vs[i], self.accs[i], self.drags[i], self.travels[i])
        self.hits[i] = now + wait
        self.tops[i] = top

    def lie_or_lift(self, i: int, now: float) -> None:
        """A bead on the copper takes the copper's charge, and leaves it once
        the push at contact outweighs it."""
        self.charges[i] = -bead_charge_c(self.radii[i], self.field)
        if contact_force_n(self.radii[i], self.field) > self.masses[i] * G:
            self.resting[i] = False
            self.since[i], self.ys[i], self.vs[i] = now, 0.0, 0.0
            self.aim(i, now)

    def rebase(self, i: int, now: float) -> None:
        """The bead's flight restarted at ``now``, where it is, for a new push."""
        y, v = move(self.ys[i], self.vs[i], self.accs[i], self.drags[i], now - self.since[i])
        self.since[i], self.ys[i], self.vs[i] = now, min(max(y, 0.0), self.travels[i]), v
        self.aim(i, now)

    def next_touch(self) -> tuple[int, float]:
        """The flying bead that touches first, and when; the lowest number on a tie."""
        who, first = -1, math.inf
        for i, hit in enumerate(self.hits):
            if not self.resting[i] and hit < first:
                who, first = i, hit
        return who, first

    def touch(self, who: int, now: float) -> None:
        _, arriving = move(self.ys[who], self.vs[who], self.accs[who], self.drags[who], now - self.since[who])
        self.since[who] = now
        if self.tops[who]:
            self.touch_plate(who, now, abs(arriving))
        else:
            self.touch_copper(who, now, abs(arriving))

    def touch_plate(self, who: int, now: float, arriving: float) -> None:
        """The bead exchanges its charge for the plate's sign and bounces
        down; the plate, unless held, loses what it gave, and every bead's
        push changes with the field."""
        taken = bead_charge_c(self.radii[who], self.field) - self.charges[who]
        self.charges[who] += taken
        self.hops += 1
        self.carried += taken
        self.ys[who], self.vs[who] = self.travels[who], -self.box.restitution * arriving
        if self.box.held:
            self.aim(who, now)
            return
        self.plate -= taken
        self.field = field_v_m(self.box, self.plate)
        for i in range(len(self.radii)):
            if self.resting[i]:
                self.lie_or_lift(i, now)
            elif i == who:
                self.aim(i, now)
            else:
                self.rebase(i, now)

    def touch_copper(self, who: int, now: float, arriving: float) -> None:
        """The bead takes the copper's charge and bounces up, or, too slow to
        hop for longer than :data:`SHORTEST_HOP_S` against its weight, lies still."""
        self.charges[who] = -bead_charge_c(self.radii[who], self.field)
        self.ys[who], self.vs[who] = 0.0, self.box.restitution * arriving
        push = -self.charges[who] * self.field / self.masses[who] - G
        if push <= 0 and 2 * self.vs[who] <= SHORTEST_HOP_S * -push:
            self.resting[who] = True
            self.vs[who] = 0.0
            self.hits[who] = math.inf
            self.lie_or_lift(who, now)
            return
        self.aim(who, now)

    def end(self, dt_s: float) -> Dance:
        heights, speeds = [], []
        for i in range(len(self.radii)):
            if self.resting[i]:
                heights.append(0.0)
                speeds.append(0.0)
                continue
            y, v = move(self.ys[i], self.vs[i], self.accs[i], self.drags[i], dt_s - self.since[i])
            heights.append(min(max(y, 0.0), self.travels[i]))
            speeds.append(v)
        return Dance(
            plate_c=self.plate,
            heights_m=tuple(heights),
            speeds_m_s=tuple(speeds),
            charges_c=tuple(self.charges),
            resting=tuple(self.resting),
            hops=self.hops,
            carried_c=self.carried,
        )


def advance(box: Box, dance: Dance, dt_s: float) -> Dance:
    """The dance ``dt_s`` later, exactly, touch by touch: each bead flies
    from its last touch at its own constant push until it touches a plate;
    a touch at the plastic plate lowers the field for every bead at once,
    unless the plate is held."""
    if not dt_s >= 0:
        raise ValueError("a step goes forwards in time")
    step = _Step(box, dance)
    for _ in range(MAX_TOUCHES):
        who, when = step.next_touch()
        if who < 0 or when > dt_s:
            return step.end(dt_s)
        step.touch(who, when)
    raise ValueError("too many touches in one step; take shorter steps")


@dataclass(frozen=True)
class DanceRun:
    #: The frames' times, the start's first, s.
    times_s: tuple[float, ...]
    plate_c: tuple[float, ...]
    #: Round trips so far, all beads together.
    hops: tuple[int, ...]
    #: The charge taken from the plate so far.
    carried_c: tuple[float, ...]
    #: How many beads are off the copper or hopping.
    dancing: tuple[int, ...]
    #: The dance at the end.
    last: Dance


def run(box: Box, duration_s: float, step_s: float = FRAME_S, dance: Dance | None = None) -> DanceRun:
    """The dance from ``dance`` (the rubbed plate laid on, unless given),
    stepped as the page steps it, ``step_s`` a frame, the last one shortened
    to end on ``duration_s``."""
    if not 0 < step_s <= 1:
        raise ValueError("a frame lasts more than nothing and at most a second")
    if not 0 <= duration_s <= MAX_DURATION_S:
        raise ValueError("a run lasts at most two minutes")
    state = start(box) if dance is None else dance
    times, plates, hops, carried, dancing = [0.0], [state.plate_c], [state.hops], [state.carried_c], []
    dancing.append(sum(1 for r in state.resting if not r))
    frames = math.ceil(duration_s / step_s - 1e-9)
    for f in range(frames):
        begin = f * step_s
        dt = min(step_s, duration_s - begin)
        state = advance(box, state, dt)
        times.append(begin + dt)
        plates.append(state.plate_c)
        hops.append(state.hops)
        carried.append(state.carried_c)
        dancing.append(sum(1 for r in state.resting if not r))
    return DanceRun(tuple(times), tuple(plates), tuple(hops), tuple(carried), tuple(dancing), state)


# ── one bead at a held field ────────────────────────────────────────────────


@dataclass(frozen=True)
class Steady:
    #: From the copper to the plate, and back, s.
    up_s: float
    down_s: float
    #: Round trips a second, ``1/(up + down)``.
    rate_per_s: float
    #: ``I = 2q/Δt``: the charge one bead carries a second.
    current_a: float
    #: Leaving the copper, and arriving at the plate, m/s.
    leaves_m_s: float
    arrives_m_s: float


def _no_air_leaving(box: Box, radius_m: float, field: float) -> float | None:
    """The speed a bead leaves the copper with, round trip after round trip,
    without the air: ``K = e²/(1 − e²)·q·E·s + e²/(1 + e²)·m·g·s`` (IPhO 2004,
    T1 (d6), ``q·V`` there ``q·E·s`` here); ``None`` if, so, it cannot reach
    the plate."""
    m = mass_kg(box, radius_m)
    s = travel_m(box, radius_m)
    work = bead_charge_c(radius_m, field) * field * s
    e2 = box.restitution**2
    kinetic = e2 / (1 - e2) * work + e2 / (1 + e2) * m * G * s
    if kinetic + work - m * G * s < 0:
        return None
    return math.sqrt(2 * kinetic / m)


def steady(box: Box, radius_m: float, field: float) -> Steady | None:
    """A bead of ``radius_m`` hopping at the held field ``field`` once its
    round trips repeat, or ``None`` where it cannot keep reaching the plate.
    Found from the hopping side: from the round trip without air, which the
    air only slows, round trip after round trip until it repeats."""
    leaving = _no_air_leaving(box, radius_m, field)
    if leaving is None:
        return None
    m = mass_kg(box, radius_m)
    k = drag_per_m(box, radius_m)
    s = travel_m(box, radius_m)
    q = bead_charge_c(radius_m, field)
    up_a = q * field / m - G
    down_a = -q * field / m - G
    e = box.restitution
    for _ in range(STEADY_ROUNDS):
        up_s, top = to_plate(0.0, leaving, up_a, k, s)
        if not top:
            return None
        _, arrives = move(0.0, leaving, up_a, k, up_s)
        down_s, _ = to_plate(s, -e * abs(arrives), down_a, k, s)
        _, lands = move(s, -e * abs(arrives), down_a, k, down_s)
        nxt = e * abs(lands)
        settled = abs(nxt - leaving) <= STEADY_TOLERANCE * leaving
        leaving = nxt
        if settled:
            break
    up_s, top = to_plate(0.0, leaving, up_a, k, s)
    if not top:
        return None
    _, arrives = move(0.0, leaving, up_a, k, up_s)
    down_s, _ = to_plate(s, -e * abs(arrives), down_a, k, s)
    period = up_s + down_s
    return Steady(
        up_s=up_s,
        down_s=down_s,
        rate_per_s=1 / period,
        current_a=2 * q / period,
        leaves_m_s=leaving,
        arrives_m_s=abs(arrives),
    )


def stop_field_v_m(box: Box, radius_m: float) -> float:
    """The weakest held field at which a hopping bead of ``radius_m`` keeps
    reaching the plate: below it its dance ends. Halved between nought and
    the lift-off field, at which it hops from rest."""
    low, high = 0.0, lift_field_v_m(box, radius_m)
    for _ in range(STOP_HALVINGS):
        middle = (low + high) / 2
        if steady(box, radius_m, middle) is None:
            low = middle
        else:
            high = middle
    return high


@dataclass(frozen=True)
class DanceFigures:
    #: ``E₀``: the rubbed plate's field.
    field_v_m: float
    #: The middle bead's mass and its charge at ``E₀``.
    bead_kg: float
    bead_c: float
    #: The middle bead: the field and the plate's charge that lift it from rest,
    #: that hold it up in flight, and below which its hopping stops.
    lift_field_v_m: float
    lift_c: float
    balance_field_v_m: float
    stop_field_v_m: float
    stop_c: float
    #: The plate's charge that lifts the smallest bead, and the largest.
    first_lift_c: float
    last_lift_c: float
    #: The middle bead's first flight from rest on the copper to the plate at ``E₀``,
    #: ``None`` if ``E₀`` does not lift it.
    across_s: float | None
    #: The middle bead hopping at ``E₀`` held: round trips a second and its current.
    rate_per_s: float | None
    current_a: float | None


def figures(box: Box) -> DanceFigures:
    field = field_v_m(box, box.plate_charge_c)
    r = box.radius_m
    m = mass_kg(box, r)
    lift = lift_field_v_m(box, r)
    stop = stop_field_v_m(box, r)
    per_field = EPSILON_0 * box.plate_area_m2
    radii = radii_m(box)
    across = None
    if field > lift:
        accel = bead_charge_c(r, field) * field / m - G
        across, _ = to_plate(0.0, 0.0, accel, drag_per_m(box, r), travel_m(box, r))
    hopping = steady(box, r, field)
    return DanceFigures(
        field_v_m=field,
        bead_kg=m,
        bead_c=bead_charge_c(r, field),
        lift_field_v_m=lift,
        lift_c=lift * per_field,
        balance_field_v_m=balance_field_v_m(box, r),
        stop_field_v_m=stop,
        stop_c=stop * per_field,
        first_lift_c=lift_field_v_m(box, radii[0]) * per_field,
        last_lift_c=lift_field_v_m(box, radii[-1]) * per_field,
        across_s=across,
        rate_per_s=None if hopping is None else hopping.rate_per_s,
        current_a=None if hopping is None else hopping.current_a,
    )
