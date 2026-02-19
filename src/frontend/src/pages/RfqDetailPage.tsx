import { useParams, useNavigate } from '@tanstack/react-router';
import { useGetRfq, useGetQuotationsForRfq, useUpdateRfqStatus, useGetUserProfile } from '../hooks/useQueries';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Separator } from '../components/ui/separator';
import RfqStatusBadge from '../components/RfqStatusBadge';
import { ArrowLeft, Calendar, Package, FileText, Loader2, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useState } from 'react';
import { RfqStatus } from '../backend';
import type { Quote } from '../backend';

export default function RfqDetailPage() {
  const { id } = useParams({ from: '/rfqs/$id' });
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const rfqId = BigInt(id);

  const { data: rfq, isLoading: rfqLoading } = useGetRfq(rfqId);
  const { data: quotations = [], isLoading: quotationsLoading } = useGetQuotationsForRfq(rfqId);
  const updateStatus = useUpdateRfqStatus();

  const [sortBy, setSortBy] = useState<'price' | 'delivery'>('price');

  const isOwner = rfq && identity && rfq.createdBy.toString() === identity.getPrincipal().toString();

  const formatDate = (timestamp: bigint) => {
    try {
      const date = new Date(Number(timestamp) / 1_000_000);
      return format(date, 'PPP');
    } catch {
      return 'Invalid date';
    }
  };

  const formatPrice = (price: bigint) => {
    return `$${(Number(price) / 100).toFixed(2)}`;
  };

  const handleStatusChange = async (newStatus: RfqStatus.published | RfqStatus.closed) => {
    if (!rfq) return;

    try {
      await updateStatus.mutateAsync({ rfqId: rfq.id, newStatus });
      toast.success(`RFQ ${newStatus === RfqStatus.published ? 'published' : 'closed'} successfully!`);
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update RFQ status');
    }
  };

  const sortedQuotations = [...quotations].sort((a, b) => {
    if (sortBy === 'price') {
      return Number(a.totalPrice - b.totalPrice);
    } else {
      return Number(a.deliveryTimeline.days - b.deliveryTimeline.days);
    }
  });

  if (rfqLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!rfq) {
    return (
      <div className="text-center py-12">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">RFQ not found</p>
        <Button variant="outline" onClick={() => navigate({ to: '/' })} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate({ to: '/' })}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        {isOwner && rfq.status === RfqStatus.draft && (
          <Button onClick={() => handleStatusChange(RfqStatus.published)} disabled={updateStatus.isPending}>
            {updateStatus.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Publishing...
              </>
            ) : (
              'Publish RFQ'
            )}
          </Button>
        )}
        {isOwner && rfq.status === RfqStatus.published && (
          <Button variant="destructive" onClick={() => handleStatusChange(RfqStatus.closed)} disabled={updateStatus.isPending}>
            {updateStatus.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Closing...
              </>
            ) : (
              'Close RFQ'
            )}
          </Button>
        )}
        {!isOwner && rfq.status === RfqStatus.published && (
          <Button onClick={() => navigate({ to: `/rfqs/${id}/quote` })}>
            <MessageSquare className="w-4 h-4 mr-2" />
            Submit Quotation
          </Button>
        )}
      </div>

      {/* RFQ Details */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{rfq.title}</CardTitle>
              <CardDescription className="mt-2">{rfq.category}</CardDescription>
            </div>
            <RfqStatusBadge status={rfq.status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Key Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-3">
              <Package className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Quantity</p>
                <p className="font-medium">{rfq.quantity.toString()}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Quote Deadline</p>
                <p className="font-medium">{formatDate(rfq.quoteDeadline)}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Preferred Delivery</p>
                <p className="font-medium">{formatDate(rfq.preferredDeliveryDate)}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div>
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{rfq.description}</p>
          </div>

          <Separator />

          {/* Specifications */}
          <div>
            <h3 className="font-semibold mb-2">Specifications & Requirements</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{rfq.specifications}</p>
          </div>
        </CardContent>
      </Card>

      {/* Quotations */}
      {isOwner && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Received Quotations ({quotations.length})</CardTitle>
                <CardDescription>Compare vendor proposals</CardDescription>
              </div>
              {quotations.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">Sort by:</span>
                  <Button
                    variant={sortBy === 'price' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSortBy('price')}
                  >
                    Price
                  </Button>
                  <Button
                    variant={sortBy === 'delivery' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSortBy('delivery')}
                  >
                    Delivery
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {quotationsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : quotations.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No quotations received yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Unit Price</TableHead>
                      <TableHead>Total Price</TableHead>
                      <TableHead>Delivery</TableHead>
                      <TableHead>Valid Until</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedQuotations.map((quote) => (
                      <QuotationRow key={quote.quoteId.toString()} quote={quote} />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function QuotationRow({ quote }: { quote: Quote }) {
  const { data: vendorProfile } = useGetUserProfile(quote.vendorId);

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
      <TableCell className="font-medium">
        {vendorProfile?.name || quote.vendorId.toString().slice(0, 8) + '...'}
      </TableCell>
      <TableCell>{formatPrice(quote.unitPrice)}</TableCell>
      <TableCell className="font-semibold">{formatPrice(quote.totalPrice)}</TableCell>
      <TableCell>{quote.deliveryTimeline.days.toString()} days</TableCell>
      <TableCell>{formatDate(quote.validityPeriod)}</TableCell>
      <TableCell>{formatDate(quote.submissionTimestamp)}</TableCell>
    </TableRow>
  );
}
