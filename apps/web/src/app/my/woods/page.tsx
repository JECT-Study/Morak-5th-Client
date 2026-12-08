import WoodHistoryScreen from "@/features/records/components/wood-history";
import AppHeader from "@/shared/layout/app-header";

export default function Page() {
  return (
    <div className="bg-background-secondary flex flex-1 flex-col">
      <AppHeader nested title="장작 내역" />
      <WoodHistoryScreen />
    </div>
  );
}
