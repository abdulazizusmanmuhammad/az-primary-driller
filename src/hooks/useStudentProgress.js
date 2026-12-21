import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

export function useStudentProgress(studentId) {
  const queryClient = useQueryClient();

  const { data: progressData, isLoading, refetch } = useQuery({
    queryKey: ['studentProgress', studentId],
    queryFn: async () => {
      const { progress, stats, badges, activities } = await api.get('/api/student/progress');
      return { progress, stats, badges, activities };
    },
    enabled: Boolean(studentId),
  });

  const setDailyGoalTargetMutation = useMutation({
    mutationFn: async (target) => {
      await api.patch('/api/student/profile', { dailyGoalTarget: target });
      return target;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentProgress', studentId] });
    },
  });

  const studentProgress = progressData?.progress?.find((p) => p.studentId === studentId) || {
    studentId: studentId || 'guest',
    masteryPercent: 0,
    drillsCompleted: 0,
    starsEarned: 0,
    milestoneLabel: 'Ready to Start',
  };

  const stats = progressData?.stats || null;
  const badges = progressData?.badges || [];
  const activities = progressData?.activities || [];

  const saveStudentUpdate = useCallback(() => {
    // Progress updates are handled server-side via exam submission
  }, []);

  const setDailyGoalTarget = useCallback(
    async (target) => {
      const numericTarget = Number(target);
      if (!Number.isFinite(numericTarget) || numericTarget < 5) return false;
      await setDailyGoalTargetMutation.mutateAsync(numericTarget);
      return true;
    },
    [setDailyGoalTargetMutation]
  );

  const refreshFromStorage = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    progress: {
      ...studentProgress,
      stars: stats?.stars || 0,
      learningPoints: stats?.learningPoints || 0,
      streakDays: stats?.streakDays || 0,
      dailyGoalTarget: stats?.dailyGoalTarget || 15,
      dailyGoalCompleted: stats?.dailyGoalCompleted || 0,
      lastCheckInDate: stats?.lastCheckInDate || null,
      unlockedBadgeIds: badges.map((b) => b.id),
      subjectProgress: Object.fromEntries(
        progressData?.progress?.map((p) => [p.subjectId, {
          masteryPercent: p.masteryPercent,
          drillsCompleted: p.drillsCompleted,
          starsEarned: p.starsEarned,
          milestoneLabel: p.milestoneLabel,
        }]) || []
      ),
      recentActivities: activities.map((a) => ({
        id: a.id,
        subjectName: a.subjectId || 'Learning',
        topic: a.topicId || 'Practice',
        mode: a.mode || 'Practice Mode',
        scoreText: a.scoreText || '0 / 0 (0%)',
        starsAwarded: a.starsAwarded || 0,
        dateLabel: new Date(a.occurredAt).toLocaleDateString('en-GB'),
      })),
    },
    isLoading,
    saveStudentUpdate,
    setDailyGoalTarget,
    refreshFromStorage,
  };
}
