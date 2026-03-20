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
    if (this.currentGoal && this.currentGoal.id !== goal.id) {
      this.history.push(this.currentGoal);
    }
    this.currentGoal = goal;
    this.currentGoal.status = 'active';
  }

  public addSubGoal(subGoal: Goal) {
    if (!this.currentGoal) return;
    if (!this.currentGoal.subGoals) this.currentGoal.subGoals = [];
    this.currentGoal.subGoals.push({ ...subGoal, status: 'pending' });
  }

  public completeSubGoal(id: string) {
    this.updateProgress(id, 100);
    this.checkMainGoalProgress();
  }

  private checkMainGoalProgress() {
    if (!this.currentGoal || !this.currentGoal.subGoals || this.currentGoal.subGoals.length === 0) return;
    
    const completed = this.currentGoal.subGoals.filter(sg => sg.status === 'completed').length;
    const total = this.currentGoal.subGoals.length;
    const progress = Math.round((completed / total) * 100);
    
    this.currentGoal.progress = progress;
    if (progress >= 100) {
      this.currentGoal.status = 'completed';
    }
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
