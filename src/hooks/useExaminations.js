import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

export function useExaminations() {
  const queryClient = useQueryClient();

  const { data: examinations = [], isLoading, refetch } = useQuery({
    queryKey: ['examinations'],
    queryFn: async () => {
      const { examinations: exams } = await api.get('/api/examinations');
      return exams;
    },
  });

  const saveExaminationMutation = useMutation({
    mutationFn: async (examination) => {
      if (examination.id) {
        const { examination: updated } = await api.patch(`/api/examinations/${examination.id}`, {
          title: examination.title,
          classId: examination.classId,
          subjectId: examination.subjectId,
          durationMinutes: examination.durationMinutes,
          totalMarks: examination.totalMarks,
          passingMarks: examination.passingMarks,
          questionCount: examination.questionCount,
          isPublished: examination.isPublished,
          questionIds: examination.questionIds || [],
        });
        return updated;
      }
      const { examination: created } = await api.post('/api/examinations', {
        title: examination.title,
        classId: examination.classId,
        subjectId: examination.subjectId,
        durationMinutes: examination.durationMinutes,
        totalMarks: examination.totalMarks,
        passingMarks: examination.passingMarks,
        questionCount: examination.questionCount,
        isPublished: examination.isPublished,
        questionIds: examination.questionIds || [],
      });
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examinations'] });
    },
  });

  const deleteExaminationMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/examinations/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examinations'] });
    },
  });

  const publishExaminationMutation = useMutation({
    mutationFn: async ({ id, isPublished }) => {
      const { examination: updated } = await api.patch(`/api/examinations/${id}`, {
        isPublished,
      });
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examinations'] });
    },
  });

  const getExaminationById = useCallback(
    (id) => examinations.find((e) => e.id === id),
    [examinations]
  );

  const getQuestionsForExamination = useCallback(
    (examinationId) => {
      const exam = examinations.find((e) => e.id === examinationId);
      if (!exam) return [];
      return (exam.examQuestions || []).map((eq) => eq.questionId);
    },
    [examinations]
  );

  const saveExamination = useCallback(
    (examination) => {
      saveExaminationMutation.mutate(examination);
      return examination;
    },
    [saveExaminationMutation]
  );

  const deleteExamination = useCallback(
    (id) => {
      deleteExaminationMutation.mutate(id);
    },
    [deleteExaminationMutation]
  );

  const setExaminationQuestions = useCallback(() => {
    // This is handled by the saveExamination mutation which includes questionIds
  }, []);

  const publishExamination = useCallback(
    (id, isPublished) => {
      publishExaminationMutation.mutate({ id, isPublished });
    },
    [publishExaminationMutation]
  );

  const refreshFromStorage = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    examinations,
    examQuestions: [],
    isLoading,
    getExaminationById,
    getQuestionsForExamination,
    saveExamination,
    deleteExamination,
    setExaminationQuestions,
    publishExamination,
    refreshFromStorage,
  };
}