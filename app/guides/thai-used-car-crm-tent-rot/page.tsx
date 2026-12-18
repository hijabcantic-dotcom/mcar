import { getLongGuideMeta } from '../../../lib/long-guides-registry';
import { LongGuidePage, longGuideMetadata } from '../long-guide-page';

const longMeta = getLongGuideMeta('thai-used-car-crm-tent-rot')!;

export function generateMetadata() {
  return longGuideMetadata(longMeta);
}

export default function Page() {
  return <LongGuidePage longMeta={longMeta} />;
}
