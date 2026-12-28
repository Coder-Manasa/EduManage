import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      // Verifies Firebase ID tokens cryptographically against Google's public certs (zero IAM needed).
      projectId: firebaseConfig.projectId,
    });

export const adminAuth = getAuth(adminApp);
