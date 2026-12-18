"""The cloud chamber: muons from the sky and alphas from the air's radon, seen as tracks in a layer of supersaturated alcohol vapour, and why the muons get down at all.

The exhibit is a glass box on a black plate cooled far below freezing, alcohol
evaporating from a felt under its warm lid. Just above the plate thin straight
tracks come and go, about one a square centimetre a minute: muons, made by
cosmic rays some 15 km up. Shorter, thicker ones start in the air itself:
alphas from radon. A muon lives 2.2 µs; without time dilation hardly any
would reach the ground.

**The vapour** (:func:`saturation`, :func:`layer`). The lid at ``T_top``, the
plate at ``T_plate``, ``H`` apart; heat and vapour both diffuse, steadily and
without convection, so the temperature and the vapour's pressure both run
straight from the plate to the lid. At the lid the vapour is saturated, at the
plate it condenses, so ``p(z)`` runs from ``p_s(T_plate)`` to ``p_s(T_top)``;
the saturation pressure ``p_s(T)`` falls faster than linearly, so in between
the vapour holds more than it can: ``S = p/p_s(T) > 1``, most a fifth of the
way up. A track forms where ``S`` reaches a threshold (assumed 3: the sources
read give none for isopropanol); with it the plate must be colder than about
−25 °C, where Wikipedia says "generally colder than −26 °C".
``p_s`` is Antoine's ``log₁₀ p = A − B/(C + ϑ)`` through the CRC's three
points for isopropanol from −26.1 to 23.8 °C (1, 10 and 40 mmHg), solved in
closed form (derived); its slope gives the latent heat by Clausius–Clapeyron
(:func:`latent_heat_j_mol`).

**The muons** (:func:`muons`). PDG's rule of thumb, about one a square
centimetre a minute through a level surface, arriving at random (a Poisson
stream: waiting times ``−ln(1 − u)/λ``); the intensity goes as ``cos²θ`` with
the zenith angle θ, so through a level floor ``cos θ = (1 − u)^(1/4)``
(derived: ``cos²θ`` per solid angle times ``cos θ`` for the floor's
foreshortening). Each crosses the plate at an even place and is seen where it
runs through the layer. **Their descent** (:func:`flight`): made 15 km up,
losing 2 GeV evenly on the way (PDG: "typically 15 km", "about 2 GeV"), 4 GeV
at the ground. With the energy falling evenly, the time on the clocks below
and the muon's own come in closed form (derived):
``t = L·(βγ₀ − βγ₁)/((γ₀ − γ₁)·c)``, ``τ' = L·(arcosh γ₀ − arcosh γ₁)/((γ₀ − γ₁)·c)``;
a share ``e^(−τ'/τ)`` arrives, ``e^(−t/τ)`` would without dilation.

**The alphas** (:func:`alphas`). Radon-222 in the air (48 Bq/m³, a home's
average), each decay an alpha of ``Q·(A − 4)/A`` = 5.49 MeV in a random
direction; its range by Geiger's rule ``R = 0.325·E^(3/2)`` cm at 15 °C and
one atmosphere, longer in warm air, shorter in cold, as ``T/288.15 K`` (the
air's density). Seen where it runs through the layer.

**The draws.** Mulberry32 (galton's, written again here so a change there
unchecks nothing here), whose 32-bit integer steps a browser repeats bit for
bit: the muons from the seed, the alphas from the seed plus one.

**What it leaves out.** Electrons and their curly tracks, protons, the
radon's daughters; convection, the vapour's weight and the warmth droplets
release; a threshold that changes with the temperature; tracks that fade,
drift and fall; muons that enter and leave through the walls without
crossing the plate; the muon's spectrum (one energy for all) and longer
slanting paths; the real atmosphere, which stops muons in grams a square
centimetre and is thicker below.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The muon (Wikipedia, "Muon", after the Particle Data Group): its mass and its
#: mean life at rest.
MUON_MEV = 105.6583755
MUON_LIFE_S = 2.1969811e-6
LIGHT_M_S = 299_792_458.0

#: The sky (PDG, "Cosmic rays", 2022, §30.3.1): about one muon a square
#: centimetre a minute through a level detector; made about 15 km up, losing
#: about 2 GeV on the way; 4 GeV on average at the ground.
FLUX_CM2_MIN = 1.0
PRODUCTION_M = 15_000.0
GROUND_MEV = 4_000.0
LOSS_MEV = 2_000.0

#: Isopropanol's vapour pressure (CRC Handbook, 44th ed., as Wikipedia's data
#: page has it): °C and mmHg.
VAPOUR_POINTS = ((-26.1, 1.0), (2.4, 10.0), (23.8, 40.0))
MMHG_PA = 101_325.0 / 760.0
GAS_J_MOL_K = 8.314462618
KELVIN = 273.15
#: The curve is used from here to here.
COLDEST_C = -60.0
WARMEST_C = 40.0

#: Geiger's rule for an alpha's range in air at 15 °C and one atmosphere
#: (Akrawy & Poenaru 2017): ``R = 0.325·E^(3/2)`` cm, E in MeV.
GEIGER_CM = 0.325
GEIGER_K = 288.15
#: Radon-222: the energy its alpha decay releases (Wikipedia, "Decay chain")
#: and its mass number.
RADON_Q_MEV = 5.590
RADON_A = 222
#: A home's air (Wikipedia, "Radon": "about 48 Bq/m³ indoors").
RADON_BQ_M3 = 48.0

#: The exhibit's chamber (assumed): 20 cm square, 10 cm high, the lid at room
#: temperature, the plate at −30 °C; tracks where the vapour holds three times
#: what it can.
SIDE_M = 0.2
HEIGHT_M = 0.1
TOP_C = 20.0
PLATE_C = -30.0
THRESHOLD = 3.0

#: The page's first run: the year Frisch and Smith's paper came out.
SEED = 1963
#: The most events one call draws.
MOST_EVENTS = 20_000
#: Halvings of a bracket, and steps of the golden section that finds the peak.
_GOLDEN = (math.sqrt(5) - 1) / 2
_PEAK_STEPS = 90

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


def _antoine(points: tuple[tuple[float, float], ...]) -> tuple[float, float, float]:
    """Antoine's ``A``, ``B``, ``C`` through three points ``(ϑ, p)``: the ratio of
    the logarithms' steps fixes ``C`` alone, then ``B`` and ``A`` follow."""
    (t1, p1), (t2, p2), (t3, p3) = points
    y1, y2, y3 = math.log10(p1), math.log10(p2), math.log10(p3)
    q = (y3 - y2) / (y2 - y1) * (t2 - t1) / (t3 - t2)
    c = (q * t3 - t1) / (1 - q)
    b = (y2 - y1) * (t1 + c) * (t2 + c) / (t2 - t1)
    return y1 + b / (t1 + c), b, c


