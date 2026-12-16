// § stick view (Build 43, D-108): the walk stick, drawn where the finger landed once it starts walking: a soft ring
// (the reach) and a knob under the thumb. Plain DOM, no pointer events (touches go to the game surface underneath).
import { STICK } from '../input/stick';
import type { StickDraw } from '../input/stick-input';

const CSS = `
.wt-stick { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 4; display: none; }
.wt-stick.on { display: block; }
.wt-stick .ring { position: absolute; border-radius: 50%; border: 2px solid rgba(243,234,216,.55);
  background: radial-gradient(circle, rgba(15,26,36,.10) 40%, rgba(15,26,36,.32) 100%);
  box-shadow: 0 0 0 1px rgba(15,26,36,.25); }
.wt-stick .knob { position: absolute; width: 48px; height: 48px; margin: -24px 0 0 -24px; border-radius: 50%;
  background: radial-gradient(circle at 40% 35%, rgba(255,250,240,.92), rgba(214,200,176,.78));
  box-shadow: 0 2px 6px rgba(0,0,0,.35); }
`;

export function showStick(parent: HTMLElement): StickDraw & { el: HTMLElement } {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const el = document.createElement('div');
  el.className = 'wt-stick';
  el.setAttribute('aria-hidden', 'true');
  const r = STICK.radius + 24; // the knob's rim stays inside the ring
  el.innerHTML = `<div class="ring" style="width:${2 * r}px;height:${2 * r}px;left:${-r}px;top:${-r}px"></div><div class="knob"></div>`;
  const knob = el.lastElementChild as HTMLElement;
  parent.appendChild(el);
  return {
    el,
    show(x, y) { el.style.transform = `translate(${x}px, ${y}px)`; knob.style.transform = ''; el.classList.add('on'); },
    knob(ox, oy) { knob.style.transform = `translate(${ox}px, ${oy}px)`; },
    hide() { el.classList.remove('on'); },
  };
}
