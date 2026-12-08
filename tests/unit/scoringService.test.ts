import { POINTS, type Score, scorePrediction } from '../../src/services/scoringService'

const s = (homeScore: number, awayScore: number): Score => ({ homeScore, awayScore })

describe('scorePrediction', () => {
  it.each<[string, Score, Score, number]>([
    ['exact home win', s(2, 1), s(2, 1), POINTS.EXACT_SCORE],
    ['exact goalless draw', s(0, 0), s(0, 0), POINTS.EXACT_SCORE],
    ['same margin, home win', s(3, 2), s(2, 1), POINTS.GOAL_DIFFERENCE],
    ['any non-exact draw', s(1, 1), s(2, 2), POINTS.GOAL_DIFFERENCE],
    ['same margin, away win', s(0, 2), s(1, 3), POINTS.GOAL_DIFFERENCE],
    ['right winner, wrong margin', s(1, 0), s(4, 0), POINTS.OUTCOME],
    ['right away winner, wrong margin', s(0, 1), s(1, 3), POINTS.OUTCOME],
    ['predicted win, was a draw', s(2, 1), s(1, 1), POINTS.MISS],
    ['predicted draw, was a win', s(1, 1), s(0, 1), POINTS.MISS],
    ['wrong winner', s(2, 0), s(0, 2), POINTS.MISS],
  ])('%s', (_case, prediction, result, expected) => {
    expect(scorePrediction(prediction, result)).toBe(expected)
  })
})
