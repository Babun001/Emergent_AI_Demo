import React, { useState, useEffect } from 'react';
import { rfqAPI, bidsAPI, estimatesAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  ShoppingCart,
  Plus,
  Package,
  Wrench,
  Shield,
  Clock,
  Users,
} from 'lucide-react';
import { formatDate, formatCurrency, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const RFQPage = () => {
  const { user } = useAuth();
  const [rfqs, setRfqs] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedRFQ, setSelectedRFQ] = useState(null);
  const [bids, setBids] = useState([]);
  
  const [formData, setFormData] = useState({
    estimate_id: '',
    title: '',
    description: '',
    category: 'materials',
    items: [],
    deadline: '',
  });

  const [newItem, setNewItem] = useState({ name: '', quantity: '', unit: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [rfqsRes, estimatesRes] = await Promise.all([
        rfqAPI.getAll(),
        estimatesAPI.getAll(),
      ]);
      setRfqs(rfqsRes.data);
      setEstimates(estimatesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = () => {
    if (newItem.name && newItem.quantity) {
      setFormData({
        ...formData,
        items: [...formData.items, { ...newItem, quantity: parseInt(newItem.quantity) }],
      });
      setNewItem({ name: '', quantity: '', unit: '' });
    }
  };

  const handleCreate = async () => {
    try {
      const estimate = estimates.find(e => e.id === formData.estimate_id);
      await rfqAPI.create({
        ...formData,
        lead_id: estimate?.lead_id || '',
      });
      toast.success('RFQ created successfully');
      setShowCreateDialog(false);
      setFormData({
        estimate_id: '',
        title: '',
        description: '',
        category: 'materials',
        items: [],
        deadline: '',
      });
      fetchData();
    } catch (error) {
      toast.error('Failed to create RFQ');
    }
  };

  const handleViewBids = async (rfq) => {
    setSelectedRFQ(rfq);
    try {
      const res = await bidsAPI.getAll({ rfq_id: rfq.id });
      setBids(res.data);
    } catch (error) {
      console.error('Failed to fetch bids:', error);
    }
  };

  const handleAcceptBid = async (bidId) => {
    try {
      await bidsAPI.accept(bidId);
      toast.success('Bid accepted successfully');
      fetchData();
      setSelectedRFQ(null);
    } catch (error) {
      toast.error('Failed to accept bid');
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'materials': return <Package className="w-5 h-5" />;
      case 'installation': return <Wrench className="w-5 h-5" />;
      case 'maintenance': return <Shield className="w-5 h-5" />;
      default: return <ShoppingCart className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="rfq-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Request for Quotations
          </h1>
          <p className="text-slate-600 mt-1">Manage procurement for solar projects</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-orange-500 hover:bg-orange-600" data-testid="create-rfq-btn">
              <Plus className="w-4 h-4 mr-2" />
              New RFQ
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Request for Quotation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Related Estimate</Label>
                  <Select value={formData.estimate_id} onValueChange={(v) => setFormData({ ...formData, estimate_id: v })}>
                    <SelectTrigger data-testid="estimate-select">
                      <SelectValue placeholder="Select estimate" />
                    </SelectTrigger>
                    <SelectContent>
                      {estimates.map(est => (
                        <SelectItem key={est.id} value={est.id}>
                          {est.lead_name} - {est.plant_capacity_kw} kW
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger data-testid="category-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="materials">Materials</SelectItem>
                      <SelectItem value="installation">Installation</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Solar Panels for 100kW Plant"
                  data-testid="rfq-title-input"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed requirements..."
                  data-testid="rfq-description-input"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  data-testid="rfq-deadline-input"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Items Required</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Item name"
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    className="flex-1"
                  />
                  <Input
                    placeholder="Qty"
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                    className="w-20"
                  />
                  <Input
                    placeholder="Unit"
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="w-24"
                  />
                  <Button type="button" variant="outline" onClick={handleAddItem}>Add</Button>
                </div>
                {formData.items.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {formData.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                        <span>{item.name}</span>
                        <span className="text-slate-500">{item.quantity} {item.unit}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <Button 
                className="w-full" 
                onClick={handleCreate}
                disabled={!formData.title || !formData.deadline}
                data-testid="submit-rfq-btn"
              >
                Create RFQ
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Category Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All RFQs</TabsTrigger>
          <TabsTrigger value="materials">Materials</TabsTrigger>
          <TabsTrigger value="installation">Installation</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>
        
        {['all', 'materials', 'installation', 'maintenance'].map(tab => (
          <TabsContent key={tab} value={tab} className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rfqs
                .filter(rfq => tab === 'all' || rfq.category === tab)
                .map(rfq => (
                  <Card key={rfq.id} className="card-interactive" data-testid={`rfq-card-${rfq.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          rfq.category === 'materials' ? 'bg-blue-100 text-blue-600' :
                          rfq.category === 'installation' ? 'bg-purple-100 text-purple-600' :
                          'bg-green-100 text-green-600'
                        }`}>
                          {getCategoryIcon(rfq.category)}
                        </div>
                        <Badge className={getStatusColor(rfq.status)}>{rfq.status}</Badge>
                      </div>
                      
                      <h3 className="font-semibold text-slate-900 mb-2">{rfq.title}</h3>
                      <p className="text-sm text-slate-500 line-clamp-2 mb-4">{rfq.description}</p>
                      
                      <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {formatDate(rfq.deadline)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {rfq.bids_count} bids
                        </span>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1"
                          onClick={() => handleViewBids(rfq)}
                          data-testid={`view-bids-${rfq.id}`}
                        >
                          View Bids
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
            
            {rfqs.filter(rfq => tab === 'all' || rfq.category === tab).length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-slate-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No RFQs in this category</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Bids Dialog */}
      <Dialog open={!!selectedRFQ} onOpenChange={() => setSelectedRFQ(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bids for: {selectedRFQ?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {bids.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No bids received yet</p>
              </div>
            ) : (
              bids.map(bid => (
                <Card key={bid.id} className={`${bid.status === 'accepted' ? 'border-green-500 bg-green-50' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{bid.vendor_name}</p>
                        <p className="text-2xl font-bold text-slate-900 font-mono mt-1">
                          {formatCurrency(bid.total_amount)}
                        </p>
                      </div>
                      <Badge className={getStatusColor(bid.status)}>{bid.status}</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                      <div>
                        <span className="text-slate-500">Delivery:</span>
                        <span className="ml-2 font-medium">{bid.delivery_days} days</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Warranty:</span>
                        <span className="ml-2 font-medium">{bid.warranty_months} months</span>
                      </div>
                    </div>
                    {bid.notes && (
                      <p className="mt-2 text-sm text-slate-600">{bid.notes}</p>
                    )}
                    {user?.role === 'admin' && bid.status === 'submitted' && (
                      <Button 
                        className="mt-4 w-full bg-green-600 hover:bg-green-700"
                        onClick={() => handleAcceptBid(bid.id)}
                        data-testid={`accept-bid-${bid.id}`}
                      >
                        Accept Bid
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RFQPage;
