import React, { useState, useEffect } from 'react';
import { estimatesAPI, leadsAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { FileText, Plus, TrendingUp, IndianRupee, Search } from 'lucide-react';
import { formatDate, formatCurrency, formatNumber, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const EstimatesPage = () => {
  const [estimates, setEstimates] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    lead_id: '',
    plant_capacity_kw: '',
    cost_per_watt: 45,
    electricity_rate: 8,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [estimatesRes, leadsRes] = await Promise.all([
        estimatesAPI.getAll(),
        leadsAPI.getAll(),
      ]);
      setEstimates(estimatesRes.data);
      setLeads(leadsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load estimates');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await estimatesAPI.create({
        ...formData,
        plant_capacity_kw: parseFloat(formData.plant_capacity_kw),
        cost_per_watt: parseFloat(formData.cost_per_watt),
        electricity_rate: parseFloat(formData.electricity_rate),
      });
      toast.success('Estimate created successfully');
      setShowCreateDialog(false);
      setFormData({ lead_id: '', plant_capacity_kw: '', cost_per_watt: 45, electricity_rate: 8 });
      fetchData();
    } catch (error) {
      toast.error('Failed to create estimate');
    }
  };

  const handleLeadSelect = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    setFormData({
      ...formData,
      lead_id: leadId,
      plant_capacity_kw: lead?.estimated_capacity_kw || '',
    });
  };

  const filteredEstimates = estimates.filter(e => 
    e.lead_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate totals
  const totalValue = estimates.reduce((sum, e) => sum + e.total_cost, 0);
  const totalCapacity = estimates.reduce((sum, e) => sum + e.plant_capacity_kw, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="estimates-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Estimates
          </h1>
          <p className="text-slate-600 mt-1">{estimates.length} estimates created</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600" data-testid="create-estimate-btn">
              <Plus className="w-4 h-4 mr-2" />
              New Estimate
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Estimate</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Select Lead</Label>
                <Select value={formData.lead_id} onValueChange={handleLeadSelect}>
                  <SelectTrigger data-testid="lead-select">
                    <SelectValue placeholder="Select a lead" />
                  </SelectTrigger>
                  <SelectContent>
                    {leads.map(lead => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.company_name} - {lead.city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Plant Capacity (kW)</Label>
                <Input
                  type="number"
                  value={formData.plant_capacity_kw}
                  onChange={(e) => setFormData({ ...formData, plant_capacity_kw: e.target.value })}
                  placeholder="100"
                  data-testid="capacity-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cost per Watt (₹)</Label>
                  <Input
                    type="number"
                    value={formData.cost_per_watt}
                    onChange={(e) => setFormData({ ...formData, cost_per_watt: e.target.value })}
                    data-testid="cost-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Electricity Rate (₹/unit)</Label>
                  <Input
                    type="number"
                    value={formData.electricity_rate}
                    onChange={(e) => setFormData({ ...formData, electricity_rate: e.target.value })}
                    data-testid="rate-input"
                  />
                </div>
              </div>
              <Button 
                className="w-full" 
                onClick={handleCreate}
                disabled={!formData.lead_id || !formData.plant_capacity_kw}
                data-testid="submit-estimate-btn"
              >
                Generate Estimate
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Estimates</p>
                <p className="text-2xl font-bold font-mono">{estimates.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <IndianRupee className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Value</p>
                <p className="text-2xl font-bold font-mono">{formatCurrency(totalValue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Capacity</p>
                <p className="text-2xl font-bold font-mono">{formatNumber(totalCapacity)} kW</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search by company name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="search-estimates-input"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Total Cost</TableHead>
                <TableHead>Annual Savings</TableHead>
                <TableHead>Payback</TableHead>
                <TableHead>ROI</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEstimates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                    No estimates found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filteredEstimates.map((estimate) => (
                  <TableRow key={estimate.id} data-testid={`estimate-row-${estimate.id}`}>
                    <TableCell className="font-medium">{estimate.lead_name || '-'}</TableCell>
                    <TableCell className="font-mono">{estimate.plant_capacity_kw} kW</TableCell>
                    <TableCell className="font-mono">{formatCurrency(estimate.total_cost)}</TableCell>
                    <TableCell className="font-mono text-green-600">{formatCurrency(estimate.annual_savings)}</TableCell>
                    <TableCell className="font-mono">{estimate.payback_years} yrs</TableCell>
                    <TableCell className="font-mono text-orange-600">{estimate.roi_percentage}%</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(estimate.status)}>{estimate.status}</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">{formatDate(estimate.created_at)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default EstimatesPage;
