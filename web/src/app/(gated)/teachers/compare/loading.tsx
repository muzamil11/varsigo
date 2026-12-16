import { CardSkeletonList, PageShell, Screen } from '@/components';

export default function Loading() {
  return (
    <Screen>
      <PageShell>
        <CardSkeletonList />
      </PageShell>
    </Screen>
  );
}
