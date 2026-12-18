"""The tablecloth trick: a cloth pulled from under a dish, fast enough that the
dish stays, or so slowly that it comes along and falls off the table.

The dish stands on the cloth, the cloth's far edge ``L`` behind it and the
table's edge, over which the cloth is pulled, ``D`` in front of it. A hand
pulls the cloth away at a steady speed ``v``, at once (the jerk itself is
taken as sudden, as the problem «Zaubertrick» of the German selection for the
International Physics Olympiad 2024 takes it: "da die Tischdecke abrupt mit
einer konstanten Geschwindigkeit unter der Vase weggezogen wird"). Its numbers
and every formula below are that problem's solution's (Stefan Petersen, as of
11 July 2025), worked for a cloth as big as a round table and a vase in its
middle (``L = D = R``) and written here for any ``L`` and ``D``.

**The friction** (:func:`cloth_accel`). While the cloth slides under the dish,
kinetic friction pulls the dish along with ``μ_D·m·g``, whatever the speed of
the sliding (Coulomb's law of friction, Wikipedia's "Friction": "Kinetic
friction is independent of the sliding velocity") and in proportion to the
dish's weight (Amontons' first law): the dish speeds up at ``μ_D·g`` whatever
its mass. On the bare table it brakes at ``μ_T·g`` until it stops.

**Leaving the cloth** (:func:`leave_s`). The cloth runs ``v·t``, the dish
``½·μ_D·g·t²``; the cloth's far edge has passed under the dish when the
difference is ``L``: ``t₁ = 2L/(v + √(v² − 2·μ_D·g·L))``, the smaller root
(the solution's eq. 1.6, its "−" root, written so that a fast pull loses no
digits). Below ``v = √(2·μ_D·g·L)`` there is no such time: the dish reaches the
cloth's speed first, and from then on the cloth only has to hold it, which it
does, and it rides along off the table (the solution's κ < 1).

**The impulse.** The friction acts only while the cloth slides under the dish;
its impulse ``μ_D·m·g·t₁`` is the momentum the dish leaves the cloth with,
``m·u``, ``u = μ_D·g·t₁``. A faster pull shortens ``t₁`` and so the push;
the force stays the same.

**The slide** (:func:`slide_m`). On the cloth ``½·μ_D·g·t₁²``, then on the table
``u²/(2·μ_T·g)``: together ``(u²/2g)·(1/μ_D + 1/μ_T)`` (eq. 1.11). Fast,
``t₁ → L/v`` and the slide falls with the square of the speed. The least speed
for a slide of at most ``s`` (:func:`speed_for_m_s`) inverts it:
``t* = √(2s/(μ_D·g·(1 + μ_D/μ_T)))``, ``v = L/t* + μ_D·g·t*/2`` (eq. 1.8 with
``s = D = R``); for ``s`` past ``L·(1 + μ_D/μ_T)``, as far as any dish that
leaves the cloth slides, it is the speed at which it leaves the cloth at all.

**Whether an edge lifts** (:func:`lifts`). The friction acts at the dish's
foot, its weight and its inertia at its centre of mass ``h`` above it: the
normal force shifts by ``μ·h`` to hold it upright, and the dish begins to tip
when that is more than its foot's half width ``r`` (Mechanics Map, "Slipping
vs. Tipping": "A body will tip over when the normal force can no longer
redistribute itself any further"): ``μ·h > r``, on the cloth backwards, on the
table forwards. Derived; whether it then falls over the engine does not say.

**The course** (:func:`course`, :func:`at`). Every phase has a constant
acceleration: slipping on the cloth ``μ_D·g``, riding along none, sliding on the
table ``−μ_T·g``, falling off the table's edge ``g`` downwards to the floor
0.75 m below. Each is the motion with constant acceleration in closed form, and
each change (the cloth's edge, the speeds equal, the table's edge, the stop,
the floor) the root of a quadratic: no time steps.

**The page's table** (:class:`Tablecloth`). The cloth's friction 0.16, UCSB's
rough measurement of a plate on its lecture tablecloth (a piece of bedsheet:
"μ_s = 0.19 and μ_k = 0.16"); the table's 0.4 and the dish's 40 cm from the
cloth's far edge and from the table's edge are assumed (0.4 is the olympiad
problem's example). The dishes (:data:`DISHES`) are assumed too: a dinner plate
on a foot ring 18 cm across, a tumbler of water, a full wine bottle.

**What it leaves out.** How the hand gets the cloth up to speed (a real jerk
takes some milliseconds, in which the cloth is slower and the friction pushes
longer); static friction, which the sudden jerk breaks at once (UCSB's
0.19); the cloth's mass, stretch and folds (a fold pushes the dish's side);
the pull's angle over the table's edge; a dish tipping over, beyond whether an
edge lifts; water sloshing in the glass; a dish's rolling, bouncing or
breaking; the air.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: The page's question: a dish that moves less than 2 cm.
TARGET_M = 0.02
#: How far the dish falls from the table's top to the floor (assumed).
DROP_M = 0.75
#: A relative hair: what a rounding may leave over a limit the engine itself found.
HAIR = 1e-12

#: The bounds: the pull, both frictions, both distances.
SPEED_M_S = (0.1, 20.0)
MU = (0.02, 1.0)
LENGTH_M = (0.02, 1.5)


@dataclass(frozen=True)
class Dish:
    #: m: its mass with what it holds.
    mass_kg: float
    #: r: from its middle to the rim of its foot.
    base_m: float
    #: h: its centre of mass above the cloth.
    height_m: float


#: The page's dishes (assumed): a dinner plate on a foot ring 18 cm across; a
#: tumbler 6.4 cm across at the foot with a quarter litre of water; a full
#: wine bottle, 7.4 cm across.
DISHES: dict[str, Dish] = {
    "plate": Dish(mass_kg=0.6, base_m=0.09, height_m=0.012),
    "glass": Dish(mass_kg=0.45, base_m=0.032, height_m=0.05),
    "bottle": Dish(mass_kg=1.25, base_m=0.037, height_m=0.11),
}


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


@dataclass(frozen=True)
class Tablecloth:
    #: v: how fast the cloth is pulled.
    speed_m_s: float = 1.5
    #: μ_D: kinetic friction between the dish and the cloth.
    cloth_mu: float = 0.16
    #: μ_T: kinetic friction between the dish and the bare table.
    table_mu: float = 0.4
    #: L: from the dish to the cloth's far edge.
    behind_m: float = 0.4
    #: D: from the dish to the table's edge it is pulled towards.
    edge_m: float = 0.4
    dish: str = "plate"

    def __post_init__(self) -> None:
        if not _within(self.speed_m_s, SPEED_M_S):
            raise ValueError(f"the cloth is pulled at {SPEED_M_S[0]:g} to {SPEED_M_S[1]:g} m/s")
        if not (_within(self.cloth_mu, MU) and _within(self.table_mu, MU)):
            raise ValueError(f"a friction coefficient is {MU[0]:g} to {MU[1]:g}")
        if not (_within(self.behind_m, LENGTH_M) and _within(self.edge_m, LENGTH_M)):
            raise ValueError(f"the cloth's edge and the table's are {LENGTH_M[0]:g} to {LENGTH_M[1]:g} m away")
        if self.dish not in DISHES:
            raise ValueError(f"a dish is one of {', '.join(DISHES)}")


def cloth_accel(tc: Tablecloth) -> float:
    """``μ_D·g``: how fast the cloth's friction speeds the dish up, whatever its mass."""
    return tc.cloth_mu * G