#: ``log₁₀(p/mmHg) = A − B/(C + ϑ/°C)`` through :data:`VAPOUR_POINTS`.
ANTOINE = _antoine(VAPOUR_POINTS)


def _temperature_ok(t_c: float) -> None:
    if not (math.isfinite(t_c) and COLDEST_C <= t_c <= WARMEST_C):
        raise ValueError(f"the vapour's curve is used from {COLDEST_C:g} to {WARMEST_C:g} °C")


def vapour_pa(t_c: float) -> float:
    """``p_s(ϑ)``: isopropanol's saturation pressure at ``ϑ`` °C, Antoine's curve."""
    _temperature_ok(t_c)
    a, b, c = ANTOINE
    return 10 ** (a - b / (c + t_c)) * MMHG_PA


def latent_heat_j_mol(t_c: float) -> float:
    """``L = R·T²·d ln p_s/dT`` (Clausius–Clapeyron), from the curve's slope
    ``d log₁₀ p_s/dϑ = B/(C + ϑ)²``."""
    _temperature_ok(t_c)
    _, b, c = ANTOINE
    kelvin = t_c + KELVIN
    return GAS_J_MOL_K * kelvin * kelvin * math.log(10) * b / (c + t_c) ** 2


@dataclass(frozen=True)
class Chamber:
    #: The plate's side, a square, and the height to the lid.
    side_m: float = SIDE_M
    height_m: float = HEIGHT_M
    #: The lid's and the plate's temperatures.
    top_c: float = TOP_C
    plate_c: float = PLATE_C
    #: The saturation at which an ion's trail grows droplets (assumed).
    threshold: float = THRESHOLD
    #: Radon in the chamber's air.
    radon_bq_m3: float = RADON_BQ_M3

    def __post_init__(self) -> None:
        if not 0.05 <= self.side_m <= 1:
            raise ValueError("the plate is 5 cm to 1 m across")
        if not 0.02 <= self.height_m <= 0.5:
            raise ValueError("the chamber is 2 to 50 cm high")
        _temperature_ok(self.top_c)
        _temperature_ok(self.plate_c)
        if not self.plate_c <= self.top_c - 5:
            raise ValueError("the plate is at least 5 °C colder than the lid")
        if not 1 < self.threshold <= 10:
            raise ValueError("a track needs a saturation above 1, at most 10")
        if not 0 <= self.radon_bq_m3 <= 10_000:
            raise ValueError("the air holds 0 to 10,000 Bq of radon a cubic metre")


