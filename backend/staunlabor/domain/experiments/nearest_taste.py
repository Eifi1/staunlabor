"""Who likes what you like: a guess at a sixth film from five that were rated. The page ``recommender``.

Nothing is known about the films. All there is, is a table of stars, viewers against films, and the way it is read is the one of
GroupLens (P. Resnick and others, "GroupLens: An Open Architecture for Collaborative Filtering of Netnews", CSCW 1994), the
nearest-neighbour kind of collaborative filtering:

* :func:`guess` — for every other viewer the correlation of their stars with the reader's over the films both have rated, from
  -1 (always the other way round) to 1 (always alike): the weight. The guess is the reader's mean plus the weighted mean of how far
  each viewer's stars for the sixth film lie from that viewer's own mean. Both means are over the films a pair has in common, as in
  the paper; the reader's own mean in front of the sum is over all the reader rated.
* :data:`EIGHT` and :data:`PAPER` — two tables: eight invented viewers, and the four people of the paper's figure 5, whose worked
  example (4.56 for Ken) the page repeats. Ken's column there is the reader's.
* :func:`town` — does it work? An invented town: 200 viewers have seen every film, 100 newcomers have rated the first few, and ten
  further films are guessed for each and compared with the stars the newcomers then give. Every rating is made by the rule that
  factor models assume (Y. Koren, R. Bell, C. Volinsky, "Matrix Factorization Techniques for Recommender Systems", Computer 42 (8),
  2009, eq. 4): a mean, the film's and the viewer's own share, and the product of the viewer's tastes with the film's traits, two of
  each; then chance, and rounding to whole stars from 1 to 5. Three rules guess: the film's mean; that mean set to the newcomer's own
  strictness (every viewer weighs the same); every viewer weighted by likeness.

Left out: what services really have most of, films watched, broken off or passed over instead of stars; gaps in the crowd's table;
the films' own descriptions; tastes that change; and learning the hidden tastes from the table, which is what a factor model does.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

Table = Literal["eight", "paper"]

#: The films in the table: five to rate and the sixth to guess.
RATED = 5
#: The most stars; 0 stands for "not seen".
STARS = 5

#: Eight invented viewers, their names' initials A to H: five films and the sixth.
EIGHT = (
    (5, 1, 4, 3, 2, 5),
    (4, 2, 5, 5, 1, 4),
    (1, 5, 2, 1, 4, 2),
    (2, 4, 1, 2, 5, 1),
    (3, 3, 5, 1, 4, 2),
    (5, 4, 4, 5, 3, 5),
    (2, 1, 3, 4, 1, 1),
    (3, 5, 1, 4, 3, 3),
)
#: Lee, Meg and Nan of the paper's figure 5, their stars for its messages 1 to 6; Nan has not rated the sixth.
PAPER = ((4, 2, 0, 5, 1, 2), (2, 4, 3, 0, 0, 5), (2, 4, 0, 5, 1, 0))

#: The town: viewers who have seen all, newcomers, the films a newcomer may rate at most, and the films guessed.
CROWD = 200
NEWCOMERS = 100
MOST_RATED = 40
GUESSED = 10
#: The mean rating, and the typical size (standard deviation) of a film's and of a viewer's own share, all in stars.
MIDDLE = 3.3
FILM_SHARE = 0.5
VIEWER_SHARE = 0.5
#: The most either slider of the town adds, in stars.
MOST_TASTE = 1
MOST_CHANCE = 1


@dataclass(frozen=True)
class Setup:
    """The page's start: the stars for the five films and the table they are read against; the town's seed, the films a newcomer has rated, and the
    typical size of what tastes and chance add to a rating, in stars."""

    stars: tuple[int, ...] = (5, 2, 4, 4, 1)
    table: Table = "eight"
    seed: int = 1994
    rated: int = 5
    taste: float = 0.7
    chance: float = 0.6


@dataclass(frozen=True)
class Voice:
    """One viewer's say: the films in common, the likeness, how far the sixth film lies from their mean, and the push in stars."""

    common: int
    likeness: float
    above: float
    push: float


@dataclass(frozen=True)
class Guess:
    """The guess for the sixth film: ``value`` as the sum gives it, ``stars`` kept on the scale from 1 to 5; both are None where
    no viewer is like or unlike the reader. ``everyone`` is the plain mean of the stars the film got."""

    mean: float
    voices: list[Voice]
    value: float | None
    stars: float | None
    everyone: float


def _correlation(n: int, a: int, aa: int, b: int, bb: int, ab: int) -> float:
    """Pearson's correlation from the sums over ``n`` films, in whole numbers up to the last step, so that naught is naught; 0
    where one of the two gave every film the same."""
    spread = (n * aa - a * a) * (n * bb - b * b)
    return (n * ab - a * b) / math.sqrt(spread) if spread > 0 else 0.0


def _likeness(mine: Sequence[int], theirs: Sequence[int]) -> tuple[int, float, float]:
    """The films both rated, the correlation over them, and the other viewer's mean over them."""
    pairs = [(a, b) for a, b in zip(mine, theirs, strict=True) if a > 0 and b > 0]
    if not pairs:
        return 0, 0.0, 0.0
    n, a, b = len(pairs), sum(a for a, _ in pairs), sum(b for _, b in pairs)
    aa, bb, ab = sum(a * a for a, _ in pairs), sum(b * b for _, b in pairs), sum(a * b for a, b in pairs)
    return n, _correlation(n, a, aa, b, bb, ab), b / n


