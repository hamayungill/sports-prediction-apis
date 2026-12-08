export interface Score {
  awayScore: number
  homeScore: number
}

export const POINTS = {
  EXACT_SCORE: 5,
  GOAL_DIFFERENCE: 3,
  OUTCOME: 2,
  MISS: 0,
} as const

const outcome = ({ homeScore, awayScore }: Score) => Math.sign(homeScore - awayScore)
const goalDifference = ({ homeScore, awayScore }: Score) => homeScore - awayScore

/**
 * Pure scoring rules, kept free of I/O so they are trivial to test and change.
 *  - exact score           -> 5
 *  - right goal difference -> 3 (implies the right outcome)
 *  - right outcome         -> 2
 *  - otherwise             -> 0
 */
export const scorePrediction = (prediction: Score, result: Score): number => {
  if (prediction.homeScore === result.homeScore && prediction.awayScore === result.awayScore) {
    return POINTS.EXACT_SCORE
  }
  if (outcome(prediction) !== outcome(result)) return POINTS.MISS
  if (goalDifference(prediction) === goalDifference(result)) return POINTS.GOAL_DIFFERENCE
  return POINTS.OUTCOME
}
