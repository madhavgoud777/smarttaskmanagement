/**
 * Smart Engine - Core Logic for Task Prioritization
 */

class SmartEngine {
    constructor() {
        this.procrastinatorMode = false;
        
        // Weights for the scoring algorithm
        this.weights = {
            deadline: 40,
            importance: 30,
            effort: 20,
            behavior: 10
        };
    }

    setProcrastinatorMode(isActive) {
        this.procrastinatorMode = isActive;
    }

    /**
     * Calculates a priority score (0-100+) for a task.
     * Higher score = higher priority.
     */
    calculateScore(task) {
        const now = new Date();
        const deadlineDate = new Date(task.deadline);
        
        // Time diff in hours
        const hoursUntilDeadline = (deadlineDate - now) / (1000 * 60 * 60);
        let deadlineScore = 0;
        
        if (hoursUntilDeadline <= 0) {
            deadlineScore = 150; // Overdue or exact time (super high priority)
        } else if (hoursUntilDeadline <= 24) {
            // Less than 24h away -> maps from 100 down to 60
            deadlineScore = 100 - (hoursUntilDeadline * (40 / 24));
        } else if (hoursUntilDeadline <= 72) {
            // 1-3 days away
            deadlineScore = 60 - ((hoursUntilDeadline - 24) * (30 / 48));
        } else {
            // Further away -> decays
            deadlineScore = Math.max(0, 30 - (hoursUntilDeadline * 0.1));
        }

        // Importance Component (1=Low, 2=Medium, 3=High, 4=Critical)
        const importanceScore = parseInt(task.importance) * 25;

        // Effort Component (Estimated Hours)
        // High effort tasks get a boost to encourage starting earlier
        let effortScore = Math.min(task.hours * 10, 100); 

        // Behavior Adjustments
        let behaviorBoost = 0;
        if (this.procrastinatorMode) {
            if (hoursUntilDeadline < 72 && task.hours > 2) {
                // Warning earlier
                behaviorBoost = 100; // Drastic boost so it bubbles up early
            } else if (hoursUntilDeadline < 48) {
                behaviorBoost = 50;
            }
        }

        // Weighted Average
        const finalScore = 
            (deadlineScore * (this.weights.deadline / 100)) +
            (importanceScore * (this.weights.importance / 100)) +
            (effortScore * (this.weights.effort / 100)) +
            (behaviorBoost * (this.weights.behavior / 100));

        return finalScore;
    }

    analyzeTasks(tasks) {
        // Calculate scores
        tasks.forEach(task => {
            if (task.completed) {
                task.score = -1; // Completed tasks go to bottom
            } else {
                task.score = this.calculateScore(task);
            }
        });

        // Sort descending
        return tasks.sort((a, b) => b.score - a.score);
    }

    generateInsights(tasks) {
        const insights = [];
        const activeTasks = tasks.filter(t => !t.completed);

        if (activeTasks.length === 0) {
            return [{ text: "You're all caught up! Consider adding new goals.", type: 'normal' }];
        }

        const topTask = activeTasks[0];
        const now = new Date();
        const topDeadline = new Date(topTask.deadline);
        const hoursNext = (topDeadline - now) / 3600000;

        // Urgent deadline
        if (hoursNext < 24 && hoursNext > 0) {
            insights.push({
                text: `<strong>Urgent:</strong> Your top priority is "${topTask.title}". It's due in exactly ${Math.round(hoursNext)} hours!`,
                type: 'urgent'
            });
        } else if (hoursNext <= 0) {
            insights.push({
                text: `<strong>Overdue:</strong> "${topTask.title}" needs your immediate attention!`,
                type: 'urgent'
            });
        }

        // Effort Insight
        if (hoursNext > 0 && hoursNext < 48 && topTask.hours > (hoursNext * 0.25)) {
            insights.push({
                text: `<strong>Warning:</strong> "${topTask.title}" expects ${topTask.hours}h of work in the next ${Math.round(hoursNext)}h. Start immediately to avoid rushing.`,
                type: 'urgent'
            });
        }

        // Behavior Insight
        if (this.procrastinatorMode) {
            insights.push({
                text: `<strong>AI Notice:</strong> System detected delayed task patterns. Priorities and warnings have been artificially shifted earlier to compensate.`,
                type: 'normal'
            });
        }

        // Summary Insight
        const totalHours = activeTasks.reduce((acc, t) => acc + parseFloat(t.hours), 0);
        insights.push({
            text: `You have an estimated <strong>${totalHours} hours</strong> of focused work remaining across ${activeTasks.length} pending tasks.`,
            type: 'normal'
        });

        return insights;
    }
}
