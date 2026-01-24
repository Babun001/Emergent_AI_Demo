import React, { useState, useEffect } from 'react';
import { ticketsAPI } from '../../lib/api';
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
import {
  TicketCheck,
  Plus,
  Clock,
  MessageSquare,
  AlertCircle,
  Wrench,
  Sparkles,
  CreditCard,
  HelpCircle,
  User,
} from 'lucide-react';
import { formatDate, formatDateTime, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

const TicketsPage = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [responseMessage, setResponseMessage] = useState('');
  
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    category: 'troubleshoot',
    priority: 'medium',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await ticketsAPI.getAll();
      setTickets(res.data);
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await ticketsAPI.create(formData);
      toast.success('Ticket created successfully!');
      setShowCreateDialog(false);
      setFormData({ subject: '', description: '', category: 'troubleshoot', priority: 'medium' });
      fetchData();
    } catch (error) {
      toast.error('Failed to create ticket');
    }
  };

  const handleRespond = async () => {
    if (!responseMessage.trim()) return;
    try {
      await ticketsAPI.respond(selectedTicket.id, responseMessage);
      toast.success('Response sent!');
      setResponseMessage('');
      fetchData();
      // Refresh selected ticket
      const updated = await ticketsAPI.getAll();
      const updatedTicket = updated.data.find(t => t.id === selectedTicket.id);
      setSelectedTicket(updatedTicket);
    } catch (error) {
      toast.error('Failed to send response');
    }
  };

  const handleClose = async (ticketId) => {
    try {
      await ticketsAPI.close(ticketId);
      toast.success('Ticket closed');
      setSelectedTicket(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to close ticket');
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'troubleshoot': return <AlertCircle className="w-5 h-5" />;
      case 'maintenance': return <Wrench className="w-5 h-5" />;
      case 'cleaning': return <Sparkles className="w-5 h-5" />;
      case 'billing': return <CreditCard className="w-5 h-5" />;
      default: return <HelpCircle className="w-5 h-5" />;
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
    <div className="space-y-6" data-testid="tickets-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Support Tickets
          </h1>
          <p className="text-slate-600 mt-1">{tickets.length} tickets total</p>
        </div>
        {user?.role === 'client' && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600" data-testid="create-ticket-btn">
                <Plus className="w-4 h-4 mr-2" />
                New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Brief description of the issue"
                    data-testid="ticket-subject-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                      <SelectTrigger data-testid="ticket-category-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="troubleshoot">Troubleshoot</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="cleaning">Cleaning</SelectItem>
                        <SelectItem value="billing">Billing</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v })}>
                      <SelectTrigger data-testid="ticket-priority-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detailed description of the issue..."
                    rows={4}
                    data-testid="ticket-description-input"
                  />
                </div>
                <Button 
                  className="w-full"
                  onClick={handleCreate}
                  disabled={!formData.subject || !formData.description}
                  data-testid="submit-ticket-btn"
                >
                  Create Ticket
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Tickets List */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          {tickets.map(ticket => (
            <Card 
              key={ticket.id} 
              className={`card-interactive cursor-pointer ${selectedTicket?.id === ticket.id ? 'ring-2 ring-orange-500' : ''}`}
              onClick={() => setSelectedTicket(ticket)}
              data-testid={`ticket-card-${ticket.id}`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    ticket.category === 'troubleshoot' ? 'bg-red-100 text-red-600' :
                    ticket.category === 'maintenance' ? 'bg-purple-100 text-purple-600' :
                    ticket.category === 'cleaning' ? 'bg-blue-100 text-blue-600' :
                    ticket.category === 'billing' ? 'bg-green-100 text-green-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {getCategoryIcon(ticket.category)}
                  </div>
                  <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                </div>
                
                <h3 className="font-semibold text-slate-900 mb-2">{ticket.subject}</h3>
                <p className="text-sm text-slate-500 line-clamp-2 mb-3">{ticket.description}</p>
                
                <div className="flex items-center justify-between text-sm text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {formatDate(ticket.created_at)}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    {ticket.responses?.length || 0} responses
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {tickets.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-slate-500">
                <TicketCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No tickets yet</p>
                {user?.role === 'client' && (
                  <Button 
                    variant="link" 
                    onClick={() => setShowCreateDialog(true)}
                    className="mt-2"
                  >
                    Create your first ticket
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Ticket Detail */}
        {selectedTicket && (
          <Card className="h-fit sticky top-4">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{selectedTicket.subject}</CardTitle>
                <Badge className={getStatusColor(selectedTicket.status)}>{selectedTicket.status}</Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-500 mt-2">
                <span className="capitalize">{selectedTicket.category}</span>
                <span>Priority: {selectedTicket.priority}</span>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Original Message */}
                <div className="p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <span className="font-medium text-sm">{selectedTicket.client_name}</span>
                    <span className="text-xs text-slate-400">{formatDateTime(selectedTicket.created_at)}</span>
                  </div>
                  <p className="text-slate-700">{selectedTicket.description}</p>
                </div>

                {/* Responses */}
                {selectedTicket.responses?.map((response, i) => (
                  <div key={i} className="p-4 bg-orange-50 rounded-lg border-l-4 border-orange-500">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-4 h-4 text-orange-500" />
                      <span className="font-medium text-sm text-orange-700">{response.by}</span>
                      <span className="text-xs text-slate-400">{formatDateTime(response.created_at)}</span>
                    </div>
                    <p className="text-slate-700">{response.message}</p>
                  </div>
                ))}

                {/* Admin Response Form */}
                {user?.role === 'admin' && selectedTicket.status === 'open' && (
                  <div className="space-y-3 pt-4 border-t">
                    <Textarea
                      value={responseMessage}
                      onChange={(e) => setResponseMessage(e.target.value)}
                      placeholder="Type your response..."
                      rows={3}
                      data-testid="response-input"
                    />
                    <div className="flex gap-2">
                      <Button 
                        className="flex-1"
                        onClick={handleRespond}
                        disabled={!responseMessage.trim()}
                        data-testid="send-response-btn"
                      >
                        Send Response
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => handleClose(selectedTicket.id)}
                        data-testid="close-ticket-btn"
                      >
                        Close Ticket
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TicketsPage;
