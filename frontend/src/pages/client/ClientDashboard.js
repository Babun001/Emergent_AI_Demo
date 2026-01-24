import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { statsAPI, ticketsAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import { Link } from 'react-router-dom';
import {
  Zap,
  TicketCheck,
  AlertCircle,
  TrendingUp,
  Calendar,
  Clock,
  CheckCircle,
  Sun,
} from 'lucide-react';
import { formatDate, getStatusColor, formatNumber } from '../../lib/utils';

const ClientDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Mock plant data for demo
  const plantData = {
    capacity: 100,
    status: 'operational',
    todayGeneration: 456.7,
    monthlyGeneration: 12500,
    efficiency: 92,
    lastMaintenance: '2025-05-15',
    nextMaintenance: '2025-08-15',
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, ticketsRes] = await Promise.all([
        statsAPI.getDashboard(),
        ticketsAPI.getAll(),
      ]);
      setStats(statsRes.data);
      setTickets(ticketsRes.data.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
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
    <div className="space-y-6" data-testid="client-dashboard">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            My Solar Plant
          </h1>
          <p className="text-slate-600 mt-1">Welcome back, {user?.name}</p>
        </div>
        <Link to="/tickets">
          <Button className="bg-orange-500 hover:bg-orange-600" data-testid="raise-ticket-btn">
            <TicketCheck className="w-4 h-4 mr-2" />
            Raise Support Ticket
          </Button>
        </Link>
      </div>

      {/* Plant Status Card */}
      <Card className="bg-gradient-to-r from-orange-500 to-amber-500 text-white border-0">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                <span className="text-orange-100">Plant Status: Operational</span>
              </div>
              <p className="text-4xl font-bold font-mono">{plantData.capacity} kW</p>
              <p className="text-orange-100 mt-1">Installed Capacity</p>
            </div>
            <Sun className="w-20 h-20 text-white/20" />
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                <Zap className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Today's Generation</p>
                <p className="text-2xl font-bold font-mono">{plantData.todayGeneration} kWh</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">This Month</p>
                <p className="text-2xl font-bold font-mono">{formatNumber(plantData.monthlyGeneration)} kWh</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Efficiency</p>
                <p className="text-2xl font-bold font-mono">{plantData.efficiency}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Open Tickets</p>
                <p className="text-2xl font-bold font-mono">{stats.open_tickets || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Generation Chart Placeholder */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Generation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 flex items-end justify-around gap-2 p-4 bg-slate-50 rounded-lg">
              {[65, 80, 72, 90, 85, 78, 92].map((height, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <div 
                    className="w-8 bg-gradient-to-t from-orange-500 to-amber-400 rounded-t"
                    style={{ height: `${height}%` }}
                  />
                  <span className="text-xs text-slate-500">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Maintenance Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>Maintenance Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-slate-900">Last Maintenance</p>
                  <p className="text-sm text-slate-500">{formatDate(plantData.lastMaintenance)}</p>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-800">Completed</Badge>
            </div>
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-slate-900">Next Scheduled</p>
                  <p className="text-sm text-slate-500">{formatDate(plantData.nextMaintenance)}</p>
                </div>
              </div>
              <Badge className="bg-blue-100 text-blue-800">Upcoming</Badge>
            </div>
            <div className="pt-2">
              <p className="text-sm text-slate-500 mb-2">Time until next maintenance</p>
              <Progress value={60} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tickets */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Tickets</CardTitle>
          <Link to="/tickets">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {tickets.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <TicketCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No tickets yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map(ticket => (
                <div 
                  key={ticket.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
                  data-testid={`ticket-${ticket.id}`}
                >
                  <div>
                    <p className="font-medium text-slate-900">{ticket.subject}</p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                      <Clock className="w-3 h-3" />
                      {formatDate(ticket.created_at)}
                    </div>
                  </div>
                  <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ClientDashboard;
