"""The stars that were too faint (the page ``expandingspace``): 31 measured distances of exploding stars held against
universes of matter and dark energy. Only universes that grow faster and faster fit.

**The model.** A universe has matter ``Ωm`` and a cosmological constant ``ΩΛ``, both as shares of the critical density;
what is missing to one bends space. All distances in it grow at the rate ``E(z) = √(Ωm(1+z)³ + Ωk(1+z)² + ΩΛ)`` times
today's, ``Ωk = 1 − Ωm − ΩΛ``, ``z`` the redshift: light that left when all distances were ``1/(1+z)`` of today's comes
in stretched ``1 + z`` times. The distance that says how faint a lamp looks is ``D = (1+z)·S(∫dz/E)``, ``S`` the sine,
the thing itself or the hyperbolic sine as space bends (Riess and others 1998, equation 2). Whether the growth slows
today says ``q₀ = Ωm/2 − ΩΛ``: below naught it speeds up.

**The measurement** (:data:`POINTS`, :data:`COVARIANCE`): 740 supernovae of type Ia, summed up by Betoule and others
(2014, arXiv:1401.4064, tables F.1 and F.2) as the distance modulus at 31 redshifts and their errors with all
that the errors have in common. Nobody knows the explosions' true brightness well enough, so the height of all 31
together says nothing: the misfit (:func:`misfit`) gives every universe the height that suits it best. For the drawing
the height is fixed once: the points below ``z = 0.1`` lie on average on the empty universe's line.

**What everything is measured against**: the empty universe, ``Ωm = ΩΛ = 0``, which neither slows nor speeds up; its
distance is ``z(1 + z/2)``. A gap is in magnitudes; 0.1 more of them is 9 percent less light.

**Allowed** is a universe whose misfit is at most 6.18 above the best one's (95.45 percent for two numbers sought at
once), hardly allowed one up to 11.83 (99.73 percent).

**Left out**: radiation, which matters only far earlier; dark energy that changes with time; how the 740 light curves
were read and corrected for their width, colour and home galaxy, and how the errors come about. The times are for a
Hubble constant of 70 km/s per Mpc, which the supernovae alone do not give. No route: the page asks the port
(``simulate/expandingspace.ts``).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

#: Betoule and others 2014, table F.1: the redshift and the distance modulus, magnitudes.
POINTS: tuple[tuple[float, float], ...] = (
    (0.01, 32.9538),
    (0.012, 33.8790),
    (0.014, 33.8421),
    (0.016, 34.1185),
    (0.019, 34.5934),
    (0.023, 34.9390),
    (0.026, 35.2520),
    (0.031, 35.7485),
    (0.037, 36.0697),
    (0.043, 36.4345),
    (0.051, 36.6511),
    (0.06, 37.1580),
    (0.07, 37.4301),
    (0.082, 37.9566),
    (0.097, 38.2532),
    (0.114, 38.6128),
    (0.134, 39.0678),
    (0.158, 39.3414),
    (0.186, 39.7921),
    (0.218, 40.1565),
    (0.257, 40.5649),
    (0.302, 40.9052),
    (0.355, 41.4214),
    (0.418, 41.7909),
    (0.491, 42.2314),
    (0.578, 42.6170),
    (0.679, 43.0527),
    (0.799, 43.5041),
    (0.94, 43.9725),
    (1.105, 44.5140),
    (1.3, 44.8218),
)
_ERRORS = """
21282 -10840 1918 451 946 614 785 686 581 233 881 133 475 295 277 282 412 293 337 278 219 297 156 235 133 179
-25 -106 0 137 168 28155 -2217 1702 74 322 380 273 424 487 266 303 406 468 447 398 464 403 455 468 417 444 351
399 83 167 -86 15 -2 76 243 6162 -1593 1463 419 715 580 664 465 613 268 570 376 405 352 456 340 412 355 317
341 242 289 119 152 -69 -33 -44 37 209 5235 -722 776 588 591 583 403 651 212 555 353 355 323 442 319 372 337
288 343 210 272 92 167 -48 -29 -21 50 229 7303 -508 1026 514 596 315 621 247 493 320 375 290 383 286 350 300
269 313 198 251 99 126 18 46 13 10 203 3150 -249 800 431 358 414 173 514 231 248 221 293 187 245 198 175 231
126 210 103 170 51 66 -8 -51 308 3729 -88 730 321 592 188 546 316 342 290 389 267 341 285 252 301 189 242 122
159 35 72 30 28 255 3222 -143 568 421 203 491 257 280 240 301 221 275 227 210 249 148 220 123 160 43 69 27 7
253 3225 -508 774 156 502 273 323 276 370 260 316 273 231 273 171 226 111 154 0 29 19 23 206 5646 -1735 691
295 362 316 305 370 280 346 313 276 310 217 274 131 175 38 118 78 48 303 8630 -1642 944 152 253 184 274 202
254 233 196 237 156 207 27 115 -32 7 -15 0 176 3855 -754 502 225 278 294 274 285 253 239 255 173 229 181 177
93 124 132 108 227 4340 -634 660 240 411 256 326 276 235 290 184 256 135 222 90 152 67 17 318 2986 -514 479
340 363 377 362 315 343 265 311 144 198 17 62 86 147 226 3592 -134 606 333 422 374 333 349 267 300 157 184 9
71 85 136 202 1401 22 431 343 349 302 322 245 284 171 186 70 70 93 142 202 1491 141 506 386 356 394 278 306
188 212 79 71 106 145 240 1203 200 435 331 379 281 311 184 209 49 51 110 197 181 1032 258 408 398 305 330 197
223 78 79 113 174 225 1086 232 453 298 328 120 189 -48 22 42 142 204 1006 151 329 282 169 195 58 80 95 192 188
1541 124 400 199 261 150 166 202 251 251 1127 72 227 222 93 118 93 171 161 1723 -105 406 -3 180 190 198 247
1550 144 946 502 647 437 215 1292 187 524 393 387 284 3941 587 1657 641 346 2980 360 1124 305 4465 -1891 713
23902 -1826 19169
"""
#: Their table F.2, millionths of a square magnitude: the matrix's upper half, row by row.
COVARIANCE: tuple[int, ...] = tuple(int(entry) for entry in _ERRORS.split())

#: What the page can ask: shares of the critical density, and which of the points is looked at.
MATTER = (0.0, 1.0)
DARK = (0.0, 1.0)
#: The points up to here set the drawing's height; those between the next two lie where the well observed ones of 1998 did.
NEAR_Z = 0.1
FAR_Z = (0.16, 0.62)
#: The misfit a universe may have above the best one's: 95.45 and 99.73 percent, two numbers sought at once.
ALLOWED = 6.18
HARDLY = 11.83
#: Hubble constant for the times, km/s per Mpc, and one over 1 km/s per Mpc in thousand million years.
HUBBLE = 70.0
HUBBLE_GYR = 3.085677581491367e19 / 3.15576e16
#: Steps of the integrals: from one point to the next, and back in time.
STEPS = 4
TIME_STEPS = 200
#: The map of universes: its step, and the search's first and last step.
MAP_STEP = 0.02
SEARCH = (0.1, 1e-4)
#: Growth that slows or speeds up by less than this does neither.
ROUNDING = 1e-9


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: matter, dark energy, and the point looked at, from 0."""

    matter: float = 1.0
    dark: float = 0.0
    point: int = 24

    def __post_init__(self) -> None:
        if not (math.isfinite(self.matter) and MATTER[0] <= self.matter <= MATTER[1]):
            raise ValueError("matter is 0 to 1 of the critical density")
        if not (math.isfinite(self.dark) and DARK[0] <= self.dark <= DARK[1]):
            raise ValueError("dark energy is 0 to 1 of the critical density")
        if not (isinstance(self.point, int) and 0 <= self.point < len(POINTS)):
            raise ValueError(f"the points are numbered 0 to {len(POINTS) - 1}")


