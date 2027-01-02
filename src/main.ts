import { mount, unmount } from 'svelte';
import { systemOf } from './core/system-shortcuts.ts';
import { readAddress, writeAddress } from './ui/address.ts';
import App from './ui/App.svelte';
import { isPhone } from './ui/phone.ts';
import './theme/tokens.css';
import './app.css';
import './theme/components.css';

const target = document.getElementById('app');
if (!target) throw new Error('index.html has no #app element');

/** The player's choice ends with the page: nothing is stored (N2). */
let system = systemOf(navigator.userAgent);

/** Read once: a change while the page is open would end an edit that is under way. */
const phone = isPhone(navigator.userAgent, Math.min(screen.width, screen.height));

let app: { focusHeading: () => void } | undefined;

/** Another layout is like another page: selection, undo, a drag and an open dialog end with it. */
const showAddress = () => {
  const link = readAddress();
  if (!link) return;
  const before = app;
  if (before) void unmount(before);
  app = mount(App, {
    target,
    props: {
      ...(link.ok ? { start: link.layout, onchange: writeAddress } : { refused: link.reason }),
      phone,
      system,
      onsystem: (chosen) => (system = chosen),
    },
  });
  if (before) app.focusHeading(); // when the page loads, nothing takes the focus
};

addEventListener('hashchange', showAddress);
showAddress();
