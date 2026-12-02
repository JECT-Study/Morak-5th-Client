import AppHeader from "@/shared/layout/app-header";
import ScreenPlaceholder from "@/shared/layout/screen-placeholder";

export default function NewProjectChallengePage() {
  return (
    <div className="bg-background-secondary flex flex-1 flex-col">
      <AppHeader nested title="프로젝트 챌린지 만들기" />
      <ScreenPlaceholder name="프로젝트 챌린지 만들기" />
    </div>
  );
}
