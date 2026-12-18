"""The Magdeburg hemispheres: two copper halves of a ball, the air pumped out
stroke by stroke, and how many horses it takes to part them.

The exhibit is two hemispheres with a greased ring between them. While air is
inside, they come apart in the hand; once a pump has drawn most of it out, the
air outside presses them together so hard that no one can part them, until the
valve lets the air back in. Otto von Guericke showed it with horses: in his own
account (*Experimenta nova (ut vocantur) Magdeburgica de vacuo spatio*, 1672,
book III, chapter XXIII) the halves were "fere ¾ ulnae Magdeb." across, made at
67 hundredths of a Magdeburg ell, and sixteen horses, eight a side, could not
part them, "vel difficillimè"; the larger pair of his chapter XXIV, 95
hundredths, he reckoned beyond 24. What a modern account converts them to
differs: 42 cm (German Wikipedia, "Magdeburger Halbkugeln"), about 50 cm
(English Wikipedia, "Magdeburg hemispheres"), 22 inches (HyperPhysics).

**The force** (:func:`force_n`). The air presses on every bit of the shell at
right angles to it; of each push only its part along the axis pulls the halves
together, ``(p₀ − p)·cos θ·dA``, and over the hemisphere these add up to
``F = (p₀ − p)·π·r²``: the pressure difference times the circle of the seal, the
shell's area projected on it, as English Wikipedia's "Magdeburg hemispheres"
reckons ("P0 * π * r²") and German Wikipedia's ("Fläche des Kreises, die vom
Dichtungsring eingeschlossen wird"). The circle is taken as the sphere's
inside, ``d`` across.

**The pump** (:func:`pressure_pa`). A piston draws ``v`` litres a stroke from
the hemispheres' ``V``; at the end of its stroke it leaves ``d`` litres it cannot
empty, the dead space, full of outside air. Each stroke the air of the
hemispheres and of that space spreads over ``V + v + d`` at the room's
temperature (Boyle's law, ``P₁V₁ = P₂V₂``): ``p_{n+1}·(V + v + d) = p_n·V + p₀·d``.
So what is left over the end pressure ``p* = p₀·d/(v + d)`` shrinks by the same
share every stroke, ``p_n = p* + (p₀ − p*)·q^n``, ``q = V/(V + v + d)``; without
a dead space ``p_n = p₀·(V/(V + v))^n``. The end pressure is where the dead
space's air, spread over the whole cylinder, is as thin as the hemispheres':
"when the air of the receiver reaches the same tension no further effect will
be produced by the pump" (*The New International Encyclopædia*, 1905, "Air
Pump"). Derived from Boyle's law; the page says so.

**The air outside** (:func:`outside_pa`). The barometric formula of the U.S.
Standard Atmosphere (1976) for its lowest layer, as Wikipedia's "Barometric
formula" gives it: ``p₀ = P_b·(T_b/(T_b + L·H))^(g₀·M/(R*·L))``, 101 325 Pa
and 288.15 K at the sea, ``L = −6.5`` K/km, to 11 km; the height ``H`` taken as
the geopotential height (at the Säntis, 2502 m, the two differ by a metre,
a ten-thousandth of the pressure).

**The horses** (:func:`team_pull_n`). A horse pulls steadily with James Watt's
180 lbf, 800.68 N (Wikipedia's "Horsepower": "Watt judged that the horse could
pull with a force of 180 pounds-force"); Collins and Caine (*Testing Draft
Horses*, Iowa Agricultural Experiment Station Bulletin 240, 1926) found horses
pulling a tenth to an eighth of their own weight a whole day, 160 to 200 lbf
for a horse of 1600 lb. Two teams pull no harder than one against a tree: the
rope's pull is one team's, the other only holds (German Wikipedia: "nur die
Zugkraft von 15 bzw. acht Pferden"). The halves part when the pull is more than
the air's force.

**A sudden stroke** (:func:`chill_k`). Drawn quickly, the first stroke spreads
the air from ``V + d`` over ``V + d + v`` before heat can flow in, and it cools
as an ideal gas expanding adiabatically, ``T·V^(γ−1)`` constant, ``γ = 7/5`` for
air's two-atom molecules (Wikipedia's "Adiabatic process"). The model keeps the
room's temperature after every stroke (the copper warms the air again), so this
chill is a figure only and changes no pressure.

**The exhibit's hemispheres** (:class:`Hemispheres`). 50 cm across (English
Wikipedia's "around 50 cm"), so 65.4 L inside and a seal's circle of
0.196 m²; a pump of 2 L a stroke with a dead space of 20 mL (assumed: Guericke's
pump's size is not given); at the sea. A tenth of the air is left after 79
strokes, and the air then presses with 17.9 kN, more than 22 horses pull
steadily: 23 against a tree, or two teams of 23.

**What it leaves out.** Every leak: the seal, the valve, the piston (the
encyclopaedia's other limits, and the valves that need a push to open). The
air's warming and cooling within a stroke (the pump is isothermal). Moisture in
the air. The halves' own weight, the copper's give, how the rope pulls off the
axis. A horse's jerk: for a moment a horse pulls many times its steady pull
(Collins and Caine's "overload of over 1,000 percent for a short time"), which
may be how Guericke's sixteen sometimes did part them, "crepitum edunt instar
sclopeti". Weather: the outside pressure is the standard atmosphere's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The standard atmosphere's sea level (U.S. Standard Atmosphere 1976, layer 0):
#: its pressure and temperature, its temperature gradient (K a metre, falling),
#: standard gravity, the air's molar mass (kg a kmol) and the gas constant as
#: the standard takes it (J per kmol and K).
SEA_PA = 101_325.0
SEA_K = 288.15
LAPSE_K_M = -0.0065
G0 = 9.80665
MOLAR_KG_KMOL = 28.9644
GAS_J_KMOL_K = 8314.32
#: The layer's top: above it the formula of the lowest layer no longer holds.
TOP_M = 11_000.0

#: The pound-force: the avoirdupois pound, 0.45359237 kg, under standard gravity.
LBF_N = 0.45359237 * G0
#: A horse's steady pull, Watt's 180 pounds-force.
HORSE_LBF = 180.0
HORSE_N = HORSE_LBF * LBF_N

#: Air's ratio of heat capacities, two-atom molecules, and the room's temperature.
GAMMA = 7 / 5
ROOM_K = 293.15

#: The share of the air the page's question asks for: a tenth.
TENTH = 0.1
#: The page's start: full of air, Guericke's two teams of eight.
START_HORSES = 8
START_TEAMS = "two"
#: The most strokes and horses the engine counts.
MOST_STROKES = 100_000
MOST_HORSES = 1_000


@dataclass(frozen=True)
class Hemispheres:
    #: d: across the inside, the seal's circle.
    diameter_m: float = 0.5
    #: v: what the pump's piston draws a stroke, litres.
    stroke_l: float = 2.0
    #: The dead space the piston leaves at the end of its stroke, litres.
    dead_l: float = 0.02
    #: H: the height above the sea.
    altitude_m: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.diameter_m) and 0.05 <= self.diameter_m <= 2):
            raise ValueError("the hemispheres are 5 cm to 2 m across")
        if not (math.isfinite(self.stroke_l) and 0.01 <= self.stroke_l <= 100):
            raise ValueError("the pump draws 0.01 to 100 litres a stroke")
        if not (math.isfinite(self.dead_l) and 0 <= self.dead_l <= self.stroke_l):
            raise ValueError("the dead space is naught to a whole stroke")
        if not (math.isfinite(self.altitude_m) and 0 <= self.altitude_m <= TOP_M):
            raise ValueError(f"the hemispheres stand from the sea to {TOP_M:g} m up")


def _strokes(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n <= MOST_STROKES:
        raise ValueError(f"a pump makes naught to {MOST_STROKES} whole strokes")


def _horses(n: int) -> None:
    if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n <= MOST_HORSES:
        raise ValueError(f"a team is naught to {MOST_HORSES} whole horses")


def exponent() -> float:
    """``g₀·M/(R*·L)``: the barometric formula's power, −5.25588 in the lowest layer."""
    return G0 * MOLAR_KG_KMOL / (GAS_J_KMOL_K * LAPSE_K_M)


