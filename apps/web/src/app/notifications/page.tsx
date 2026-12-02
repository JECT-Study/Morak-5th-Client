import NotificationList from "@/features/notification/components/notification-list";
import AppHeader from "@/shared/layout/app-header";

export default function NotificationsPage() {
  return (
    <div className="bg-background-secondary flex flex-1 flex-col">
      <AppHeader nested title="알림" />
      <NotificationList />
    </div>
  );
}
