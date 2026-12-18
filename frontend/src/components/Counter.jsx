import { useEffect, useRef } from "react";

const format = new Intl.NumberFormat("en-IN",{maximumFractionDigits:1});

export default function Counter({value}) {
  const node = useRef(null);
  useEffect(()=>{
    const target = node.current;
    if (!value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const animation = {};
    function draw(now) {
      const t = Math.min(1, Math.max(0,(now-start)/450));
      target.textContent = format.format(t===1 ? value : Math.floor(value*(1-(1-t)**3)));
      if (t<1) animation.frame = requestAnimationFrame(draw);
    }
    animation.frame = requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(animation.frame);
  }, [value]);
  return <><span className="sr-only">{format.format(value)}</span><span ref={node} aria-hidden="true">{format.format(value)}</span></>;
}