def table_decel(tc: Tablecloth) -> float:
    """``μ_T·g``: how fast the bare table brakes it."""
    return tc.table_mu * G


def leave_speed_m_s(tc: Tablecloth) -> float:
    """``√(2·μ_D·g·L)``: the slowest pull the dish leaves the cloth at; slower, it
    reaches the cloth's speed first and rides along."""
    return math.sqrt(2 * cloth_accel(tc) * tc.behind_m)


def leave_s(tc: Tablecloth) -> float | None:
    """``t₁``: when the cloth's far edge passes under the dish, the smaller root
    of ``v·t − ½·μ_D·g·t² = L``; ``None`` where the dish rides along first."""
    v, a = tc.speed_m_s, cloth_accel(tc)
    under = v * v - 2 * a * tc.behind_m
    # A hair below naught counts as naught: at the slowest pull this engine
    # finds (:func:`leave_speed_m_s`) the dish must leave, not ride along on a
    # rounding.
    if under < -HAIR * v * v:
        return None
    return 2 * tc.behind_m / (v + math.sqrt(max(0.0, under)))


def slide_m(tc: Tablecloth) -> float | None:
    """How far the dish slides in all, on the cloth and then on a table long
    enough: ``(u²/2g)·(1/μ_D + 1/μ_T)``; ``None`` where it rides along."""
    t1 = leave_s(tc)
    if t1 is None:
        return None
    u = cloth_accel(tc) * t1
    return u * u / (2 * G) * (1 / tc.cloth_mu + 1 / tc.table_mu)


