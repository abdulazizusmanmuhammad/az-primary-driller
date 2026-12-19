import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

export function useStudentAttempts(studentId) {
  const queryClient = useQueryClient();

  const { data: attemptsData = [], isLoading, refetch } = useQuery({
    queryKey: ['studentAttempts', studentId],
    queryFn: async () => {
      const { attempts } = await api.get('/api/student/attempts');
      return attempts;
    },
    enabled: Boolean(studentId),
  });

  const startAttemptMutation = useMutation({
    mutationFn: async (examinationId) => {
      const { attempt } = await api.post(`/api/student/examinations/${examinationId}/attempts`);
      return attempt;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentAttempts', studentId] });
      queryClient.invalidateQueries({ queryKey: ['examinations'] });
    },
  });

  const saveAnswersMutation = useMutation({
    mutationFn: async ({ attemptId, answers }) => {
      await api.post(`/api/student/attempts/${attemptId}/answers`, { answers });
      return { attemptId, answers };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentAttempts', studentId] });
    },
  });

  const submitAttemptMutation = useMutation({
    mutationFn: async (attemptId) => {
      const result = await api.post(`/api/student/attempts/${attemptId}/submit`);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentAttempts', studentId] });
      queryClient.invalidateQueries({ queryKey: ['studentProgress', studentId] });
      queryClient.invalidateQueries({ queryKey: ['examinations'] });
    },
  });

  const studentAttempts = attemptsData.filter((a) => a.studentId === studentId || !studentId);

  const saveAttempt = useCallback(
    (attempt) => {
      // Attempt creation is handled via startAttemptMutation
      return attempt;
    },
    []
  );

  const saveAnswer = useCallback(
    (answer) => {
      saveAnswersMutation.mutate({ attemptId: answer.attemptId, answers: [answer] });
    },
    [saveAnswersMutation]
  );

  const getAttemptAnswers = useCallback(() => {
    // Answers are returned as part of the attempt detail
    return [];
  }, []);

  const getAttemptById = useCallback(
    (attemptId) => {
      return studentAttempts.find((a) => a.id === attemptId) || null;
    },
    [studentAttempts]
  );

  const getAttemptsByStudent = useCallback(
    (sid) => {
      return attemptsData.filter((a) => a.studentId === sid);
    },
    [attemptsData]
  );

  const refreshFromStorage = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    attempts: studentAttempts,
    isLoading,
    saveAttempt,
    saveAnswer,
    getAttemptAnswers,
    getAttemptById,
    getAttemptsByStudent,
    refreshFromStorage,
    startAttempt: (examinationId) => startAttemptMutation.mutate(examinationId),
    submitAttempt: (attemptId) => submitAttemptMutation.mutate(attemptId),
  };
}