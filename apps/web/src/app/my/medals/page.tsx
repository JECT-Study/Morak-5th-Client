import MyMedalsScreen from "@/features/records/components/my-medals";
import AppHeader from "@/shared/layout/app-header";

export default function Page() {
  return (
    <div className="bg-background-secondary flex flex-1 flex-col">
      <AppHeader nested title="메달" />
      <MyMedalsScreen />
    </div>
  );
}
