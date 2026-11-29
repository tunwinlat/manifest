import { useNavigate, useSearchParams } from '@solidjs/router';
import { onMount, type Component } from 'solid-js';
import { isSafeInternalRedirect } from '../services/auth-redirects.js';

const Discovery: Component = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  onMount(() => {
    const next = Array.isArray(params.next) ? params.next[0] : params.next;
    navigate(isSafeInternalRedirect(next) ? next : '/', { replace: true });
  });
  return null;
};

export default Discovery;
