import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

let adminApp: App;
let adminFirestore: Firestore;

export function getAdminFirestore(): Firestore {
  if (!adminFirestore) {
    if (!getApps().length) {
      // In development, use project ID only (relies on Application Default Credentials or emulator)
      // In production, use service account credentials from environment variables
      if (process.env.FIREBASE_PRIVATE_KEY) {
        adminApp = initializeApp({
          credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID || 'studio-2197856989-604f5',
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
          }),
        });
      } else {
        adminApp = initializeApp({
          projectId: process.env.FIREBASE_PROJECT_ID || 'studio-2197856989-604f5',
        });
      }
    }
    adminFirestore = getFirestore();
  }
  return adminFirestore;
}
