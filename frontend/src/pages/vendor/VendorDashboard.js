import React, { useState, useEffect } from 'react';
import { rfqAPI, bidsAPI, statsAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Building2,
  Package,
  Wrench,
  Shield,
  Clock,
  Star,
  TrendingUp,
  IndianRupee,
  Send,
} from 'lucide-react';
import { formatDate, formatCurrency, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const VendorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [rfqs, setRfqs] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRFQ, setSelectedRFQ] = useState(null);
  const [bidForm, setBidForm] = useState({
    total_amount: '',
    delivery_days: '',
    warranty_months: '12',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, rfqsRes, bidsRes] = await Promise.all([
        statsAPI.getDashboard(),
        rfqAPI.getAll({ status: 'open' }),
        bidsAPI.getAll(),
      ]);
      setStats(statsRes.data);
      setRfqs(rfqsRes.data);
      setMyBids(bidsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBid = async () => {
    try {
      await bidsAPI.create({
        rfq_id: selectedRFQ.id,
        total_amount: parseFloat(bidForm.total_amount),
        item_prices: selectedRFQ.items.map(item => ({
          ...item,
          unit_price: parseFloat(bidForm.total_amount) / selectedRFQ.items.length,
        })),
        delivery_days: parseInt(bidForm.delivery_days),
        warranty_months: parseInt(bidForm.warranty_months),
        notes: bidForm.notes,
      });
      toast.success('Bid submitted successfully!');
      setSelectedRFQ(null);
      setBidForm({ total_amount: '', delivery_days: '', warranty_months: '12', notes: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit bid');
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'materials': return <Package className="w-5 h-5" />;
      case 'installation': return <Wrench className="w-5 h-5" />;
      case 'maintenance': return <Shield className="w-5 h-5" />;
      default: return <Building2 className="w-5 h-5" />;
    }
  };

  const hasBidOnRFQ = (rfqId) => {
    return myBids.some(bid => bid.rfq_id === rfqId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="vendor-dashboard">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
          Vendor Portal
        </h1>
        <p className="text-slate-600 mt-1">Welcome back, {user?.company_name || user?.name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Package className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Open RFQs</p>
                <p className="text-2xl font-bold font-mono">{stats.open_rfqs || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <Send className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">My Bids</p>
                <p className="text-2xl font-bold font-mono">{stats.my_bids || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Won Bids</p>
                <p className="text-2xl font-bold font-mono">{stats.won_bids || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                <Star className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">My Rating</p>
                <p className="text-2xl font-bold font-mono">{stats.my_rating || '-'}/5</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="rfqs">
        <TabsList>
          <TabsTrigger value="rfqs">Open RFQs ({rfqs.length})</TabsTrigger>
          <TabsTrigger value="bids">My Bids ({myBids.length})</TabsTrigger>
        </TabsList>

        {/* Open RFQs */}
        <TabsContent value="rfqs" className="mt-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rfqs.map(rfq => (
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
                  
                  <div className="space-y-2 mb-4">
                    <p className="text-sm font-medium">Items Required:</p>
                    <div className="text-sm text-slate-500 max-h-24 overflow-auto">
                      {rfq.items.map((item, i) => (
                        <div key={i} className="flex justify-between">
                          <span>{item.name}</span>
                          <span>{item.quantity} {item.unit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatDate(rfq.deadline)}
                    </span>
                  </div>
                  
                  {hasBidOnRFQ(rfq.id) ? (
                    <Button variant="outline" className="w-full" disabled>
                      Bid Submitted
                    </Button>
                  ) : (
                    <Button 
                      className="w-full bg-orange-500 hover:bg-orange-600"
                      onClick={() => setSelectedRFQ(rfq)}
                      data-testid={`submit-bid-${rfq.id}`}
                    >
                      Submit Bid
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
            
            {rfqs.length === 0 && (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-slate-500">
                  <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No open RFQs available</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* My Bids */}
        <TabsContent value="bids" className="mt-4">
          <div className="space-y-4">
            {myBids.map(bid => (
              <Card key={bid.id} className={`${bid.status === 'accepted' ? 'border-green-500 bg-green-50' : ''}`} data-testid={`bid-card-${bid.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className={getStatusColor(bid.status)} className="mb-2">
                        {bid.status}
                      </Badge>
                      <p className="text-2xl font-bold text-slate-900 font-mono">
                        {formatCurrency(bid.total_amount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-500">{formatDate(bid.created_at)}</p>
                    </div>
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
                </CardContent>
              </Card>
            ))}
            
            {myBids.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-slate-500">
                  <Send className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>You haven't submitted any bids yet</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Bid Dialog */}
      <Dialog open={!!selectedRFQ} onOpenChange={() => setSelectedRFQ(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Bid: {selectedRFQ?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Total Amount (₹)</Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="number"
                  value={bidForm.total_amount}
                  onChange={(e) => setBidForm({ ...bidForm, total_amount: e.target.value })}
                  className="pl-10"
                  placeholder="Enter total bid amount"
                  data-testid="bid-amount-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Delivery (days)</Label>
                <Input
                  type="number"
                  value={bidForm.delivery_days}
                  onChange={(e) => setBidForm({ ...bidForm, delivery_days: e.target.value })}
                  placeholder="15"
                  data-testid="bid-delivery-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Warranty (months)</Label>
                <Input
                  type="number"
                  value={bidForm.warranty_months}
                  onChange={(e) => setBidForm({ ...bidForm, warranty_months: e.target.value })}
                  data-testid="bid-warranty-input"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                value={bidForm.notes}
                onChange={(e) => setBidForm({ ...bidForm, notes: e.target.value })}
                placeholder="Any additional terms or notes..."
                data-testid="bid-notes-input"
              />
            </div>
            <Button 
              className="w-full bg-orange-500 hover:bg-orange-600"
              onClick={handleSubmitBid}
              disabled={!bidForm.total_amount || !bidForm.delivery_days}
              data-testid="confirm-bid-btn"
            >
              <Send className="w-4 h-4 mr-2" />
              Submit Bid
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VendorDashboard;
