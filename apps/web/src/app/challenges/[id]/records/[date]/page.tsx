import { CertificationDetailScreen } from "@/features/certification/components/certification-detail";

export default async function Page({ params }: PageProps<"/challenges/[id]/records/[date]">) {
  const { id, date } = await params;
  return <CertificationDetailScreen challengeId={id} date={date} />;
}
