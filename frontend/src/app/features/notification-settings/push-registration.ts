import { Injectable } from "@angular/core";
import { PushConfig } from "./notification-settings.service";

export class PushPermissionDenied extends Error {}

/**
 * Browser side of FCM (research R2). The Firebase SDK is imported on demand, so only this page pays for it;
 * our own /push-sw.js handles incoming pushes without the SDK.
 */
@Injectable({ providedIn: "root" })
export class PushRegistration {
  supported(): boolean {
    return (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
    );
  }

  permission(): NotificationPermission {
    return this.supported() ? Notification.permission : "denied";
  }

  /** Asks permission first (must stay inside the click), then registers the worker and gets the FCM token. */
  async obtainToken(config: PushConfig): Promise<string> {
    if ((await Notification.requestPermission()) !== "granted")
      throw new PushPermissionDenied();
    const registration = await navigator.serviceWorker.register("/push-sw.js", {
      scope: "/",
    });
    const [{ getApps, initializeApp }, { getMessaging, getToken }] =
      await Promise.all([import("firebase/app"), import("firebase/messaging")]);
    const app =
      getApps()[0] ??
      initializeApp({
        apiKey: config.apiKey,
        projectId: config.projectId,
        messagingSenderId: config.messagingSenderId,
        appId: config.appId,
      });
    return getToken(getMessaging(app), {
      vapidKey: config.vapidKey,
      serviceWorkerRegistration: registration,
    });
  }
}
