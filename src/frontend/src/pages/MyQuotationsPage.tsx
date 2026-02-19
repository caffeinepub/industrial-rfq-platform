import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetQuotationsByVendor, useGetRfq } from '../hooks/useQueries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Button } from '../components/ui/button';
import { Loader2, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from '@tanstack/react-router';
import type { Quote } from '../backend';

export default function MyQuotationsPage() {
  const { identity } = useInternetIdentity();
  const vendorId = identity?.getPrincipal() || null;

  const { data: quotations = [], isLoading } = useGetQuotationsByVendor(vendorId);

  const formatDate = (timestamp: bigint) => {
    try {
      const date = new Date(Number(timestamp) / 1_000_000);
      return format(date, 'MMM dd, yyyy');
    } catch {
      return 'Invalid date';
    }
  };

  const formatPrice = (price: bigint) => {
    return `$${(Number(price) / 100).toFixed(2)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Quotations</h1>
        <p className="text-muted-foreground mt-1">Track all your submitted quotations</p>
      </div>

      {/* Quotations List */}
      <Card>
        <CardHeader>
          <CardTitle>Submitted Quotations ({quotations.length})</CardTitle>
          <CardDescription>View and manage your quotation submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : quotations.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">You haven't submitted any quotations yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>RFQ</TableHead>
                    <TableHead>Total Price</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotations.map((quote) => (
                    <QuotationRow key={quote.quoteId.toString()} quote={quote} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function QuotationRow({ quote }: { quote: Quote }) {
  const navigate = useNavigate();
  const { data: rfq } = useGetRfq(quote.associatedRfqId);

  const formatDate = (timestamp: bigint) => {
    try {
      const date = new Date(Number(timestamp) / 1_000_000);
      return format(date, 'MMM dd, yyyy');
    } catch {
      return 'Invalid date';
    }
  };

  const formatPrice = (price: bigint) => {
    return `$${(Number(price) / 100).toFixed(2)}`;
  };

  return (
    <TableRow>
      <TableCell className="font-medium">{rfq?.title || 'Loading...'}</TableCell>
      <TableCell className="font-semibold">{formatPrice(quote.totalPrice)}</TableCell>
      <TableCell>{quote.deliveryTimeline.days.toString()} days</TableCell>
      <TableCell>{formatDate(quote.validityPeriod)}</TableCell>
      <TableCell>{formatDate(quote.submissionTimestamp)}</TableCell>
      <TableCell className="text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate({ to: `/rfqs/${quote.associatedRfqId}` })}
        >
          View RFQ
        </Button>
      </TableCell>
    </TableRow>
  );
}