def _height_ok(chamber: Chamber, z_m: float) -> None:
    if not (math.isfinite(z_m) and 0 <= z_m <= chamber.height_m):
        raise ValueError("a height lies between the plate and the lid")


def temperature_c(chamber: Chamber, z_m: float) -> float:
    """``T(z) = T_plate + (T_top − T_plate)·z/H``: heat diffusing steadily."""
    _height_ok(chamber, z_m)
    return chamber.plate_c + (chamber.top_c - chamber.plate_c) * z_m / chamber.height_m


def pressure_pa(chamber: Chamber, z_m: float) -> float:
    """``p(z)``: the vapour's pressure, straight from ``p_s(T_plate)`` at the
    plate to ``p_s(T_top)`` at the lid, vapour diffusing steadily."""
    _height_ok(chamber, z_m)
    low, high = vapour_pa(chamber.plate_c), vapour_pa(chamber.top_c)
    return low + (high - low) * z_m / chamber.height_m


def saturation(chamber: Chamber, z_m: float) -> float:
    """``S(z) = p(z)/p_s(T(z))``: 1 at the plate and the lid, more between."""
    return pressure_pa(chamber, z_m) / vapour_pa(temperature_c(chamber, z_m))


def peak(chamber: Chamber) -> tuple[float, float]:
    """Where the vapour is most supersaturated and how much: ``(z, S)``, by the
    golden section over the chamber's height (``S`` has one hump)."""
    lo, hi = 0.0, chamber.height_m
    a, b = hi - _GOLDEN * (hi - lo), lo + _GOLDEN * (hi - lo)
    sa, sb = saturation(chamber, a), saturation(chamber, b)
    for _ in range(_PEAK_STEPS):
        if sa < sb:
            lo, a, sa = a, b, sb
            b = lo + _GOLDEN * (hi - lo)
            sb = saturation(chamber, b)
        else:
            hi, b, sb = b, a, sa
            a = hi - _GOLDEN * (hi - lo)
            sa = saturation(chamber, a)
    z = 0.5 * (lo + hi)
    return z, saturation(chamber, z)


def _crossing(chamber: Chamber, below: float, above: float) -> float:
    """The height between ``below`` (``S`` under the threshold) and ``above``
    (over it) where ``S`` reaches the threshold, by halving until the bracket
    cannot be halved."""
    while True:
        mid = 0.5 * (below + above)
        if mid in (below, above):
            return mid
        if saturation(chamber, mid) < chamber.threshold:
            below = mid
        else:
            above = mid


def layer(chamber: Chamber) -> tuple[float, float] | None:
    """The sensitive layer, ``(z_low, z_high)``: where ``S`` reaches the
    threshold; ``None`` where it never does (the plate too warm)."""
    z, most = peak(chamber)
    if most < chamber.threshold:
        return None
    return _crossing(chamber, 0.0, z), _crossing(chamber, chamber.height_m, z)


# ── the muon's descent ────────────────────────────────────────────────────────


def _energy_ok(e_mev: float) -> None:
    if not (math.isfinite(e_mev) and MUON_MEV < e_mev <= 1e6):
        raise ValueError("a muon's energy is above its mass, 105.66 MeV, and at most 1 TeV")


