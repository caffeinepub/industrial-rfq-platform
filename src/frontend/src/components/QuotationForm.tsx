import { useState } from 'react';
import { useSubmitQuotation } from '../hooks/useQueries';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';
import type { RfqId } from '../backend';

interface QuotationFormProps {
  rfqId: RfqId;
}

export default function QuotationForm({ rfqId }: QuotationFormProps) {
  const navigate = useNavigate();
  const submitQuotation = useSubmitQuotation();

  const [formData, setFormData] = useState({
    unitPrice: '',
    totalPrice: '',
    deliveryDays: '',
    deliveryDescription: '',
    termsAndConditions: '',
    validityPeriod: undefined as Date | undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.unitPrice || parseFloat(formData.unitPrice) <= 0) {
      newErrors.unitPrice = 'Valid unit price is required';
    }
    if (!formData.totalPrice || parseFloat(formData.totalPrice) <= 0) {
      newErrors.totalPrice = 'Valid total price is required';
    }
    if (!formData.deliveryDays || parseInt(formData.deliveryDays) <= 0) {
      newErrors.deliveryDays = 'Valid delivery timeline is required';
    }
    if (!formData.deliveryDescription.trim()) {
      newErrors.deliveryDescription = 'Delivery description is required';
    }
    if (!formData.termsAndConditions.trim()) {
      newErrors.termsAndConditions = 'Terms and conditions are required';
    }
    if (!formData.validityPeriod) {
      newErrors.validityPeriod = 'Validity period is required';
    }
    if (formData.validityPeriod && formData.validityPeriod < new Date()) {
      newErrors.validityPeriod = 'Validity period must be in the future';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }

    try {
      await submitQuotation.mutateAsync({
        associatedRfqId: rfqId,
        unitPrice: BigInt(Math.round(parseFloat(formData.unitPrice) * 100)),
        totalPrice: BigInt(Math.round(parseFloat(formData.totalPrice) * 100)),
        deliveryTimeline: {
          days: BigInt(formData.deliveryDays),
          description: formData.deliveryDescription,
        },
        termsAndConditions: formData.termsAndConditions,
        validityPeriod: BigInt(formData.validityPeriod!.getTime() * 1_000_000),
      });

      toast.success('Quotation submitted successfully!');
      navigate({ to: '/my-quotations' });
    } catch (error) {
      console.error('Error submitting quotation:', error);
      toast.error('Failed to submit quotation. Please try again.');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Quotation</CardTitle>
        <CardDescription>Provide your pricing and terms for this RFQ</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="unitPrice">Unit Price (USD) *</Label>
              <Input
                id="unitPrice"
                type="number"
                step="0.01"
                min="0"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                placeholder="0.00"
                className={errors.unitPrice ? 'border-destructive' : ''}
              />
              {errors.unitPrice && <p className="text-sm text-destructive">{errors.unitPrice}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="totalPrice">Total Price (USD) *</Label>
              <Input
                id="totalPrice"
                type="number"
                step="0.01"
                min="0"
                value={formData.totalPrice}
                onChange={(e) => setFormData({ ...formData, totalPrice: e.target.value })}
                placeholder="0.00"
                className={errors.totalPrice ? 'border-destructive' : ''}
              />
              {errors.totalPrice && <p className="text-sm text-destructive">{errors.totalPrice}</p>}
            </div>
          </div>

          {/* Delivery Timeline */}
          <div className="space-y-2">
            <Label htmlFor="deliveryDays">Delivery Timeline (Days) *</Label>
            <Input
              id="deliveryDays"
              type="number"
              min="1"
              value={formData.deliveryDays}
              onChange={(e) => setFormData({ ...formData, deliveryDays: e.target.value })}
              placeholder="e.g., 30"
              className={errors.deliveryDays ? 'border-destructive' : ''}
            />
            {errors.deliveryDays && <p className="text-sm text-destructive">{errors.deliveryDays}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="deliveryDescription">Delivery Description *</Label>
            <Textarea
              id="deliveryDescription"
              value={formData.deliveryDescription}
              onChange={(e) => setFormData({ ...formData, deliveryDescription: e.target.value })}
              placeholder="Describe delivery schedule, logistics, and any special arrangements"
              rows={3}
              className={errors.deliveryDescription ? 'border-destructive' : ''}
            />
            {errors.deliveryDescription && (
              <p className="text-sm text-destructive">{errors.deliveryDescription}</p>
            )}
          </div>

          {/* Terms and Conditions */}
          <div className="space-y-2">
            <Label htmlFor="termsAndConditions">Terms and Conditions *</Label>
            <Textarea
              id="termsAndConditions"
              value={formData.termsAndConditions}
              onChange={(e) => setFormData({ ...formData, termsAndConditions: e.target.value })}
              placeholder="Payment terms, warranties, return policy, etc."
              rows={5}
              className={errors.termsAndConditions ? 'border-destructive' : ''}
            />
            {errors.termsAndConditions && (
              <p className="text-sm text-destructive">{errors.termsAndConditions}</p>
            )}
          </div>

          {/* Validity Period */}
          <div className="space-y-2">
            <Label>Quote Validity Period *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-full justify-start text-left font-normal ${
                    errors.validityPeriod ? 'border-destructive' : ''
                  }`}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formData.validityPeriod ? format(formData.validityPeriod, 'PPP') : 'Select date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={formData.validityPeriod}
                  onSelect={(date) => setFormData({ ...formData, validityPeriod: date })}
                  disabled={(date) => date < new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {errors.validityPeriod && <p className="text-sm text-destructive">{errors.validityPeriod}</p>}
          </div>

          {/* Submit Button */}
          <Button type="submit" disabled={submitQuotation.isPending} className="w-full">
            {submitQuotation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Quotation'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
