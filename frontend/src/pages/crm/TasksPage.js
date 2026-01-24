import React, { useState, useEffect } from 'react';
import { tasksAPI, usersAPI, leadsAPI } from '../../lib/api';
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
  ListTodo,
  Plus,
  Clock,
  User,
  Building2,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { formatDate, getStatusColor, getPriorityColor } from '../../lib/utils';
import { toast } from 'sonner';

const TasksPage = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assigned_to: '',
    lead_id: '',
    due_date: '',
    priority: 'medium',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tasksRes, usersRes, leadsRes] = await Promise.all([
        tasksAPI.getAll(),
        user?.role === 'admin' ? usersAPI.getAll() : Promise.resolve({ data: [] }),
        leadsAPI.getAll(),
      ]);
      setTasks(tasksRes.data);
      setUsers(usersRes.data.filter(u => ['sales_partner', 'engineer'].includes(u.role)));
      setLeads(leadsRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await tasksAPI.create(formData);
      toast.success('Task created successfully');
      setShowCreateDialog(false);
      setFormData({
        title: '',
        description: '',
        assigned_to: '',
        lead_id: '',
        due_date: '',
        priority: 'medium',
      });
      fetchData();
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  const handleStatusUpdate = async (taskId, status) => {
    try {
      await tasksAPI.updateStatus(taskId, status);
      toast.success('Task updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'blocked': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'in_progress': return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      default: return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  // Group tasks by status
  const groupedTasks = {
    pending: tasks.filter(t => t.status === 'pending'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    completed: tasks.filter(t => t.status === 'completed'),
    blocked: tasks.filter(t => t.status === 'blocked'),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="tasks-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
            Tasks
          </h1>
          <p className="text-slate-600 mt-1">{tasks.length} tasks total</p>
        </div>
        {user?.role === 'admin' && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-orange-500 hover:bg-orange-600" data-testid="create-task-btn">
                <Plus className="w-4 h-4 mr-2" />
                New Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Task title"
                    data-testid="task-title-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Task description"
                    data-testid="task-description-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Assign To</Label>
                    <Select value={formData.assigned_to} onValueChange={(v) => setFormData({ ...formData, assigned_to: v })}>
                      <SelectTrigger data-testid="assign-to-select">
                        <SelectValue placeholder="Select user" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map(u => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v })}>
                      <SelectTrigger data-testid="priority-select">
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
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Related Lead (Optional)</Label>
                    <Select value={formData.lead_id} onValueChange={(v) => setFormData({ ...formData, lead_id: v })}>
                      <SelectTrigger data-testid="lead-select">
                        <SelectValue placeholder="Select lead" />
                      </SelectTrigger>
                      <SelectContent>
                        {leads.map(l => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.company_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Due Date</Label>
                    <Input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      data-testid="due-date-input"
                    />
                  </div>
                </div>
                <Button 
                  className="w-full" 
                  onClick={handleCreate}
                  disabled={!formData.title || !formData.assigned_to || !formData.due_date}
                  data-testid="submit-task-btn"
                >
                  Create Task
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Kanban Board */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(groupedTasks).map(([status, statusTasks]) => (
          <div key={status} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-700 capitalize flex items-center gap-2">
                {getStatusIcon(status)}
                {status.replace('_', ' ')}
              </h3>
              <Badge variant="outline">{statusTasks.length}</Badge>
            </div>
            
            <div className="space-y-3 min-h-[200px]">
              {statusTasks.map(task => (
                <Card 
                  key={task.id} 
                  className={`card-interactive border-l-4 ${getPriorityColor(task.priority)}`}
                  data-testid={`task-card-${task.id}`}
                >
                  <CardContent className="p-4">
                    <h4 className="font-medium text-slate-900 mb-2">{task.title}</h4>
                    <p className="text-sm text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-slate-500">
                        <User className="w-4 h-4" />
                        <span>{task.assigned_to_name}</span>
                      </div>
                      {task.lead_name && (
                        <div className="flex items-center gap-2 text-slate-500">
                          <Building2 className="w-4 h-4" />
                          <span>{task.lead_name}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-slate-500">
                        <Clock className="w-4 h-4" />
                        <span>{formatDate(task.due_date)}</span>
                      </div>
                    </div>
                    
                    {/* Status Update Buttons */}
                    <div className="mt-4 flex gap-2">
                      {status !== 'completed' && (
                        <Select onValueChange={(v) => handleStatusUpdate(task.id, v)}>
                          <SelectTrigger className="h-8 text-xs" data-testid={`status-update-${task.id}`}>
                            <SelectValue placeholder="Update" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="blocked">Blocked</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {statusTasks.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-sm">
                  No tasks
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TasksPage;
