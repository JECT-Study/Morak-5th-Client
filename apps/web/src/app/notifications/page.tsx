import MarkAllReadButton from "@/features/notification/components/mark-all-read-button";
import NotificationList from "@/features/notification/components/notification-list";
import AppHeader from "@/shared/layout/app-header";

export default function NotificationsPage() {
  return (
    <div className="bg-background-primary flex flex-1 flex-col">
      <AppHeader nested title="알림" suffixAction={<MarkAllReadButton />} />
      <NotificationList />
    </div>
  );
}