def beta_gamma(e_mev: float) -> float:
    """``βγ = √(γ² − 1)``, ``γ = E/(mc²)``: the momentum over ``mc``."""
    _energy_ok(e_mev)
    gamma = e_mev / MUON_MEV
    return math.sqrt(gamma * gamma - 1)


def decay_length_m(e_mev: float) -> float:
    """``βγ·c·τ``: how far a muon of ``E`` goes, on average, before it decays."""
    return beta_gamma(e_mev) * LIGHT_M_S * MUON_LIFE_S


def half_distance_m(beta: float) -> float:
    """``ln 2·τ·β·c``: how far half the muons would get without time dilation."""
    if not (math.isfinite(beta) and 0 < beta < 1):
        raise ValueError("a speed is a share of light's, above 0 and below 1")
    return math.log(2) * MUON_LIFE_S * beta * LIGHT_M_S


@dataclass(frozen=True)
class Descent:
    #: Where the muon is made, above the chamber.
    production_m: float = PRODUCTION_M
    #: Its energy at the ground, rest energy included.
    ground_mev: float = GROUND_MEV
    #: What it loses a metre on the way.
    loss_mev_m: float = LOSS_MEV / PRODUCTION_M

    def __post_init__(self) -> None:
        if not 100 <= self.production_m <= 30_000:
            raise ValueError("a muon is made 100 m to 30 km up")
        _energy_ok(self.ground_mev)
        if not 0 <= self.loss_mev_m <= 1:
            raise ValueError("a muon loses 0 to 1 MeV a metre")


@dataclass(frozen=True)
class Flight:
    #: Its energy at the top and at the ground, and over the rest energy.
    top_mev: float
    ground_mev: float
    gamma_top: float
    gamma_ground: float
    #: The time on the clocks below, and on the muon's own.
    lab_s: float
    proper_s: float
    #: The one over the other: how much slower the muon's clock ran.
    dilation: float
    #: The share that arrives, and that would without time dilation.
    survival: float
    survival_without: float


def flight(top_mev: float, ground_mev: float, path_m: float) -> Flight:
    """A muon from ``top_mev`` down to ``ground_mev`` over ``path_m``, losing
    evenly: ``dE/dx = −k``, ``dt = dx/(βc)``, ``dτ' = dt/γ``, integrated in
    closed form; at one energy throughout, ``t = L/(βc)``, ``τ' = t/γ``."""
    _energy_ok(top_mev)
    _energy_ok(ground_mev)
    if not (math.isfinite(path_m) and 0 < path_m <= 100_000) or ground_mev > top_mev:
        raise ValueError("a muon comes down 0 to 100 km and loses energy on the way")
    g0, g1 = top_mev / MUON_MEV, ground_mev / MUON_MEV
    p0, p1 = beta_gamma(top_mev), beta_gamma(ground_mev)
    if g0 - g1 <= 1e-9 * g0:
        lab = path_m * g1 / (p1 * LIGHT_M_S)
        proper = path_m / (p1 * LIGHT_M_S)
    else:
        lab = path_m * (p0 - p1) / ((g0 - g1) * LIGHT_M_S)
        proper = path_m * (math.acosh(g0) - math.acosh(g1)) / ((g0 - g1) * LIGHT_M_S)
    return Flight(
        top_mev=top_mev,
        ground_mev=ground_mev,
        gamma_top=g0,
        gamma_ground=g1,
        lab_s=lab,
        proper_s=proper,
        dilation=lab / proper,
        survival=math.exp(-proper / MUON_LIFE_S),
        survival_without=math.exp(-lab / MUON_LIFE_S),
    )


def descend(descent: Descent) -> Flight:
    """The page's muon: made at ``production_m`` with what it will lose on the
    way down added to its energy at the ground."""
    top = descent.ground_mev + descent.loss_mev_m * descent.production_m
    return flight(top, descent.ground_mev, descent.production_m)


# ── the stream of tracks ─────────────────────────────────────────────────────


def muon_rate_per_s(chamber: Chamber, descent: Descent, dilated: bool = True) -> float:
    """Muons a second through the plate: the flux times its area; without
    time dilation, times what would arrive over what does."""
    rate = FLUX_CM2_MIN / 60 * (chamber.side_m * 100) ** 2
    if dilated:
        return rate
    f = descend(descent)
    return rate * f.survival_without / f.survival


