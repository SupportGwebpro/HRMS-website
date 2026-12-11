// 21st.dev "Spotlight Card" (https://21st.dev/@infiniterraetincelle/components/spotlight-card) as a
// React island for a whole list of cards. The list markup stays static (passed in as children); the
// island only listens to the pointer and moves a brand-blue glow on a spring over the card under it.
// The glow itself is CSS (.spot in styles/motion.css) driven by --sx, --sy and --spot-a.
//   <SpotlightGroup client:idle as="ul" className="pain__list" item="li"> ...cards... </SpotlightGroup>
import { createElement, useRef, type PointerEvent, type ReactNode } from 'react';
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring } from 'motion/react';

type Props = {
  as?: 'div' | 'ul' | 'ol' | 'section';
  className?: string;
  id?: string;
  item: string; // CSS selector for one card inside the group
  children?: ReactNode;
};

const SPRING = { stiffness: 240, damping: 32, mass: 0.5 };
const EASE = [0.22, 1, 0.36, 1] as const;

export default function SpotlightGroup({ as = 'div', className, id, item, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0), py = useMotionValue(0), glow = useMotionValue(0);
  const sx = useSpring(px, SPRING), sy = useSpring(py, SPRING);

  useMotionValueEvent(sx, 'change', v => card.current?.style.setProperty('--sx', `${v.toFixed(1)}px`));
  useMotionValueEvent(sy, 'change', v => card.current?.style.setProperty('--sy', `${v.toFixed(1)}px`));
  useMotionValueEvent(glow, 'change', v => card.current?.style.setProperty('--spot-a', v.toFixed(3)));

  const fade = (to: number) => animate(glow, to, { duration: 0.28, ease: EASE });

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType === 'touch') return;
    const el = (e.target as Element).closest<HTMLElement>(item);
    if (!el || !root.current?.contains(el)) { fade(0); return; }
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (el !== card.current) {
      card.current?.style.setProperty('--spot-a', '0');
      card.current = el;
      el.classList.add('spot');
      px.jump(x); py.jump(y); sx.jump(x); sy.jump(y); glow.jump(0);
      fade(1);
    } else { px.set(x); py.set(y); }
  };

  return createElement(as, { ref: root, className, id, onPointerMove: onMove, onPointerLeave: () => fade(0) }, children);
}
