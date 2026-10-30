import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { app } from '@/lib/firebase';

export const functions = getFunctions(app, 'us-central1');

if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
}
