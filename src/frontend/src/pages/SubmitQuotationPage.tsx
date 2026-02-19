import { useParams, useNavigate } from '@tanstack/react-router';
import { useGetRfq } from '../hooks/useQueries';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import QuotationForm from '../components/QuotationForm';
import { ArrowLeft, Loader2, FileText, Package, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function SubmitQuotationPage() {
  const { id } = useParams({ from: '/rfqs/$id/quote' });
  const navigate = useNavigate();
  const rfqId = BigInt(id);

  const { data: rfq, isLoading } = useGetRfq(rfqId);

  const formatDate = (timestamp: bigint) => {
    try {
      const date = new Date(Number(timestamp) / 1_000_000);
      return format(date, 'PPP');
    } catch {
      return 'Invalid date';
    }
  };

  if (isLoading) {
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

  if (rfq.status !== 'published') {
    return (
      <div className="text-center py-12">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">This RFQ is not accepting quotations</p>
        <Button variant="outline" onClick={() => navigate({ to: '/' })} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Button variant="ghost" onClick={() => navigate({ to: `/rfqs/${id}` })}>
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to RFQ Details
      </Button>

      {/* RFQ Context */}
      <Card>
        <CardHeader>
          <CardTitle>RFQ Details</CardTitle>
          <CardDescription>Review the requirements before submitting your quotation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg">{rfq.title}</h3>
            <p className="text-sm text-muted-foreground">{rfq.category}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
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

          <div className="pt-2">
            <h4 className="font-semibold text-sm mb-1">Description</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{rfq.description}</p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-1">Specifications</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{rfq.specifications}</p>
          </div>
        </CardContent>
      </Card>

      {/* Quotation Form */}
      <QuotationForm rfqId={rfqId} />
    </div>
  );
}
