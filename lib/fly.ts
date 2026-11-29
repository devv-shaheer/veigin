const GHOST_W = 56;
const GHOST_H = 72;

type FlyArgs = {
  from: DOMRect;
  to: DOMRect;
  imageUrl?: string | null;
  onLand: () => void;
};

const centre = (r: DOMRect) => ({
  x: r.left + r.width / 2,
  y: r.top + r.height / 2,
});

const tf = (x: number, y: number, s: number) =>
  `translate(${x - GHOST_W / 2}px, ${y - GHOST_H / 2}px) scale(${s})`;

export function flyToTarget({ from, to, imageUrl, onLand }: FlyArgs) {
  const start = centre(from);
  const end = centre(to);

  const ghost = document.createElement("div");
  Object.assign(ghost.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${GHOST_W}px`,
    height: `${GHOST_H}px`,
    zIndex: "9999",
    pointerEvents: "none",
    border: "1px solid var(--color-accent)",
    background: "var(--color-surface)",
    willChange: "transform, opacity",
  });
  if (imageUrl) {
    ghost.style.backgroundImage = `url(${JSON.stringify(imageUrl)})`;
    ghost.style.backgroundSize = "cover";
    ghost.style.backgroundPosition = "center";
  }
  const tab = document.createElement("span");
  Object.assign(tab.style, {
    position: "absolute",
    right: "0",
    top: "0",
    width: "8px",
    height: "8px",
    background: "var(--color-accent)",
  });
  ghost.appendChild(tab);
  document.body.appendChild(ghost);

  // Phase 1: pop up out of the button. Phase 2: arc to the cart.
  const popped = { x: start.x, y: start.y - 36 };
  const ctrl = { x: (popped.x + end.x) / 2, y: Math.min(popped.y, end.y) - 140 };
  const STEPS = 24;

  const frames: Keyframe[] = [
    { transform: tf(start.x, start.y, 0.3), opacity: 0, offset: 0 },
    { transform: tf(popped.x, popped.y, 1.1), opacity: 1, offset: 0.2 },
  ];
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS;
    const u = 1 - t;
    const x = u * u * popped.x + 2 * u * t * ctrl.x + t * t * end.x;
    const y = u * u * popped.y + 2 * u * t * ctrl.y + t * t * end.y;
    frames.push({
      transform: tf(x, y, 1.1 - 0.9 * t),
      opacity: t > 0.9 ? 1 - (t - 0.9) * 6 : 1,
      offset: 0.2 + 0.8 * t,
    });
  }

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    ghost.remove();
    onLand();
  };

  const anim = ghost.animate(frames, {
    duration: 850,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
    fill: "forwards",
  });
  anim.finished.then(finish, finish);
}

export function bump(el: HTMLElement) {
  el.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.35)" },
      { transform: "scale(1)" },
    ],
    { duration: 320, easing: "ease-out" },
  );
}