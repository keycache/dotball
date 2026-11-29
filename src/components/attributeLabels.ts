import type { PlayerAttributes } from '../game/models/types'

export interface AttributeLabel {
  key: keyof PlayerAttributes
  /** Column heading. */
  short: string
  /** Name used in the legend and the team averages. */
  name: string
  description: string
}

/** Display order matches ATTRIBUTE_KEYS. */
export const ATTRIBUTE_LABELS: readonly AttributeLabel[] = [
  { key: 'attack', short: 'ATT', name: 'Attack', description: 'Skill when the team has the ball' },
  {
    key: 'defend',
    short: 'DEF',
    name: 'Defence',
    description: 'Skill when the team does not have the ball',
  },
  {
    key: 'transitionToAttack',
    short: 'T→A',
    name: 'Transition to attack',
    description: 'Speed burst in the few seconds after the team wins the ball',
  },
  {
    key: 'transitionToDefense',
    short: 'T→D',
    name: 'Transition to defence',
    description: 'Speed burst in the few seconds after the team loses the ball',
  },
  {
    key: 'ballControl',
    short: 'BC',
    name: 'Ball control',
    description: 'Receiving and keeping the ball',
  },
  {
    key: 'accuracy',
    short: 'ACC',
    name: 'Accuracy',
    description: 'Aim of passes, shots and penalties',
  },
  { key: 'pace', short: 'PAC', name: 'Pace', description: 'Running speed' },
  {
    key: 'shotPower',
    short: 'PWR',
    name: 'Shot power',
    description: 'Speed of passes, shots and penalties',
  },
]
