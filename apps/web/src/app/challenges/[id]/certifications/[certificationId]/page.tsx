import { CertificationDetailScreen } from "@/features/certification/components/certification-detail";

export default async function Page({
  params,
}: PageProps<"/challenges/[id]/certifications/[certificationId]">) {
  const { id, certificationId } = await params;
  return <CertificationDetailScreen challengeId={id} certificationId={certificationId} />;
}