@dataclass(frozen=True)
class Seen:
    """A measured point: its redshift, how much fainter than in the empty universe, and its error, magnitudes."""

    z: float
    gap: float
    error: float


@dataclass(frozen=True)
class Figures:
    """What the page shows of a universe. Light in percent of the empty universe's: expected at the point looked at and
    measured there; the measured in percent of the expected; how much farther the far points are than expected, percent;
    the misfit and how far it is above the best; ``q₀``; when the growth began to speed up, as redshift and thousand
    million years ago, if it once slowed and now does not; and how long the light of the point was under way."""

    expected_pct: float
    measured_pct: float
    share_pct: float
    farther_pct: float
    misfit: float
    worse: float
    slowing: float
    turn_z: float | None
    turn_gyr: float | None
    travel_gyr: float


@dataclass(frozen=True)
class Span:
    """The dark energy a universe of so much matter may have."""

    matter: float
    least: float
    most: float


def _rate(z: float, matter: float, dark: float) -> float:
    """``E``: how fast all distances grew at redshift ``z``, for their size, against today."""
    return math.sqrt(matter * (1 + z) ** 3 + (1 - matter - dark) * (1 + z) ** 2 + dark)


def _bent(way: float, curvature: float) -> float:
    """The way as space's bend changes it."""
    if abs(curvature) < 1e-9:
        return way
    root = math.sqrt(abs(curvature))
    return (math.sinh(root * way) if curvature > 0 else math.sin(root * way)) / root


