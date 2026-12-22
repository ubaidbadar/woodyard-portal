import { seedDemo } from './test/demo_data';

// `yarn demo`: sample records first, then the real app. Not part of the published build.
await seedDemo();
await import('./main');
