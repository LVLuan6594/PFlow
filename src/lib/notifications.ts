import { readData, writeData } from "@/lib/storage";

export async function createNotification(input: {
  recipientId: string;
  projectId: string;
  taskId?: string;
  title: string;
  content: string;
  type: string;
}) {
  const notifications = await readData<any[]>("notifications");
  const notification = {
    id: `notification_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...input,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  notifications.push(notification);
  await writeData("notifications", notifications);
  return notification;
}
