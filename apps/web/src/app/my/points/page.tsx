import PointHistory from "@/features/point/components/point-history";
import AppHeader from "@/shared/layout/app-header";

export default function PointHistoryPage() {
  return (
    <div className="bg-background-secondary flex flex-1 flex-col">
      <AppHeader nested title="포인트 내역" />
      <PointHistory />
    </div>
  );
}