def speed_for_m_s(tc: Tablecloth, moved_m: float) -> float:
    """The slowest pull that leaves the dish at most ``moved_m`` from where it
    stood (on a table long enough): ``L/t* + μ_D·g·t*/2``, or, for a slide as
    long as any dish that leaves the cloth slides, the speed it leaves it at."""
    if not (math.isfinite(moved_m) and moved_m > 0):
        raise ValueError("a slide is more than naught")
    a, k = cloth_accel(tc), 1 + tc.cloth_mu / tc.table_mu
    if moved_m >= k * tc.behind_m:
        return leave_speed_m_s(tc)
    t = math.sqrt(2 * moved_m / (a * k))
    return tc.behind_m / t + a * t / 2


def lifts(dish: Dish, mu: float) -> bool:
    """Whether friction ``μ`` at the foot lifts the dish's edge: ``μ·h > r``."""
    return mu * dish.height_m > dish.base_m


@dataclass(frozen=True)
class Course:
    #: When the dish leaves the cloth on the table, where and how fast; None if it does not.
    leave_s: float | None
    off_m: float | None
    off_m_s: float | None
    #: When it reaches the cloth's speed and rides along; None if it does not.
    catch_s: float | None
    #: How long the cloth slips under it, and how fast it moves then: the friction's push.
    slip_s: float
    slip_m_s: float
    #: When it passes the table's edge and how fast; None if it stays.
    edge_s: float | None
    edge_m_s: float | None
    #: When and where it comes to rest on the table; None if it falls.
    stop_s: float | None
    rest_m: float | None
    #: When it lands on the floor and how far beyond the edge; None if it stays.
    floor_s: float | None
    floor_m: float | None
    #: When the cloth's far edge has left the table.
    gone_s: float


def _on_table(tc: Tablecloth, t1: float) -> dict[str, float | None]:
    """After the dish leaves the cloth at ``t1``: its stop, or the table's edge."""
    a1, a2, room = cloth_accel(tc), table_decel(tc), tc.edge_m
    u, x1 = a1 * t1, a1 * t1 * t1 / 2
    out: dict[str, float | None] = {"leave_s": t1, "off_m": x1, "off_m_s": u, "slip_s": t1, "slip_m_s": u}
    # Past the edge by more than a hair: at the slowest pull that keeps it on
    # the table (:func:`speed_for_m_s`) it stops at the edge, as it should.
    if x1 + u * u / (2 * a2) > room * (1 + HAIR):
        tau = 2 * (room - x1) / (u + math.sqrt(max(0.0, u * u - 2 * a2 * (room - x1))))
        out |= {"edge_s": t1 + tau, "edge_m_s": u - a2 * tau}
    else:
        out |= {"stop_s": t1 + u / a2, "rest_m": x1 + u * u / (2 * a2)}
    return out


def course(tc: Tablecloth) -> Course:
    """The dish's whole way, phase by phase: on the cloth, riding along or on
    the table, over the table's edge and onto the floor."""
    a1, v, room = cloth_accel(tc), tc.speed_m_s, tc.edge_m
    t1 = leave_s(tc)
    end = t1 if t1 is not None else v / a1
    reach = math.sqrt(2 * room / a1)
    out: dict[str, float | None]
    if reach < end:
        # Past the table's edge while the cloth still slips under it.
        out = {"slip_s": reach, "slip_m_s": a1 * reach, "edge_s": reach, "edge_m_s": a1 * reach}
    elif t1 is None:
        # As fast as the cloth, then carried at its speed to the edge.
        caught = v * v / (2 * a1)
        out = {"catch_s": end, "slip_s": end, "slip_m_s": v, "edge_s": end + (room - caught) / v, "edge_m_s": v}
    else:
        out = _on_table(tc, t1)
    edge_s, edge_v = out.get("edge_s"), out.get("edge_m_s")
    if edge_s is not None and edge_v is not None:
        fall = math.sqrt(2 * DROP_M / G)
        out |= {"floor_s": edge_s + fall, "floor_m": edge_v * fall}
    named = ("leave_s", "off_m", "off_m_s", "catch_s", "edge_s", "edge_m_s", "stop_s", "rest_m", "floor_s", "floor_m")
    return Course(
        **{name: out.get(name) for name in named},
        slip_s=float(out["slip_s"] or 0.0),
        slip_m_s=float(out["slip_m_s"] or 0.0),
        gone_s=(tc.behind_m + tc.edge_m) / v,
    )


