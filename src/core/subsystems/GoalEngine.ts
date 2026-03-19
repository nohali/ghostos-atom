export interface Goal {
  id: string;
  label: string;
  progress: number; // 0-100
  status: 'pending' | 'active' | 'completed' | 'failed';
  subGoals?: Goal[];
}

export class GoalEngine {
  private currentGoal: Goal | null = null;
  private history: Goal[] = [];

  public setGoal(goal: Goal) {
    if (this.currentGoal) {
      this.history.push(this.currentGoal);
    }
    this.currentGoal = goal;
  }

  public updateProgress(id: string, progress: number) {
    if (this.currentGoal && this.currentGoal.id === id) {
      this.currentGoal.progress = progress;
      if (progress >= 100) {
        this.currentGoal.status = 'completed';
      }
    } else if (this.currentGoal && this.currentGoal.subGoals) {
      const subGoal = this.currentGoal.subGoals.find(sg => sg.id === id);
      if (subGoal) {
        subGoal.progress = progress;
        if (progress >= 100) {
          subGoal.status = 'completed';
        }
      }
    }
  }

  public getCurrentGoal(): Goal | null {
    return this.currentGoal;
  }

  public getHistory(): Goal[] {
    return [...this.history];
  }
}
