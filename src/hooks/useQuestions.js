import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { ROUTES } from '../utils/routes';

export function useQuestions() {
  const queryClient = useQueryClient();

  const { data: questions = [], isLoading, refetch } = useQuery({
    queryKey: ['questions'],
    queryFn: async () => {
      const { questions: qs } = await api.get('/api/questions');
      return qs;
    },
  });

  const saveQuestionMutation = useMutation({
    mutationFn: async (question) => {
      if (question.id) {
        const { question: updated } = await api.patch(`/api/questions/${question.id}`, {
          classId: question.classId,
          subjectId: question.subjectId,
          topicId: question.topicId,
          type: question.type,
          prompt: question.prompt,
          options: question.options,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          difficulty: question.difficulty,
          isPublished: question.isPublished,
        });
        return updated;
      }
      const { question: created } = await api.post('/api/questions', {
        classId: question.classId,
        subjectId: question.subjectId,
        topicId: question.topicId,
        type: question.type,
        prompt: question.prompt,
        options: question.options,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        difficulty: question.difficulty,
        isPublished: question.isPublished,
      });
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/questions/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
  });

  const publishQuestionMutation = useMutation({
    mutationFn: async ({ id, isPublished }) => {
      const { question: updated } = await api.patch(`/api/questions/${id}`, {
        isPublished,
      });
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
  });

  const getQuestionsByTopic = useCallback(
    (topicId, includeUnpublished = false) =>
      questions.filter(
        (q) =>
          (!topicId || q.topicId === topicId) &&
          (includeUnpublished || q.isPublished)
      ),
    [questions]
  );

  const getPublishedQuestionsByTopic = useCallback(
    (topicId) => getQuestionsByTopic(topicId, false),
    [getQuestionsByTopic]
  );

  const getQuestionById = useCallback(
    (id) => questions.find((q) => q.id === id),
    [questions]
  );

  const saveQuestion = useCallback(
    (question) => {
      saveQuestionMutation.mutate(question);
      return saveQuestionMutation.data || question;
    },
    [saveQuestionMutation]
  );

  const deleteQuestion = useCallback(
    (id) => {
      deleteQuestionMutation.mutate(id);
    },
    [deleteQuestionMutation]
  );

  const publishQuestion = useCallback(
    (id, isPublished) => {
      publishQuestionMutation.mutate({ id, isPublished });
    },
    [publishQuestionMutation]
  );

  const refreshFromStorage = useCallback(() => {
    refetch();
  }, [refetch]);

  return {
    questions,
    isLoading,
    getQuestionsByTopic,
    getPublishedQuestionsByTopic,
    getQuestionById,
    saveQuestion,
    deleteQuestion,
    publishQuestion,
    refreshFromStorage,
  };
}