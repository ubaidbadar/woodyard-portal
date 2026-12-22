import { seedDemo } from './test/demo_data';
import { slowAuth } from './test/fake_auth';
import { slowFake } from './test/fake_firestore';

// `yarn demo`: sample records first, then the real app. Not part of the published build.
await seedDemo();
// `?slow=400`: every answer takes that long and new records are refused until saved, like the real servers.
const slow = Number(new URLSearchParams(location.search).get('slow') ?? sessionStorage.getItem('demo-slow') ?? 0);
sessionStorage.setItem('demo-slow', String(slow));
slowFake(slow);
slowAuth(slow);
await import('./main');
