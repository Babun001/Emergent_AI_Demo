import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { engineeringAPI, leadsAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  Wrench,
  Zap,
  FileText,
  Package,
  Calculator,
  Loader2,
} from 'lucide-react';
import { formatDate, formatNumber, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const EngineeringPage = () => {
  const [searchParams] = useSearchParams();
  const preselectedLeadId = searchParams.get('lead');
  
  const [designs, setDesigns] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedDesign, setSelectedDesign] = useState(null);
  
  const [formData, setFormData] = useState({
    lead_id: preselectedLeadId || '',
    connected_load_kw: '',
    monthly_consumption_kwh: '',
    electricity_cost_per_unit: '8',
    roof_type: 'flat',
    structure_strength: 'good',
    shadow_analysis: '',
    consumption_pattern: 'commercial',
    inverter_type: 'string',
    panel_type: 'mono_perc',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [designsRes, leadsRes] = await Promise.all([
        engineeringAPI.getDesigns(),
        leadsAPI.getAll(),
      ]);
      setDesigns(designsRes.data);
      setLeads(leadsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      const response = await engineeringAPI.createDesign({
        ...formData,
        connected_load_kw: parseFloat(formData.connected_load_kw),
        monthly_consumption_kwh: parseFloat(formData.monthly_consumption_kwh),
        electricity_cost_per_unit: parseFloat(formData.electricity_cost_per_unit),
      });
      toast.success('Plant design created successfully!');
      setSelectedDesign(response.data);
      fetchData();
    } catch (error) {
      toast.error('Failed to create design');
    } finally {
      setCreating(false);
    }
  };

  const handleLeadSelect = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    setFormData({
      ...formData,
      lead_id: leadId,
      connected_load_kw: lead?.estimated_capacity_kw || '',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="engineering-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
          Engineering Tool
        </h1>
        <p className="text-slate-600 mt-1">Design optimized solar power plants</p>
      </div>

      <Tabs defaultValue={preselectedLeadId ? 'design' : 'designs'}>
        <TabsList>
          <TabsTrigger value="designs">Past Designs ({designs.length})</TabsTrigger>
          <TabsTrigger value="design">New Design</TabsTrigger>
        </TabsList>

        {/* Past Designs */}
        <TabsContent value="designs" className="mt-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {designs.map(design => (
              <Card 
                key={design.id} 
                className="card-interactive cursor-pointer"
                onClick={() => setSelectedDesign(design)}
                data-testid={`design-card-${design.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Badge className={getStatusColor(design.status)}>{design.status}</Badge>
                    <span className="text-sm text-slate-500">{formatDate(design.created_at)}</span>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-slate-500">Recommended Capacity</p>
                      <p className="text-2xl font-bold font-mono text-orange-600">
                        {design.recommended_capacity_kw} kW
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-slate-500">Panels:</span>
                        <span className="ml-1 font-medium">{design.panel_count}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Inverters:</span>
                        <span className="ml-1 font-medium">{design.inverter_count}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {designs.length === 0 && (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-slate-500">
                  <Wrench className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No designs yet. Create your first plant design.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* New Design Form */}
        <TabsContent value="design" className="mt-4">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Input Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="w-5 h-5" />
                  Technical Inputs
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Connected Load (kW)</Label>
                    <Input
                      type="number"
                      value={formData.connected_load_kw}
                      onChange={(e) => setFormData({ ...formData, connected_load_kw: e.target.value })}
                      placeholder="100"
                      data-testid="connected-load-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Monthly Consumption (kWh)</Label>
                    <Input
                      type="number"
                      value={formData.monthly_consumption_kwh}
                      onChange={(e) => setFormData({ ...formData, monthly_consumption_kwh: e.target.value })}
                      placeholder="15000"
                      data-testid="consumption-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Electricity Rate (₹/unit)</Label>
                    <Input
                      type="number"
                      value={formData.electricity_cost_per_unit}
                      onChange={(e) => setFormData({ ...formData, electricity_cost_per_unit: e.target.value })}
                      data-testid="rate-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Roof Type</Label>
                    <Select value={formData.roof_type} onValueChange={(v) => setFormData({ ...formData, roof_type: v })}>
                      <SelectTrigger data-testid="roof-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="flat">Flat (RCC)</SelectItem>
                        <SelectItem value="pitched">Pitched</SelectItem>
                        <SelectItem value="metal_sheet">Metal Sheet</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Structure Strength</Label>
                    <Select value={formData.structure_strength} onValueChange={(v) => setFormData({ ...formData, structure_strength: v })}>
                      <SelectTrigger data-testid="strength-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="excellent">Excellent</SelectItem>
                        <SelectItem value="good">Good</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="needs_reinforcement">Needs Reinforcement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Consumption Pattern</Label>
                    <Select value={formData.consumption_pattern} onValueChange={(v) => setFormData({ ...formData, consumption_pattern: v })}>
                      <SelectTrigger data-testid="pattern-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="commercial">Commercial (Day)</SelectItem>
                        <SelectItem value="industrial">Industrial (24/7)</SelectItem>
                        <SelectItem value="mixed">Mixed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Inverter Type</Label>
                    <Select value={formData.inverter_type} onValueChange={(v) => setFormData({ ...formData, inverter_type: v })}>
                      <SelectTrigger data-testid="inverter-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="string">String Inverter</SelectItem>
                        <SelectItem value="micro">Micro Inverter</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Panel Type</Label>
                    <Select value={formData.panel_type} onValueChange={(v) => setFormData({ ...formData, panel_type: v })}>
                      <SelectTrigger data-testid="panel-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mono_perc">Mono PERC</SelectItem>
                        <SelectItem value="bifacial">Bifacial</SelectItem>
                        <SelectItem value="polycrystalline">Polycrystalline</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Shadow Analysis Notes</Label>
                  <Textarea
                    value={formData.shadow_analysis}
                    onChange={(e) => setFormData({ ...formData, shadow_analysis: e.target.value })}
                    placeholder="Any shading issues observed..."
                    data-testid="shadow-input"
                  />
                </div>

                <Button 
                  className="w-full bg-orange-500 hover:bg-orange-600"
                  onClick={handleCreate}
                  disabled={!formData.lead_id || !formData.connected_load_kw || !formData.monthly_consumption_kwh || creating}
                  data-testid="create-design-btn"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating Design...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Generate Plant Design
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Design Result */}
            {selectedDesign && (
              <div className="space-y-6">
                <Card className="border-orange-200 bg-orange-50/50">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-orange-700">
                      <Zap className="w-5 h-5" />
                      Recommended Design
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <p className="text-sm text-slate-500">Plant Capacity</p>
                        <p className="text-3xl font-bold font-mono text-orange-600">
                          {selectedDesign.recommended_capacity_kw} kW
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <p className="text-sm text-slate-500">Annual Generation</p>
                        <p className="text-3xl font-bold font-mono text-green-600">
                          {formatNumber(selectedDesign.estimated_annual_generation_kwh)} kWh
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <p className="text-sm text-slate-500">Solar Panels</p>
                        <p className="text-2xl font-bold font-mono">{selectedDesign.panel_count}</p>
                      </div>
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <p className="text-sm text-slate-500">Inverters</p>
                        <p className="text-2xl font-bold font-mono">{selectedDesign.inverter_count}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Bill of Materials */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Bill of Materials
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="bom-table rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-800">
                            <TableHead className="text-slate-200">Item</TableHead>
                            <TableHead className="text-slate-200 text-right">Quantity</TableHead>
                            <TableHead className="text-slate-200">Unit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedDesign.bill_of_materials.map((item, i) => (
                            <TableRow key={i} className="border-slate-700">
                              <TableCell className="font-medium">{item.item}</TableCell>
                              <TableCell className="text-right font-mono">{item.quantity}</TableCell>
                              <TableCell className="text-slate-400">{item.unit}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>

                {/* Single Line Diagram Placeholder */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Single Line Diagram
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="sld-container">
                      <pre className="text-xs">
{`
┌─────────────────────────────────────────────────────────────┐
│                    SOLAR PV SYSTEM SLD                      │
│                   ${selectedDesign.recommended_capacity_kw} kW ROOFTOP PLANT                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐                       │
│   │ PV  │  │ PV  │  │ PV  │  │ PV  │  ... x${selectedDesign.panel_count} panels    │
│   │Array│  │Array│  │Array│  │Array│                       │
│   └──┬──┘  └──┬──┘  └──┬──┘  └──┬──┘                       │
│      │        │        │        │                           │
│      └────────┴────────┴────────┘                           │
│                  │                                          │
│              ┌───┴───┐                                      │
│              │ DCDB  │                                      │
│              └───┬───┘                                      │
│                  │                                          │
│          ┌───────┴───────┐                                  │
│          │   INVERTER    │ x${selectedDesign.inverter_count}                         │
│          │   (10kW)      │                                  │
│          └───────┬───────┘                                  │
│                  │                                          │
│              ┌───┴───┐                                      │
│              │ ACDB  │                                      │
│              └───┬───┘                                      │
│                  │                                          │
│              ┌───┴───┐                                      │
│              │  NET  │                                      │
│              │ METER │                                      │
│              └───┬───┘                                      │
│                  │                                          │
│              ┌───┴───┐                                      │
│              │ GRID  │                                      │
│              └───────┘                                      │
└─────────────────────────────────────────────────────────────┘
`}
                      </pre>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EngineeringPage;
