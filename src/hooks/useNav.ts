import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// Maps the original window-routing page names to React Router paths.
const PAGE_TO_PATH: Record<string, string> = {
  home:     '/',
  courses:  '/courses',
  plan:     '/plan',
  progress: '/progress',
  tutor:    '/tutor',
};

/**
 * Drop-in replacement for the original `navigate(page, params)` pattern.
 * Preserves the same call signature used throughout the prototype so
 * each page component needs minimal changes.
 */
export function useNav() {
  const navigate = useNavigate();

  return useCallback(
    (page: string, params: Record<string, string> = {}) => {
      if (page === 'course') {
        navigate(`/courses/${params.courseId ?? ''}`);
      } else {
        navigate(PAGE_TO_PATH[page] ?? '/');
      }
      window.scrollTo(0, 0);
    },
    [navigate]
  );
}
