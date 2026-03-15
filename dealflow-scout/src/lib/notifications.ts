/**
 * Browser notification helpers for scout completion
 */

export function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return Promise.resolve("denied");
  }

  if (Notification.permission === "granted") {
    return Promise.resolve("granted");
  }

  if (Notification.permission !== "denied") {
    return Notification.requestPermission();
  }

  return Promise.resolve("denied");
}

export function sendScoutCompletionNotification(
  companyName: string,
  score: number
): void {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const title = `Scout Complete: ${companyName}`;
  const options: NotificationOptions = {
    body: `Intelligence score: ${score}/100\nClick to view results.`,
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='75' font-size='75' fill='%234f7cff'>⚡</text></svg>",
    badge: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='75' font-size='75' fill='%234f7cff'>⚡</text></svg>",
    tag: "dealflow-scout",
    requireInteraction: false,
  };

  const notification = new Notification(title, options);

  // Focus window when notification clicked
  notification.addEventListener("click", () => {
    if (typeof window !== "undefined") {
      window.focus();
    }
    notification.close();
  });
}
