// 21st.dev "Text Blur Reveal" (https://21st.dev/@wensity/components/text-blur-reveal) as a React island.
// Server HTML shows the words fully visible, so the heading reads without JavaScript.
// After hydration, a heading that is still below the fold hides, then blurs in word by word when
// it scrolls into view: .45s per word, stagger capped at .3s, so the whole reveal ends within .75s.
// Use inside the heading so the page keeps its own tag, id and classes:
//   <h2 class="h2" id="x"><TextBlurReveal client:idle text="..." /></h2>
import { useEffect, useRef, useState } from 'react';

type Phase = 'rest' | 'hidden' | 'show';

export default function TextBlurReveal({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>('rest');

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return; // already on screen: never hide what was read
    setPhase('hidden');
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { setPhase('show'); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The motion itself is the blurIn keyframes in styles/motion.css: CSS runs on the compositor,
  // so a busy main thread can't leave a heading stuck half-blurred.
  const words = text.trim().split(/\s+/);
  return (
    <span ref={ref} className={`tbr tbr--${phase}`}>
      {words.map((w, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span className="tbr__w" style={{ ['--i' as string]: i }}>{w}</span>
        </span>
      ))}
    </span>
  );
}
