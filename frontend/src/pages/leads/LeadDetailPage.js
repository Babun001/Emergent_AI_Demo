import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { leadsAPI, estimatesAPI, engineeringAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import {
  ArrowLeft,
  Building2,
  MapPin,
  User,
  Phone,
  Mail,
  Zap,
  FileText,
  Wrench,
  IndianRupee,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { formatDate, formatCurrency, formatNumber, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const LeadDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [estimates, setEstimates] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEstimateDialog, setShowEstimateDialog] = useState(false);
  const [estimateForm, setEstimateForm] = useState({
    plant_capacity_kw: '',
    cost_per_watt: 45,
    electricity_rate: 8,
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [leadRes, estimatesRes, designsRes] = await Promise.all([
        leadsAPI.getById(id),
        estimatesAPI.getAll({ lead_id: id }),
        engineeringAPI.getDesigns({ lead_id: id }),
      ]);
      setLead(leadRes.data);
      setEstimates(estimatesRes.data);
      setDesigns(designsRes.data);
      setEstimateForm(prev => ({
        ...prev,
        plant_capacity_kw: leadRes.data.estimated_capacity_kw,
      }));
    } catch (error) {
      console.error('Failed to fetch lead:', error);
      toast.error('Failed to load lead details');
      navigate('/leads');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEstimate = async () => {
    try {
      await estimatesAPI.create({
        lead_id: id,
        plant_capacity_kw: parseFloat(estimateForm.plant_capacity_kw),
        cost_per_watt: parseFloat(estimateForm.cost_per_watt),
        electricity_rate: parseFloat(estimateForm.electricity_rate),
      });
      toast.success('Estimate created successfully');
      setShowEstimateDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to create estimate');
    }
  };

  const handleUpdateStatus = async (status) => {
    try {
      await leadsAPI.update(id, { status });
      toast.success('Status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!lead) return null;

  return (
    <div className="space-y-6" data-testid="lead-detail-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/leads')} data-testid="back-btn">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            {lead.company_name}
          </h1>
          <div className="flex items-center gap-4 mt-1 text-slate-600">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {lead.city}, {lead.state}
            </span>
            <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={showEstimateDialog} onOpenChange={setShowEstimateDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="create-estimate-btn">
                <FileText className="w-4 h-4 mr-2" />
                Create Estimate
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Estimate</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Plant Capacity (kW)</Label>
                  <Input
                    type="number"
                    value={estimateForm.plant_capacity_kw}
                    onChange={(e) => setEstimateForm({ ...estimateForm, plant_capacity_kw: e.target.value })}
                    data-testid="estimate-capacity-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cost per Watt (₹)</Label>
                  <Input
                    type="number"
                    value={estimateForm.cost_per_watt}
                    onChange={(e) => setEstimateForm({ ...estimateForm, cost_per_watt: e.target.value })}
                    data-testid="estimate-cost-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Electricity Rate (₹/unit)</Label>
                  <Input
                    type="number"
                    value={estimateForm.electricity_rate}
                    onChange={(e) => setEstimateForm({ ...estimateForm, electricity_rate: e.target.value })}
                    data-testid="estimate-rate-input"
                  />
                </div>
                <Button className="w-full" onClick={handleCreateEstimate} data-testid="submit-estimate-btn">
                  Generate Estimate
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Link to={`/engineering?lead=${id}`}>
            <Button className="bg-orange-500 hover:bg-orange-600" data-testid="create-design-btn">
              <Wrench className="w-4 h-4 mr-2" />
              Engineering
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Lead Info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Company Information</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-500">Company Name</p>
                    <p className="font-medium">{lead.company_name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-500">Address</p>
                    <p className="font-medium">{lead.address}</p>
                    <p className="text-slate-600">{lead.city}, {lead.state}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-500">Owner/Director</p>
                    <p className="font-medium">{lead.owner_name}</p>
                  </div>
                </div>
                {lead.owner_phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-slate-500">Phone</p>
                      <p className="font-medium">{lead.owner_phone}</p>
                    </div>
                  </div>
                )}
                {lead.owner_email && (
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-slate-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-slate-500">Email</p>
                      <p className="font-medium">{lead.owner_email}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="estimates">
            <TabsList>
              <TabsTrigger value="estimates" data-testid="estimates-tab">Estimates ({estimates.length})</TabsTrigger>
              <TabsTrigger value="designs" data-testid="designs-tab">Designs ({designs.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="estimates" className="mt-4">
              {estimates.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-slate-500">
                    <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No estimates yet</p>
                    <Button 
                      variant="link" 
                      onClick={() => setShowEstimateDialog(true)}
                      className="mt-2"
                    >
                      Create your first estimate
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {estimates.map((estimate) => (
                    <Card key={estimate.id} className="card-interactive" data-testid={`estimate-${estimate.id}`}>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <Badge className={getStatusColor(estimate.status)}>{estimate.status}</Badge>
                          <span className="text-sm text-slate-500">{formatDate(estimate.created_at)}</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <p className="text-sm text-slate-500">Plant Capacity</p>
                            <p className="text-lg font-bold text-slate-900 font-mono">
                              {estimate.plant_capacity_kw} kW
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Total Cost</p>
                            <p className="text-lg font-bold text-slate-900 font-mono">
                              {formatCurrency(estimate.total_cost)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Annual Savings</p>
                            <p className="text-lg font-bold text-green-600 font-mono">
                              {formatCurrency(estimate.annual_savings)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Payback Period</p>
                            <p className="text-lg font-bold text-orange-600 font-mono">
                              {estimate.payback_years} years
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-green-600" />
                            <span className="text-sm font-medium text-green-600">
                              {estimate.roi_percentage}% ROI over 25 years
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
            <TabsContent value="designs" className="mt-4">
              {designs.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-slate-500">
                    <Wrench className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No engineering designs yet</p>
                    <Link to={`/engineering?lead=${id}`}>
                      <Button variant="link" className="mt-2">Create engineering design</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {designs.map((design) => (
                    <Card key={design.id} className="card-interactive" data-testid={`design-${design.id}`}>
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <Badge className={getStatusColor(design.status)}>{design.status}</Badge>
                          <span className="text-sm text-slate-500">{formatDate(design.created_at)}</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <p className="text-sm text-slate-500">Recommended</p>
                            <p className="text-lg font-bold text-slate-900 font-mono">
                              {design.recommended_capacity_kw} kW
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Panels</p>
                            <p className="text-lg font-bold text-slate-900 font-mono">
                              {design.panel_count}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Inverters</p>
                            <p className="text-lg font-bold text-slate-900 font-mono">
                              {design.inverter_count}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-500">Annual Gen.</p>
                            <p className="text-lg font-bold text-green-600 font-mono">
                              {formatNumber(design.estimated_annual_generation_kwh)} kWh
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column - Quick Info */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Plant Potential</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Zap className="w-6 h-6 text-orange-500" />
                  <span className="text-slate-600">Estimated Capacity</span>
                </div>
                <span className="text-2xl font-bold text-orange-600 font-mono">
                  {lead.estimated_capacity_kw} kW
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm text-slate-500">Roof Area</p>
                  <p className="text-xl font-bold font-mono">{formatNumber(lead.roof_area_sqm)} m²</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-sm text-slate-500">Coordinates</p>
                  <p className="text-sm font-mono">{lead.latitude.toFixed(4)}, {lead.longitude.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Update Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {['new', 'qualified', 'converted', 'lost'].map((status) => (
                <Button
                  key={status}
                  variant={lead.status === status ? 'default' : 'outline'}
                  className="w-full justify-start capitalize"
                  onClick={() => handleUpdateStatus(status)}
                  data-testid={`status-${status}-btn`}
                >
                  {status.replace('_', ' ')}
                </Button>
              ))}
            </CardContent>
          </Card>

          {lead.ai_analysis_result && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">AI Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Suitability Score</span>
                    <span className="font-medium">{lead.ai_analysis_result.suitability_score}/10</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Roof Type</span>
                    <span className="font-medium capitalize">{lead.ai_analysis_result.roof_type}</span>
                  </div>
                  {lead.ai_analysis_result.recommendations && (
                    <div className="pt-2 border-t">
                      <p className="text-slate-500 mb-1">Recommendations</p>
                      <ul className="list-disc list-inside text-slate-700">
                        {lead.ai_analysis_result.recommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-slate-500">Created</span>
                <span className="font-medium ml-auto">{formatDate(lead.created_at)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LeadDetailPage;
