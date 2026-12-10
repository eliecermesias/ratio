"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircleIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";

type NotificationKind = "success" | "error";

export function useTemporaryUpdateNotification() {
  const [notification, setNotification] = useState<{ message: string; kind: NotificationKind } | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  function notify(message: string, kind: NotificationKind = "success") {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setNotification({ message, kind });
    timeoutRef.current = setTimeout(() => setNotification(null), 2200);
  }

  return { notification, notify };
}

export function TemporaryUpdateNotification({ notification }: { notification: { message: string; kind: NotificationKind } | null }) {
  if (!notification) return null;
  const Icon = notification.kind === "success" ? CheckCircleIcon : ExclamationTriangleIcon;
  return <div className={`table-update-toast is-${notification.kind}`} role="status" aria-live="polite">
    <Icon aria-hidden="true" />
    <span><strong>{notification.kind === "success" ? "RATIO" : "Atención"}</strong>{notification.message}</span>
  </div>;
}