def outside_pa(altitude_m: float) -> float:
    """``p₀ = P_b·(T_b/(T_b + L·H))^(g₀·M/(R*·L))``: the standard atmosphere's
    pressure ``altitude_m`` up, taken as the geopotential height."""
    if not (math.isfinite(altitude_m) and 0 <= altitude_m <= TOP_M):
        raise ValueError(f"the formula is used from the sea to {TOP_M:g} m")
    return SEA_PA * (SEA_K / (SEA_K + LAPSE_K_M * altitude_m)) ** exponent()


def volume_l(h: Hemispheres) -> float:
    """``V = π·d³/6``: the ball's inside, litres."""
    return math.pi * h.diameter_m**3 / 6 * 1000


def area_m2(h: Hemispheres) -> float:
    """``A = π·d²/4``: the seal's circle, the shell projected on it."""
    return math.pi * h.diameter_m**2 / 4


def shell_m2(h: Hemispheres) -> float:
    """``2π·r²``: one hemisphere's curved surface, twice its circle."""
    return math.pi * h.diameter_m**2 / 2


def ratio(h: Hemispheres) -> float:
    """``q = V/(V + v + d)``: the share of the excess over the end pressure a
    stroke leaves."""
    v = volume_l(h)
    return v / (v + h.stroke_l + h.dead_l)


