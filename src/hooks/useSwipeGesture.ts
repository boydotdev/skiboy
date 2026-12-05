import { useRef } from 'react';

interface SwipeOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  minDistance?: number;
  verticalThreshold?: number;
}

interface SwipeHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
}

/**
 * Custom hook for handling swipe gestures on touch devices
 *
 * @param options - Configuration object
 * @param options.onSwipeLeft - Callback when user swipes left
 * @param options.onSwipeRight - Callback when user swipes right
 * @param options.minDistance - Minimum swipe distance in pixels (default: 50)
 * @param options.verticalThreshold - Optional multiplier for vertical vs horizontal detection
 *
 * @returns Touch event handlers to spread onto the swipeable element
 *
 * @example
 * ```tsx
 * const swipeHandlers = useSwipeGesture({
 *   onSwipeLeft: () => navigateNext(),
 *   onSwipeRight: () => navigatePrev(),
 *   minDistance: 50
 * });
 *
 * return <div {...swipeHandlers}>Swipeable content</div>;
 * ```
 */
export function useSwipeGesture({
  onSwipeLeft,
  onSwipeRight,
  minDistance = 50,
  verticalThreshold,
}: SwipeOptions): SwipeHandlers {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const diffX = touchStartX.current - touchEndX;

    // If vertical threshold is provided, check Y axis to ensure horizontal swipe dominates
    if (verticalThreshold !== undefined && touchStartY.current !== null) {
      const touchEndY = e.changedTouches[0].clientY;
      const diffY = Math.abs(touchStartY.current - touchEndY);
      const absDiffX = Math.abs(diffX);

      // Only trigger if horizontal swipe is dominant over vertical scroll
      if (absDiffX < minDistance || absDiffX <= diffY * verticalThreshold) {
        touchStartX.current = null;
        touchStartY.current = null;
        return;
      }
    } else if (Math.abs(diffX) < minDistance) {
      // Simple horizontal distance check
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    // Trigger appropriate callback
    if (diffX > 0 && onSwipeLeft) {
      onSwipeLeft();
    } else if (diffX < 0 && onSwipeRight) {
      onSwipeRight();
    }

    // Reset refs
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return {
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd,
  };
}
