import { Badge } from './ui/badge';
import type { RfqStatus } from '../backend';

interface RfqStatusBadgeProps {
  status: RfqStatus;
}

export default function RfqStatusBadge({ status }: RfqStatusBadgeProps) {
  const getStatusConfig = (status: RfqStatus) => {
    switch (status) {
      case 'draft':
        return { label: 'Draft', variant: 'secondary' as const };
      case 'published':
        return { label: 'Published', variant: 'default' as const };
      case 'closed':
        return { label: 'Closed', variant: 'destructive' as const };
      default:
        return { label: 'Unknown', variant: 'outline' as const };
    }
  };

  const config = getStatusConfig(status);

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