def gaps(matter: float, dark: float) -> list[float]:
    """How much fainter the supernovae at the 31 redshifts look than in the empty universe, magnitudes. The integral
    runs on from point to point by Simpson's rule."""
    out: list[float] = []
    way, before = 0.0, 0.0
    for z, _ in POINTS:
        h = (z - before) / STEPS
        ends = 1 / _rate(before, matter, dark) + 1 / _rate(z, matter, dark)
        inner = sum((4 if k % 2 else 2) / _rate(before + k * h, matter, dark) for k in range(1, STEPS))
        way += h / 3 * (ends + inner)
        before = z
        distance = (1 + z) * _bent(way, 1 - matter - dark)
        out.append(5 * math.log10(distance / (z * (1 + z / 2))))
    return out


@lru_cache(maxsize=1)
def _spread() -> list[list[float]]:
    """The errors' matrix taken apart into a lower triangle times itself (Cholesky), magnitudes."""
    size = len(POINTS)
    entries = iter(COVARIANCE)
    whole = [[0.0] * size for _ in range(size)]
    for i in range(size):
        for j in range(i, size):
            whole[j][i] = next(entries) * 1e-6
    lower = [[0.0] * size for _ in range(size)]
    for i in range(size):
        for j in range(i + 1):
            left = whole[i][j] - sum(lower[i][k] * lower[j][k] for k in range(j))
            lower[i][j] = math.sqrt(left) if i == j else left / lower[j][j]
    return lower


def _apart(values: list[float]) -> list[float]:
    """The values as so many errors that have nothing in common."""
    out: list[float] = []
    for value, row in zip(values, _spread(), strict=True):
        out.append((value - sum(a * b for a, b in zip(row, out, strict=False))) / row[len(out)])
    return out


@lru_cache(maxsize=1)
def measured() -> tuple[Seen, ...]:
    """The 31 points against the empty universe, at the drawing's height."""
    errors = [math.sqrt(sum(x * x for x in row)) for row in _spread()]
    raw = [modulus - 5 * math.log10(z * (1 + z / 2)) for z, modulus in POINTS]
    near = [(gap, 1 / error**2) for (z, _), gap, error in zip(POINTS, raw, errors, strict=True) if z < NEAR_Z]
    height = sum(gap * weight for gap, weight in near) / sum(weight for _, weight in near)
    return tuple(Seen(z, gap - height, error) for (z, _), gap, error in zip(POINTS, raw, errors, strict=True))


