import ReviewRoom from "@/components/portal/ReviewRoom";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewRoom projectId={id} />;
}
