import { getLongGuideMeta } from '../../../lib/long-guides-registry';
import { LongGuidePage, longGuideMetadata } from '../long-guide-page';

const longMeta = getLongGuideMeta('used-car-dealer-crm')!;

export function generateMetadata() {
  return longGuideMetadata(longMeta);
}

export default function Page() {
  return <LongGuidePage longMeta={longMeta} />;
}
