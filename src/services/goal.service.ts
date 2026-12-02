import { GoalContribution, SavingGoal } from '../types/finance.types';
import { STORAGE_KEYS, readUserRows, replaceUserRows } from '../lib/storage';

export function getUserGoals(userId: string): SavingGoal[] {
  return readUserRows<SavingGoal>(STORAGE_KEYS.GOALS, userId);
}

export function saveUserGoals(userId: string, goals: SavingGoal[]): void {
  replaceUserRows(STORAGE_KEYS.GOALS, userId, goals);
}

export function getUserGoalContributions(userId: string): GoalContribution[] {
  return readUserRows<GoalContribution>(STORAGE_KEYS.GOAL_CONTRIBUTIONS, userId).sort((a, b) =>
    b.datetime.localeCompare(a.datetime)
  );
}

export function saveUserGoalContributions(userId: string, items: GoalContribution[]): void {
  replaceUserRows(STORAGE_KEYS.GOAL_CONTRIBUTIONS, userId, items);
}
