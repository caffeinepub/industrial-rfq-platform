import { useState } from 'react';
import { useCreateRfq, useUpdateRfqStatus } from '../hooks/useQueries';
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
import { RfqStatus } from '../backend';

export default function RfqForm() {
  const navigate = useNavigate();
  const createRfq = useCreateRfq();
  const updateStatus = useUpdateRfqStatus();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    specifications: '',
    quantity: '',
    preferredDeliveryDate: undefined as Date | undefined,
    quoteDeadline: undefined as Date | undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.category.trim()) newErrors.category = 'Category is required';
    if (!formData.specifications.trim()) newErrors.specifications = 'Specifications are required';
    if (!formData.quantity || parseInt(formData.quantity) <= 0) newErrors.quantity = 'Valid quantity is required';
    if (!formData.preferredDeliveryDate) newErrors.preferredDeliveryDate = 'Preferred delivery date is required';
    if (!formData.quoteDeadline) newErrors.quoteDeadline = 'Quote deadline is required';

    if (formData.quoteDeadline && formData.quoteDeadline < new Date()) {
      newErrors.quoteDeadline = 'Quote deadline must be in the future';
    }

    if (formData.preferredDeliveryDate && formData.quoteDeadline && formData.preferredDeliveryDate < formData.quoteDeadline) {
      newErrors.preferredDeliveryDate = 'Preferred delivery date should be after quote deadline';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (publish: boolean) => {
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }

    try {
      const rfqId = await createRfq.mutateAsync({
        title: formData.title,
        description: formData.description,
        category: formData.category,
        specifications: formData.specifications,
        quantity: BigInt(formData.quantity),
        preferredDeliveryDate: BigInt(formData.preferredDeliveryDate!.getTime() * 1_000_000),
        quoteDeadline: BigInt(formData.quoteDeadline!.getTime() * 1_000_000),
      });

      if (publish) {
        await updateStatus.mutateAsync({
          rfqId,
          newStatus: RfqStatus.published,
        });
        toast.success('RFQ created and published successfully!');
      } else {
        toast.success('RFQ saved as draft successfully!');
      }

      navigate({ to: '/' });
    } catch (error) {
      console.error('Error creating RFQ:', error);
      toast.error('Failed to create RFQ. Please try again.');
    }
  };

  const isSubmitting = createRfq.isPending || updateStatus.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New RFQ</CardTitle>
        <CardDescription>Fill in the details for your Request for Quotation</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Industrial Steel Pipes"
              className={errors.title ? 'border-destructive' : ''}
            />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Input
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              placeholder="e.g., Raw Materials, Equipment, Services"
              className={errors.category ? 'border-destructive' : ''}
            />
            {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Provide a detailed description of what you need"
              rows={4}
              className={errors.description ? 'border-destructive' : ''}
            />
            {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
          </div>

          {/* Specifications */}
          <div className="space-y-2">
            <Label htmlFor="specifications">Specifications & Requirements *</Label>
            <Textarea
              id="specifications"
              value={formData.specifications}
              onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
              placeholder="List technical specifications, quality standards, certifications required, etc."
              rows={6}
              className={errors.specifications ? 'border-destructive' : ''}
            />
            {errors.specifications && <p className="text-sm text-destructive">{errors.specifications}</p>}
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder="Enter quantity needed"
              className={errors.quantity ? 'border-destructive' : ''}
            />
            {errors.quantity && <p className="text-sm text-destructive">{errors.quantity}</p>}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Quote Deadline */}
            <div className="space-y-2">
              <Label>Quote Deadline *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full justify-start text-left font-normal ${
                      errors.quoteDeadline ? 'border-destructive' : ''
                    }`}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.quoteDeadline ? format(formData.quoteDeadline, 'PPP') : 'Select date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.quoteDeadline}
                    onSelect={(date) => setFormData({ ...formData, quoteDeadline: date })}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.quoteDeadline && <p className="text-sm text-destructive">{errors.quoteDeadline}</p>}
            </div>

            {/* Preferred Delivery Date */}
            <div className="space-y-2">
              <Label>Preferred Delivery Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full justify-start text-left font-normal ${
                      errors.preferredDeliveryDate ? 'border-destructive' : ''
                    }`}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.preferredDeliveryDate ? format(formData.preferredDeliveryDate, 'PPP') : 'Select date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.preferredDeliveryDate}
                    onSelect={(date) => setFormData({ ...formData, preferredDeliveryDate: date })}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.preferredDeliveryDate && (
                <p className="text-sm text-destructive">{errors.preferredDeliveryDate}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleSubmit(false)}
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save as Draft'
              )}
            </Button>
            <Button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publishing...
                </>
              ) : (
                'Publish RFQ'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
