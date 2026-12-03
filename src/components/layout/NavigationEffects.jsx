import { useRevealOnScroll } from '../../hooks/useRevealOnScroll';
import { useRouteTransitions } from '../../hooks/useRouteTransitions';

export default function NavigationEffects() {
  useRouteTransitions();
  useRevealOnScroll();
  return null;
}
