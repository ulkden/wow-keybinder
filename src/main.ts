import { mount } from 'svelte';
import App from './ui/App.svelte';
import './theme/tokens.css';
import './app.css';
import './theme/components.css';

const target = document.getElementById('app');
if (!target) throw new Error('index.html has no #app element');

export default mount(App, { target });
