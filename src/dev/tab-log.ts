// § log tab: warnings, errors and game events with the state at that moment, newest first; copy and clear.
import { formatLog } from './log-store';
import type { DevTab } from './panel';

const SHOWN = 100;

export const logTab: DevTab = {
  id: 'log',
  label: 'Log',
  mount(body, _ctx, dev) {
    const actions = document.createElement('div');
    actions.className = 'wt-dev-actions';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Copy log';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = 'Clear';
    const counts = document.createElement('span');
    actions.append(copy, clear, counts);
    const list = document.createElement('ul');
    list.className = 'wt-dev-log';
    body.append(actions, list);

    const paint = (): void => {
      const c = dev.log.counts();
      counts.textContent = `${c.error} errors · ${c.warn} warnings`;
      list.replaceChildren(...dev.log.entries().slice(-SHOWN).reverse().map((e) => {
        const li = document.createElement('li');
        li.className = e.level;
        li.textContent = `${e.t.toFixed(1)}s ${e.level === 'info' ? '' : `${e.level.toUpperCase()} `}${e.text}`;
        const s = document.createElement('small');
        s.textContent = e.state;
        li.appendChild(s);
        return li;
      }));
      if (!list.children.length) list.innerHTML = '<li>Nothing logged yet.</li>';
    };
    copy.addEventListener('click', async () => {
      const text = `Worldtender log\n${formatLog(dev.log.entries())}`;
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Copy blocked here'; }
      setTimeout(() => { copy.textContent = 'Copy log'; }, 1500);
    });
    clear.addEventListener('click', () => dev.log.clear());
    paint();
    return dev.log.listen(paint);
  },
};