def misfit(matter: float, dark: float) -> float:
    """``χ²``: the misses, each in its error and freed of what they have in common, squared and summed, at the height
    of all points together that suits this universe best."""
    misses = _apart([seen.gap - gap for seen, gap in zip(measured(), gaps(matter, dark), strict=True)])
    height = _apart([1.0] * len(POINTS))
    along = sum(a * b for a, b in zip(misses, height, strict=True))
    return sum(miss * miss for miss in misses) - along**2 / sum(x * x for x in height)


def _lowest(
    value: Callable[..., float], start: tuple[float, ...], ways: tuple[tuple[int, ...], ...]
) -> tuple[float, ...]:
    """Walks downhill along ``ways`` inside 0 to 1, with half the step whenever no way leads down."""
    at, here, step = start, value(*start), SEARCH[0]
    while step > SEARCH[1]:
        for way in ways:
            to = tuple(min(1.0, max(0.0, x + step * d)) for x, d in zip(at, way, strict=True))
            there = value(*to)
            if there < here:
                at, here = to, there
                break
        else:
            step /= 2
    return at


@lru_cache(maxsize=1)
def best() -> tuple[float, float]:
    """The universe with the least misfit: matter and dark energy."""
    matter, dark = _lowest(misfit, (0.5, 0.5), ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1)))
    return matter, dark


@lru_cache(maxsize=1)
def best_flat() -> float:
    """The matter of the best universe without a bend, whose dark energy is the rest to one."""
    return _lowest(lambda matter: misfit(matter, 1 - matter), (0.5,), ((1,), (-1,)))[0]


def spans(above: float) -> list[Span]:
    """The universes whose misfit is at most ``above`` over the best: for each amount of matter on the map the dark
    energy from the least to the most, straight between the map's steps."""
    limit = misfit(*best()) + above
    count = round(1 / MAP_STEP)
    out: list[Span] = []
    for column in range(count + 1):
        matter = column / count
        over = [misfit(matter, row / count) - limit for row in range(count + 1)]
        inside = [row for row, value in enumerate(over) if value <= 0]
        if not inside:
            continue
        low, high = inside[0], inside[-1]
        least = low / count if low == 0 else (low - over[low] / (over[low] - over[low - 1])) / count
        most = high / count if high == count else (high + over[high] / (over[high] - over[high + 1])) / count
        out.append(Span(matter, least, most))
    return out


def ago_gyr(z: float, matter: float, dark: float) -> float:
    """How long light of redshift ``z`` was under way, thousand million years: ``∫dz/((1+z)E)/H₀``. Below naught for
    the time until all distances are ``1/(1+z)`` of today's."""
    h = math.log(1 + z) / TIME_STEPS
    total = sum(
        (1 if k in (0, TIME_STEPS) else 4 if k % 2 else 2) / _rate(math.exp(k * h) - 1, matter, dark)
        for k in range(TIME_STEPS + 1)
    )
    return HUBBLE_GYR / HUBBLE * h / 3 * total


def light_pct(gap: float) -> float:
    """A gap in magnitudes as light, percent."""
    return 100 * 10 ** (-0.4 * gap)


def figures(setup: Setup) -> Figures:
    matter, dark = setup.matter, setup.dark
    expected = gaps(matter, dark)
    points = measured()
    seen, model = points[setup.point], expected[setup.point]
    far = [point.gap - gap for point, gap in zip(points, expected, strict=True) if FAR_Z[0] <= point.z <= FAR_Z[1]]
    slowing = matter / 2 - dark
    turn = (2 * dark / matter) ** (1 / 3) - 1 if matter > 0 and slowing < -ROUNDING else None
    chi2 = misfit(matter, dark)
    return Figures(
        expected_pct=light_pct(model),
        measured_pct=light_pct(seen.gap),
        share_pct=light_pct(seen.gap - model),
        farther_pct=100 * (10 ** (sum(far) / len(far) / 5) - 1),
        misfit=chi2,
        worse=chi2 - misfit(*best()),
        slowing=slowing,
        turn_z=turn,
        turn_gyr=None if turn is None else ago_gyr(turn, matter, dark),
        travel_gyr=ago_gyr(seen.z, matter, dark),
    )