def _on_scale(value: float) -> float:
    return min(float(STARS), max(1.0, value))


def guess(stars: Sequence[int], table: Table) -> Guess:
    """What the table says about the sixth film to one who gave the first five ``stars``."""
    rows = EIGHT if table == "eight" else PAPER
    if len(stars) != RATED or any(star not in range(STARS + 1) for star in stars):
        raise ValueError(f"{RATED} films with 0 to {STARS} stars")
    given = [star for star in stars if star > 0]
    if not given:
        raise ValueError("at least one film rated")
    mean = sum(given) / len(given)
    found = []
    for row in rows:
        common, likeness, theirs = _likeness(stars, row[:RATED])
        seen = row[RATED] > 0
        found.append((common, likeness if seen else 0.0, row[RATED] - theirs if seen and common > 0 else 0.0))
    weight = sum(abs(likeness) for _, likeness, _ in found)
    voices = [
        Voice(common, likeness, above, likeness * above / weight if weight > 0 else 0.0)
        for common, likeness, above in found
    ]
    sixth = [row[RATED] for row in rows if row[RATED] > 0]
    value = mean + sum(voice.push for voice in voices) if weight > 0 else None
    return Guess(mean, voices, value, None if value is None else _on_scale(value), sum(sixth) / len(sixth))


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return (t ^ (t >> 14)) / 4294967296


def _ratings(seed: int, taste: float, chance: float) -> list[list[int]]:
    """The town's table: the crowd's rows, then the newcomers'; the films to rate, then those to guess."""
    films, viewers = MOST_RATED + GUESSED, CROWD + NEWCOMERS
    side = [2 * _draw(seed, i) - 1 for i in range(3 * (films + viewers))]
    # An even draw from -1 to 1 has the standard deviation 1/√3, two such products added √2/3, two draws added (less 1) 1/√6.
    film, viewer = FILM_SHARE * math.sqrt(3), VIEWER_SHARE * math.sqrt(3)
    tastes, luck = taste * 3 / math.sqrt(2), chance * math.sqrt(6)
    rows = []
    at = len(side)
    for v in range(viewers):
        own, first, second = side[3 * (films + v) : 3 * (films + v) + 3]
        row = []
        for f in range(films):
            share, one, two = side[3 * f : 3 * f + 3]
            value = MIDDLE + film * share + viewer * own + tastes * (first * one + second * two)
            value += luck * (_draw(seed, at) + _draw(seed, at + 1) - 1)
            at += 2
            row.append(min(STARS, max(1, math.floor(value + 0.5))))
        rows.append(row)
    return rows


def _misses(crowd: list[list[int]], films: list[float], mine: list[int]) -> list[list[float]]:
    """One newcomer: for each number of films rated from 2 on, the three rules' summed squares over the films guessed, whose means
    in the crowd are ``films``."""
    a = aa = 0
    b, bb, ab = [0] * CROWD, [0] * CROWD, [0] * CROWD
    out = []
    for n in range(1, MOST_RATED + 1):
        star = mine[n - 1]
        a, aa = a + star, aa + star * star
        for v, row in enumerate(crowd):
            other = row[n - 1]
            b[v] += other
            bb[v] += other * other
            ab[v] += star * other
        if n < 2:
            continue
        weights = [_correlation(n, a, aa, b[v], bb[v], ab[v]) for v in range(CROWD)]
        total = sum(abs(weight) for weight in weights)
        own = sum(weight * b[v] / n for v, weight in enumerate(weights))
        strictness = a / n - sum(b) / (n * CROWD)
        squares = [0.0, 0.0, 0.0]
        for g, film in enumerate(films, MOST_RATED):
            said = sum(weight * row[g] for weight, row in zip(weights, crowd, strict=True)) - own
            like = a / n + said / total if total > 0 else film + strictness
            for rule, value in enumerate((film, film + strictness, like)):
                squares[rule] += (_on_scale(value) - mine[g]) ** 2
        out.append(squares)
    return out


def town(seed: int, taste: float, chance: float) -> list[list[float]]:
    """The typical miss (root mean square, in stars) of the three rules for 2, 3, … ``MOST_RATED`` films rated."""
    if not 0 <= taste <= MOST_TASTE or not 0 <= chance <= MOST_CHANCE:
        raise ValueError("tastes and chance from 0 to 1 star")
    rows = _ratings(seed, taste, chance)
    crowd = rows[:CROWD]
    films = [sum(row[g] for row in crowd) / CROWD for g in range(MOST_RATED, MOST_RATED + GUESSED)]
    sums = [[0.0] * 3 for _ in range(MOST_RATED - 1)]
    for mine in rows[CROWD:]:
        for total, squares in zip(sums, _misses(crowd, films, mine), strict=True):
            for rule in range(3):
                total[rule] += squares[rule]
    return [[math.sqrt(square / (NEWCOMERS * GUESSED)) for square in total] for total in sums]
