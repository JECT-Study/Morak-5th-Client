import MyMedalsScreen from "@/features/records/components/my-medals";
import AppHeader from "@/shared/layout/app-header";

export default function MyMedalsPage() {
  return (
    <div className="bg-background-primary flex flex-1 flex-col">
      <AppHeader nested borderless title="획득 메달 상세" />
      <MyMedalsScreen />
    </div>
  );
}