def alpha_energy_mev(q_mev: float = RADON_Q_MEV, mass_number: int = RADON_A) -> float:
    """``E_α = Q·(A − 4)/A``: the alpha's share of the decay's energy, the
    nucleus left behind recoiling with the rest (momentum kept)."""
    if not (math.isfinite(q_mev) and 0 < q_mev <= 20) or not 8 <= mass_number <= 300:
        raise ValueError("an alpha decay releases up to 20 MeV from a nucleus of 8 to 300 nucleons")
    return q_mev * (mass_number - 4) / mass_number


def alpha_range_m(e_mev: float, t_c: float) -> float:
    """Geiger's rule, ``R = 0.325·E^(3/2)`` cm at 15 °C, scaled to the air at
    ``t_c`` by ``T/288.15 K``: the air's density at one atmosphere."""
    if not (math.isfinite(e_mev) and 3 <= e_mev <= 9):
        raise ValueError("Geiger's rule is used for alphas of 3 to 9 MeV")
    _temperature_ok(t_c)
    return GEIGER_CM * e_mev**1.5 / 100 * (t_c + KELVIN) / GEIGER_K


def alpha_rate_per_s(chamber: Chamber) -> float:
    """Radon decays a second in the chamber's air."""
    return chamber.radon_bq_m3 * chamber.side_m * chamber.side_m * chamber.height_m


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``, draws in ``[0, 1)``: 32-bit integer steps, so a
    browser's ``Math.imul`` and ``>>>`` give the same numbers bit for bit."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


@dataclass(frozen=True)
class Event:
    #: "muon" or "alpha", and when it comes.
    kind: str
    t_s: float
    #: A muon: where it crosses the plate; an alpha: where its radon decayed.
    x_m: float
    y_m: float
    z_m: float
    #: Which way it goes, a unit vector (a muon's down).
    dx: float
    dy: float
    dz: float
    #: An alpha's range in the air where it starts; a muon's path from the lid.
    length_m: float


def _run_ok(seed: int, count: int) -> None:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    if isinstance(count, bool) or not isinstance(count, int) or not 0 <= count <= MOST_EVENTS:
        raise ValueError(f"a run draws 0 to {MOST_EVENTS} events")


def muons(chamber: Chamber, descent: Descent, seed: int, count: int, dilated: bool = True) -> tuple[Event, ...]:
    """The first ``count`` muons from ``seed``: five draws each, the wait, the
    place on the plate, the zenith angle (``cos θ = (1 − u)^(1/4)``) and the
    azimuth."""
    _run_ok(seed, count)
    rate = muon_rate_per_s(chamber, descent, dilated)
    draws = _draws(seed)
    out, t = [], 0.0
    for _ in range(count):
        wait, x, y, u, turn = (next(draws) for _ in range(5))
        t += -math.log(1 - wait) / rate
        cos_t = (1 - u) ** 0.25
        sin_t = math.sqrt(1 - cos_t * cos_t)
        phi = 2 * math.pi * turn
        out.append(
            Event(
                "muon",
                t,
                x * chamber.side_m,
                y * chamber.side_m,
                0.0,
                sin_t * math.cos(phi),
                sin_t * math.sin(phi),
                -cos_t,
                chamber.height_m / cos_t,
            )
        )
    return tuple(out)


def alphas(chamber: Chamber, seed: int, count: int) -> tuple[Event, ...]:
    """The first ``count`` radon decays from ``seed + 1``: six draws each, the
    wait, the place in the chamber, the direction (even over the sphere)."""
    _run_ok(seed, count)
    rate = alpha_rate_per_s(chamber)
    if rate == 0:
        return ()
    energy = alpha_energy_mev()
    draws = _draws((seed + 1) & _MASK)
    out, t = [], 0.0
    for _ in range(count):
        wait, x, y, z, u, turn = (next(draws) for _ in range(6))
        t += -math.log(1 - wait) / rate
        cos_t = 1 - 2 * u
        sin_t = math.sqrt(max(0.0, 1 - cos_t * cos_t))
        phi = 2 * math.pi * turn
        height = z * chamber.height_m
        out.append(
            Event(
                "alpha",
                t,
                x * chamber.side_m,
                y * chamber.side_m,
                height,
                sin_t * math.cos(phi),
                sin_t * math.sin(phi),
                cos_t,
                alpha_range_m(energy, temperature_c(chamber, height)),
            )
        )
    return tuple(out)


