import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { statsAPI, leadsAPI, tasksAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  ShoppingCart,
  ListTodo,
  TrendingUp,
  IndianRupee,
  Zap,
  ArrowUpRight,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency, formatNumber, getStatusColor, formatDate } from '../../lib/utils';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [recentLeads, setRecentLeads] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, leadsRes, tasksRes] = await Promise.all([
        statsAPI.getDashboard(),
        leadsAPI.getAll({ status: 'new' }),
        tasksAPI.getAll({ status: 'pending' }),
      ]);
      setStats(statsRes.data);
      setRecentLeads(leadsRes.data.slice(0, 5));
      setPendingTasks(tasksRes.data.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = user?.role === 'admin' ? [
    { label: 'Total Leads', value: stats.total_leads || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'New Leads', value: stats.new_leads || 0, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Total Estimates', value: stats.total_estimates || 0, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Open RFQs', value: stats.open_rfqs || 0, icon: ShoppingCart, color: 'text-orange-600', bg: 'bg-orange-100' },
    { label: 'Pending Tasks', value: stats.pending_tasks || 0, icon: ListTodo, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { label: 'Open Tickets', value: stats.open_tickets || 0, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100' },
    { label: 'Active Vendors', value: stats.total_vendors || 0, icon: Zap, color: 'text-teal-600', bg: 'bg-teal-100' },
    { label: 'Sales Partners', value: stats.total_partners || 0, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-100' },
  ] : [
    { label: 'My Leads', value: stats.my_leads || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Available Leads', value: stats.new_leads || 0, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'My Estimates', value: stats.my_estimates || 0, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Pending Tasks', value: stats.pending_tasks || 0, icon: ListTodo, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="admin-dashboard">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-slate-600 mt-1">Here's what's happening with your solar business today.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/scanner">
            <Button className="bg-orange-500 hover:bg-orange-600" data-testid="new-scan-btn">
              <Zap className="w-4 h-4 mr-2" />
              New Scan
            </Button>
          </Link>
        </div>
      </div>

      {/* Potential Earnings (Sales Partner) */}
      {user?.role === 'sales_partner' && stats.potential_earnings > 0 && (
        <Card className="bg-gradient-to-r from-orange-500 to-amber-500 border-0 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Potential Earnings (2% Commission)</p>
                <p className="text-3xl font-bold mt-1 font-mono">{formatCurrency(stats.potential_earnings)}</p>
              </div>
              <IndianRupee className="w-12 h-12 text-white/20" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="card-interactive" data-testid={`stat-card-${stat.label.toLowerCase().replace(' ', '-')}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-400" />
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-slate-900 font-mono">{formatNumber(stat.value)}</p>
                <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-semibold">New Leads</CardTitle>
            <Link to="/leads">
              <Button variant="ghost" size="sm" data-testid="view-all-leads-btn">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentLeads.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No new leads yet</p>
                <Link to="/scanner">
                  <Button variant="link" className="mt-2">Start scanning rooftops</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentLeads.map((lead) => (
                  <Link 
                    key={lead.id} 
                    to={`/leads/${lead.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors"
                    data-testid={`lead-item-${lead.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 truncate">{lead.company_name}</p>
                      <p className="text-sm text-slate-500 truncate">{lead.city}, {lead.state}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-mono text-sm font-medium text-slate-900">{lead.estimated_capacity_kw} kW</p>
                      <Badge className={getStatusColor(lead.status)}>{lead.status}</Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg font-semibold">Pending Tasks</CardTitle>
            <Link to="/tasks">
              <Button variant="ghost" size="sm" data-testid="view-all-tasks-btn">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {pendingTasks.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <ListTodo className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No pending tasks</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingTasks.map((task) => (
                  <div 
                    key={task.id} 
                    className={`p-3 rounded-lg border-l-4 bg-slate-50 ${
                      task.priority === 'high' ? 'border-l-red-500' :
                      task.priority === 'medium' ? 'border-l-yellow-500' : 'border-l-green-500'
                    }`}
                    data-testid={`task-item-${task.id}`}
                  >
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDate(task.due_date)}
                      </span>
                      {task.lead_name && (
                        <span className="truncate">{task.lead_name}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
