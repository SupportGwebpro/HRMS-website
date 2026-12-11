// 21st.dev / Magic UI "Number Ticker" (https://21st.dev/@dillionverma/components/number-ticker) as a
// React island. Server HTML shows the final value. After hydration, a value still below the fold drops
// to zero and springs up to its value when it scrolls into view. Only plain "prefix number suffix"
// values animate (−62%, 3 wks, 94%); anything else (12 → 1, 1,150) stays as written.
//   <strong class="num"><NumberTicker client:idle value="−62%" /></strong>
import { useEffect, useRef } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react';

const NUM = /^([^\d]*?)(\d+(?:\.\d+)?)([^\d]*)$/;

export default function NumberTicker({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const m = value.trim().match(NUM);
  const target = m ? Number(m[2]) : 0;
  const mv = useMotionValue(target);
  const spring = useSpring(mv, { stiffness: 120, damping: 26 });

  useEffect(() => {
    const el = ref.current;
    if (!m || !el || reduce || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < innerHeight) return; // on screen already: leave the real value
    const dec = (m[2].split('.')[1] || '').length;
    const show = (v: number) => { el.textContent = m[1] + v.toFixed(dec) + m[3]; };
    const off = spring.on('change', show);
    const done = spring.on('animationComplete', () => { el.textContent = value; });
    mv.jump(0); spring.jump(0); show(0);
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { mv.set(target); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { off(); done(); io.disconnect(); el.textContent = value; };
  }, [reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span ref={ref}>{value}</span>;
}
