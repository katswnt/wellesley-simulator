import {inject} from '@vercel/analytics';

// Only public visits belong in the production visitor count.
if (['wellesleysimulator.katswint.com', 'wellesley-simulator.vercel.app'].includes(location.hostname)) {
  inject({mode: 'production'});
}