@dataclass(frozen=True)
class Track:
    """The part of a path inside the sensitive layer: what the chamber shows."""

    kind: str
    t_s: float
    x0_m: float
    y0_m: float
    z0_m: float
    x1_m: float
    y1_m: float
    z1_m: float


def _clip(start: tuple[float, ...], way: tuple[float, ...], lows: tuple[float, ...], highs: tuple[float, ...]):
    """Liang–Barsky: the share ``[s0, s1]`` of ``start + s·way``, ``0 ≤ s ≤ 1``,
    inside the box; ``None`` where none is."""
    s0, s1 = 0.0, 1.0
    for p, d, lo, hi in zip(start, way, lows, highs, strict=True):
        if d == 0:
            if not lo <= p <= hi:
                return None
            continue
        a, b = (lo - p) / d, (hi - p) / d
        s0, s1 = max(s0, min(a, b)), min(s1, max(a, b))
        if s0 >= s1:
            return None
    return s0, s1


def track(chamber: Chamber, event: Event) -> Track | None:
    """What of ``event``'s path the chamber shows: the part inside the layer
    and the walls; ``None`` where there is no layer or the path misses it."""
    bounds = layer(chamber)
    if bounds is None:
        return None
    way = (event.dx * event.length_m, event.dy * event.length_m, event.dz * event.length_m)
    start = (event.x_m, event.y_m, event.z_m)
    if event.kind == "muon":
        # A muon's path runs from the lid down to where it crosses the plate.
        start = (event.x_m - way[0], event.y_m - way[1], event.z_m - way[2])
    side = chamber.side_m
    shares = _clip(start, way, (0.0, 0.0, bounds[0]), (side, side, bounds[1]))
    if shares is None:
        return None
    a, b = ([s + w * share for s, w in zip(start, way, strict=True)] for share in shares)
    return Track(event.kind, event.t_s, a[0], a[1], a[2], b[0], b[1], b[2])


@dataclass(frozen=True)
class CloudFigures:
    #: Muons a minute through the plate, and how far a minute's count scatters (√N).
    per_minute: float
    spread: float
    #: Radon decays a minute in the chamber.
    alphas_per_minute: float
    #: The vapour: the most it is supersaturated, where; the layer, naught where none.
    peak_saturation: float
    peak_m: float
    layer_low_m: float
    layer_high_m: float
    #: The alpha's energy and its range at the layer's middle (at the peak where none).
    alpha_mev: float
    alpha_range_m: float
    #: The page's muon on its way down, and how far one at its energy at the
    #: ground goes, on average, before it decays.
    flight: Flight
    decay_length_m: float
    #: Muons a minute without time dilation, and one every so many years.
    per_minute_without: float
    years_between_without: float


def figures(chamber: Chamber, descent: Descent) -> CloudFigures:
    """The page's numbers for ``chamber`` and the muon's ``descent``."""
    per_minute = muon_rate_per_s(chamber, descent) * 60
    z, most = peak(chamber)
    bounds = layer(chamber) or (0.0, 0.0)
    middle = 0.5 * (bounds[0] + bounds[1]) if bounds[1] > 0 else z
    energy = alpha_energy_mev()
    f = descend(descent)
    without = per_minute * f.survival_without / f.survival
    return CloudFigures(
        per_minute=per_minute,
        spread=math.sqrt(per_minute),
        alphas_per_minute=alpha_rate_per_s(chamber) * 60,
        peak_saturation=most,
        peak_m=z,
        layer_low_m=bounds[0],
        layer_high_m=bounds[1],
        alpha_mev=energy,
        alpha_range_m=alpha_range_m(energy, temperature_c(chamber, middle)),
        flight=f,
        decay_length_m=decay_length_m(descent.ground_mev),
        per_minute_without=without,
        years_between_without=1 / (without * 60 * 24 * 365.25),
    )
