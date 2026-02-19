import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useListRfqsByStatus } from '../hooks/useQueries';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import RfqStatusBadge from '../components/RfqStatusBadge';
import { Plus, FileText, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { RfqStatus } from '../backend';
import type { Rfq } from '../backend';

export default function RfqDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<RfqStatus>(RfqStatus.published);

  const { data: draftRfqs = [], isLoading: draftLoading } = useListRfqsByStatus(RfqStatus.draft);
  const { data: publishedRfqs = [], isLoading: publishedLoading } = useListRfqsByStatus(RfqStatus.published);
  const { data: closedRfqs = [], isLoading: closedLoading } = useListRfqsByStatus(RfqStatus.closed);

  const getRfqsForTab = (status: RfqStatus): Rfq[] => {
    switch (status) {
      case RfqStatus.draft:
        return draftRfqs;
      case RfqStatus.published:
        return publishedRfqs;
      case RfqStatus.closed:
        return closedRfqs;
      default:
        return [];
    }
  };

  const isLoading = draftLoading || publishedLoading || closedLoading;

  const formatDate = (timestamp: bigint) => {
    try {
      const date = new Date(Number(timestamp) / 1_000_000);
      return format(date, 'MMM dd, yyyy');
    } catch {
      return 'Invalid date';
    }
  };

  const statusTabs = [
    { value: RfqStatus.published, label: 'Published', count: publishedRfqs.length },
    { value: RfqStatus.draft, label: 'Drafts', count: draftRfqs.length },
    { value: RfqStatus.closed, label: 'Closed', count: closedRfqs.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">RFQ Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage your requests for quotations</p>
        </div>
        <Button onClick={() => navigate({ to: '/rfqs/create' })}>
          <Plus className="w-4 h-4 mr-2" />
          Create RFQ
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as RfqStatus)}>
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          {statusTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label} ({tab.count})
            </TabsTrigger>
          ))}
        </TabsList>

        {statusTabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="capitalize">{tab.label}</CardTitle>
                <CardDescription>
                  {tab.value === RfqStatus.published && 'Active RFQs accepting quotations'}
                  {tab.value === RfqStatus.draft && 'RFQs saved as drafts'}
                  {tab.value === RfqStatus.closed && 'Completed or expired RFQs'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                  </div>
                ) : getRfqsForTab(tab.value).length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No {tab.label.toLowerCase()} found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Deadline</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getRfqsForTab(tab.value).map((rfq) => (
                          <TableRow key={rfq.id.toString()}>
                            <TableCell className="font-medium">{rfq.title}</TableCell>
                            <TableCell>{rfq.category}</TableCell>
                            <TableCell>{rfq.quantity.toString()}</TableCell>
                            <TableCell>{formatDate(rfq.quoteDeadline)}</TableCell>
                            <TableCell>
                              <RfqStatusBadge status={rfq.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate({ to: `/rfqs/${rfq.id}` })}
                              >
                                View Details
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