def end_pa(h: Hemispheres) -> float:
    """``p* = p₀·d/(v + d)``: the lowest pressure the pump reaches, the dead
    space's air spread over the whole cylinder; naught without a dead space."""
    return outside_pa(h.altitude_m) * h.dead_l / (h.stroke_l + h.dead_l)


def pressure_pa(h: Hemispheres, strokes: int) -> float:
    """``p_n = p* + (p₀ − p*)·q^n``: the air inside after ``strokes`` strokes,
    back at the room's temperature."""
    _strokes(strokes)
    p0, low = outside_pa(h.altitude_m), end_pa(h)
    # Written from p₀ down, so no stroke is exactly p₀ and none above it: summed
    # from p* up, the start came out a bit over the air outside.
    return p0 - (p0 - low) * (1 - ratio(h) ** strokes)


def force_n(h: Hemispheres, inside_pa: float) -> float:
    """``F = (p₀ − p)·π·r²``: how hard the air outside presses the halves together."""
    p0 = outside_pa(h.altitude_m)
    if not (math.isfinite(inside_pa) and 0 <= inside_pa <= p0):
        raise ValueError("the air inside is between naught and the air outside")
    return (p0 - inside_pa) * area_m2(h)


def strokes_to(h: Hemispheres, share: float) -> int | None:
    """The fewest strokes that leave at most ``share`` of the outside pressure
    inside; ``None`` where the end pressure is not below it, or where it takes
    more strokes than the engine counts. From the closed form's logarithm, then
    stepped to the first such stroke."""
    if not (math.isfinite(share) and share >= 0):
        raise ValueError("a share of the air is naught or more")
    target = share * outside_pa(h.altitude_m)
    if pressure_pa(h, 0) <= target:
        return 0
    p0, low = outside_pa(h.altitude_m), end_pa(h)
    if target <= low:
        return None
    guess = math.ceil(math.log((target - low) / (p0 - low)) / math.log(ratio(h)))
    n = min(MOST_STROKES + 1, max(0, guess))
    while n > 0 and pressure_pa(h, n - 1) <= target:
        n -= 1
    while n <= MOST_STROKES and pressure_pa(h, n) > target:
        n += 1
    return n if n <= MOST_STROKES else None


def team_pull_n(horses: int) -> float:
    """The rope's steady pull: one team's horses, Watt's 180 lbf each. A second
    team on the other side pulls no harder; it holds, as a tree would."""
    _horses(horses)
    return horses * HORSE_N


def horses_needed(force: float) -> int:
    """The fewest horses on one side whose steady pull is more than ``force``;
    naught where nothing holds the halves."""
    if not (math.isfinite(force) and force >= 0):
        raise ValueError("a force is naught or more")
    return 0 if force == 0 else math.floor(force / HORSE_N) + 1


def chill_k(h: Hemispheres) -> float:
    """``T·(1 − ((V + d)/(V + d + v))^(γ−1))``: how much a sudden first stroke
    cools the air left inside, from the room's temperature, before the copper
    warms it again."""
    v = volume_l(h) + h.dead_l
    return ROOM_K * (1 - (v / (v + h.stroke_l)) ** (GAMMA - 1))


@dataclass(frozen=True)
class MagdeburgFigures:
    #: p₀ and p: the air outside and inside; the share left inside.
    outside_pa: float
    inside_pa: float
    left: float
    #: p*: the lowest the pump reaches.
    end_pa: float
    #: F now, with no air inside at all, and at the pump's end pressure.
    force_n: float
    most_force_n: float
    limit_force_n: float
    #: The mass whose weight is F.
    weight_kg: float
    #: The team's steady pull, whether the halves hold, and the horses a side it takes.
    pull_n: float
    holds: bool
    horses_needed: int
    #: The strokes that leave a tenth of the air; None where the pump cannot.
    tenth_strokes: int | None
    #: V, the seal's circle and one shell.
    volume_l: float
    area_m2: float
    shell_m2: float
    #: How much a sudden first stroke cools the air inside.
    chill_k: float


def figures(h: Hemispheres, strokes: int, horses: int) -> MagdeburgFigures:
    """The page's numbers for ``h`` after ``strokes`` strokes, ``horses`` pulling."""
    p0, p, low = outside_pa(h.altitude_m), pressure_pa(h, strokes), end_pa(h)
    force = force_n(h, p)
    pull = team_pull_n(horses)
    return MagdeburgFigures(
        outside_pa=p0,
        inside_pa=p,
        left=p / p0,
        end_pa=low,
        force_n=force,
        most_force_n=force_n(h, 0.0),
        limit_force_n=force_n(h, low),
        weight_kg=force / G0,
        pull_n=pull,
        holds=pull <= force and force > 0,
        horses_needed=horses_needed(force),
        tenth_strokes=strokes_to(h, TENTH),
        volume_l=volume_l(h),
        area_m2=area_m2(h),
        shell_m2=shell_m2(h),
        chill_k=chill_k(h),
    )
