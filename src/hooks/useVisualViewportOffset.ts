import { useEffect, useState } from 'react';

/**
 * Tracks iOS Safari / Android virtual keyboard height via window.visualViewport
 * so pinned bottom docks and chat/Q&A inputs stay above the keyboard.
 */
export function useVisualViewportOffset(): number {
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;

    const updateOffset = () => {
      const diff = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardOffset(diff > 40 ? diff : 0);
    };

    updateOffset();
    vv.addEventListener('resize', updateOffset);
    vv.addEventListener('scroll', updateOffset);
    return () => {
      vv.removeEventListener('resize', updateOffset);
      vv.removeEventListener('scroll', updateOffset);
    };
  }, []);

  return keyboardOffset;
}
