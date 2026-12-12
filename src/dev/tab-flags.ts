// § flags tab: one switch per flag (src/data/flags.json), and the way out of dev mode.
import { FLAGS } from './flags';
import type { DevTab } from './panel';

export const flagsTab: DevTab = {
  id: 'flags',
  label: 'Flags',
  mount(body, _ctx, dev) {
    for (const def of FLAGS) {
      const row = document.createElement('div');
      row.className = 'wt-dev-row';
      const text = document.createElement('div');
      text.innerHTML = '<strong></strong><p></p>';
      text.querySelector('strong')!.textContent = def.label;
      text.querySelector('p')!.textContent = def.about;
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-label', def.label);
      const paint = (): void => {
        const on = dev.flags.on(def.id);
        sw.setAttribute('aria-checked', String(on));
        sw.textContent = on ? 'On' : 'Off';
      };
      sw.addEventListener('click', () => { dev.flags.set(def.id, !dev.flags.on(def.id)); paint(); dev.note('info', `Flag ${def.id} ${dev.flags.on(def.id) ? 'on' : 'off'}`); });
      paint();
      row.append(text, sw);
      body.appendChild(row);
    }
    const actions = document.createElement('div');
    actions.className = 'wt-dev-actions';
    const leave = document.createElement('button');
    leave.type = 'button';
    leave.textContent = 'Leave dev mode';
    leave.addEventListener('click', () => dev.leave());
    actions.appendChild(leave);
    body.appendChild(actions);
    return () => undefined;
  },
};
