const DOT_SIZE = 10;

type FlyArgs = { from: DOMRect; to: DOMRect; onLand: () => void };
const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const transform = (x: number, y: number, scale: number) => `translate3d(${x - DOT_SIZE / 2}px, ${y - DOT_SIZE / 2}px, 0) scale(${scale})`;

export function flyToTarget({ from, to, onLand }: FlyArgs) {
  const start = centre(from);
  const end = centre(to);
  const dot = document.createElement("span");
  Object.assign(dot.style, {
    position: "fixed", left: "0", top: "0", width: `${DOT_SIZE}px`, height: `${DOT_SIZE}px`,
    borderRadius: "50%", background: "#fff",
    boxShadow: "0 0 0 2px rgba(255,255,255,.14), 0 0 14px rgba(255,255,255,.5)",
    zIndex: "9999", pointerEvents: "none", willChange: "transform, opacity",
  });
  document.body.appendChild(dot);
  const control = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - Math.min(150, Math.max(64, Math.abs(start.x - end.x) * 0.18)) };
  const frames: Keyframe[] = [];
  const steps = 32;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const inverse = 1 - t;
    const x = inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x;
    const y = inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y;
    frames.push({ transform: transform(x, y, 1 - t * 0.28), opacity: t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1, offset: t });
  }
  let completed = false;
  const finish = () => { if (completed) return; completed = true; dot.remove(); onLand(); };
  dot.animate(frames, { duration: 720, easing: "cubic-bezier(.22,.75,.25,1)", fill: "forwards" }).finished.then(finish, finish);
}

export function bump(element: HTMLElement) {
  element.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}