@dataclass(frozen=True)
class Moment:
    #: How far the cloth has been pulled.
    cloth_m: float
    #: The dish: how far from where it stood, how fast, how far below the table's top.
    dish_m: float
    dish_m_s: float
    drop_m: float
    #: "cloth" (the cloth slips under it), "riding", "table", "rest", "falling" or "floor".
    phase: str


def _off_edge(tc: Tablecloth, c: Course, time_s: float) -> Moment:
    """Over the table's edge: falling freely, then on the floor."""
    edge_s, w = float(c.edge_s or 0.0), float(c.edge_m_s or 0.0)
    fall = min(time_s - edge_s, math.sqrt(2 * DROP_M / G))
    phase = "floor" if c.floor_s is not None and time_s >= c.floor_s else "falling"
    return Moment(tc.speed_m_s * time_s, tc.edge_m + w * fall, w, G * fall * fall / 2, phase)


def at(tc: Tablecloth, time_s: float) -> Moment:
    """Where the cloth and the dish are ``time_s`` after the pull began."""
    if not (math.isfinite(time_s) and time_s >= 0):
        raise ValueError("a moment is at or after the pull's start")
    c = course(tc)
    a1, a2, v = cloth_accel(tc), table_decel(tc), tc.speed_m_s
    cloth = v * time_s
    if c.edge_s is not None and time_s >= c.edge_s:
        return _off_edge(tc, c, time_s)
    if time_s <= c.slip_s:
        return Moment(cloth, a1 * time_s * time_s / 2, a1 * time_s, 0.0, "cloth")
    if c.catch_s is not None:
        return Moment(cloth, v * v / (2 * a1) + v * (time_s - c.catch_s), v, 0.0, "riding")
    if c.stop_s is not None and time_s >= c.stop_s:
        return Moment(cloth, float(c.rest_m or 0.0), 0.0, 0.0, "rest")
    tau, u, x1 = time_s - c.slip_s, float(c.off_m_s or 0.0), float(c.off_m or 0.0)
    return Moment(cloth, x1 + u * tau - a2 * tau * tau / 2, u - a2 * tau, 0.0, "table")


@dataclass(frozen=True)
class TableclothFigures:
    #: How long the cloth slips under the dish, and the friction's push: μ_D·m·g·t = m·u.
    slip_s: float
    impulse_n_s: float
    #: The dish's speed as it leaves the cloth; None if it rides along or falls first.
    off_m_s: float | None
    #: How far it slides on a long table; None if it rides along.
    slide_m: float | None
    #: Where it stands at the end, or None: it fell off the table.
    moved_m: float | None
    falls: bool
    rides: bool
    #: The slowest pulls at which it leaves the cloth, stays on the table, moves less than 2 cm.
    leave_m_s: float
    stay_m_s: float
    target_m_s: float
    #: r/h: the friction that lifts the dish's edge; whether the cloth's and the table's do.
    lift_mu: float
    lifts_cloth: bool
    lifts_table: bool


def figures(tc: Tablecloth) -> TableclothFigures:
    """The page's numbers for the table ``tc``."""
    c, dish = course(tc), DISHES[tc.dish]
    on_table = c.leave_s is not None
    return TableclothFigures(
        slip_s=c.slip_s,
        impulse_n_s=dish.mass_kg * c.slip_m_s,
        off_m_s=c.off_m_s,
        slide_m=slide_m(tc),
        moved_m=c.rest_m,
        falls=c.edge_s is not None,
        rides=c.catch_s is not None,
        leave_m_s=leave_speed_m_s(tc),
        stay_m_s=speed_for_m_s(tc, tc.edge_m),
        target_m_s=speed_for_m_s(tc, TARGET_M),
        lift_mu=dish.base_m / dish.height_m,
        lifts_cloth=lifts(dish, tc.cloth_mu),
        lifts_table=on_table and lifts(dish, tc.table_mu),
    )
