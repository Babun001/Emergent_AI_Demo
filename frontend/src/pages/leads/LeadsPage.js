import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { leadsAPI, usersAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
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
import { Search, MapPin, Zap, Building2, User, Filter, Plus } from 'lucide-react';
import { formatDate, getStatusColor, formatNumber } from '../../lib/utils';
import { toast } from 'sonner';

const LeadsPage = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [salesPartners, setSalesPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // table or map

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [leadsRes, usersRes] = await Promise.all([
        leadsAPI.getAll(),
        user?.role === 'admin' ? usersAPI.getAll('sales_partner') : Promise.resolve({ data: [] }),
      ]);
      setLeads(leadsRes.data);
      setSalesPartners(usersRes.data);
    } catch (error) {
      console.error('Failed to fetch leads:', error);
      toast.error('Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (leadId, partnerId) => {
    try {
      await leadsAPI.update(leadId, { assigned_to: partnerId, status: 'assigned' });
      toast.success('Lead assigned successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to assign lead');
    }
  };

  const handleClaimLead = async (leadId) => {
    try {
      await leadsAPI.update(leadId, { assigned_to: user.id, status: 'assigned' });
      toast.success('Lead claimed successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to claim lead');
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = 
      lead.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.owner_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="leads-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Lead Database
          </h1>
          <p className="text-slate-600 mt-1">{filteredLeads.length} leads found</p>
        </div>
        <div className="flex gap-3">
          <Link to="/scanner">
            <Button className="bg-orange-500 hover:bg-orange-600" data-testid="add-lead-btn">
              <Plus className="w-4 h-4 mr-2" />
              Add Lead
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by company, city, or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="search-leads-input"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48" data-testid="status-filter">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="converted">Converted</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button 
                variant={viewMode === 'table' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('table')}
                data-testid="table-view-btn"
              >
                Table
              </Button>
              <Button 
                variant={viewMode === 'map' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('map')}
                data-testid="map-view-btn"
              >
                Map
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Map View */}
      {viewMode === 'map' && (
        <Card className="overflow-hidden">
          <div className="relative h-[500px] bg-slate-100">
            {/* Mock Map Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-300">
              <div className="absolute inset-0 opacity-20" style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              }} />
            </div>
            
            {/* Lead Markers */}
            {filteredLeads.map((lead, index) => (
              <div
                key={lead.id}
                className="absolute cursor-pointer group"
                style={{
                  left: `${20 + (index % 5) * 15}%`,
                  top: `${20 + Math.floor(index / 5) * 20}%`,
                }}
              >
                <div className="relative">
                  <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center shadow-lg transform hover:scale-110 transition-transform">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-white rounded-lg shadow-lg p-3 min-w-[200px]">
                      <p className="font-medium text-slate-900">{lead.company_name}</p>
                      <p className="text-sm text-slate-500">{lead.city}</p>
                      <p className="text-sm font-mono text-orange-600">{lead.estimated_capacity_kw} kW</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Map Overlay Panel */}
            <div className="map-overlay top-4 left-4 w-72">
              <h3 className="font-semibold text-slate-900 mb-2">Lead Locations</h3>
              <p className="text-sm text-slate-600">{filteredLeads.length} leads on map</p>
              <div className="mt-3 space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                  <span>Industrial Rooftop</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span>Commercial Building</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                      No leads found. Start scanning rooftops to generate leads.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLeads.map((lead) => (
                    <TableRow key={lead.id} data-testid={`lead-row-${lead.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-slate-500" />
                          </div>
                          <div>
                            <Link 
                              to={`/leads/${lead.id}`}
                              className="font-medium text-slate-900 hover:text-orange-600"
                            >
                              {lead.company_name}
                            </Link>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-600">
                          <MapPin className="w-4 h-4" />
                          {lead.city}, {lead.state}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-600">
                          <User className="w-4 h-4" />
                          {lead.owner_name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono font-medium text-orange-600">
                          {formatNumber(lead.estimated_capacity_kw)} kW
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(lead.status)}>
                          {lead.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {lead.assigned_to_name ? (
                          <span className="text-slate-600">{lead.assigned_to_name}</span>
                        ) : user?.role === 'admin' ? (
                          <Select onValueChange={(value) => handleAssign(lead.id, value)}>
                            <SelectTrigger className="w-32 h-8">
                              <SelectValue placeholder="Assign" />
                            </SelectTrigger>
                            <SelectContent>
                              {salesPartners.map((partner) => (
                                <SelectItem key={partner.id} value={partner.id}>
                                  {partner.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleClaimLead(lead.id)}
                            data-testid={`claim-lead-${lead.id}`}
                          >
                            Claim
                          </Button>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        {formatDate(lead.created_at)}
                      </TableCell>
                      <TableCell>
                        <Link to={`/leads/${lead.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LeadsPage;
