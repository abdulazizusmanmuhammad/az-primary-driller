import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function useCurriculum() {

  const { data: classes = [], isLoading: classesLoading, refetch: refetchClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const { classes: cls } = await api.get('/api/classes');
      return cls;
    },
  });

  const { data: subjects = [], isLoading: subjectsLoading, refetch: refetchSubjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => {
      const { subjects: subs } = await api.get('/api/subjects');
      return subs;
    },
  });

  const { data: topics = [], isLoading: topicsLoading, refetch: refetchTopics } = useQuery({
    queryKey: ['topics'],
    queryFn: async () => {
      const { topics: tops } = await api.get('/api/topics');
      return tops;
    },
  });

  const getTopicsFor = useCallback(
    (classId, subjectId) =>
      topics.filter(
        (topic) =>
          (!classId || topic.classId === classId) &&
          (!subjectId || topic.subjectId === subjectId)
      ),
    [topics]
  );

  const reloadCurriculum = useCallback(() => {
    refetchClasses();
    refetchSubjects();
    refetchTopics();
  }, [refetchClasses, refetchSubjects, refetchTopics]);

  return {
    classes,
    subjects,
    topics,
    isLoading: classesLoading || subjectsLoading || topicsLoading,
    getTopicsFor,
    reloadCurriculum,
  };
}
