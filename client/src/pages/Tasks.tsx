import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Select, MenuItem, FormControl, InputLabel, Card, CardContent,
    Chip, IconButton, Stack, Paper, useTheme, useMediaQuery, Avatar, Snackbar, Alert,
    Collapse
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import WorkTimerPanel from '../components/tasks/WorkTimerPanel';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { useParams } from 'react-router-dom';
import { getRoleLabel, isManagementRole, isProjectManagerRole } from '../constants/roles';


interface Task {
    id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    taskType: string;
    projectId: string;
    dueDate: string | null;
    assignedToId?: string | null;
    assignedTo?: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
}

interface Project {
    id: string;
    name: string;
}

interface TeamMember {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
}

const statusColumns = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'];

const statusLabels: Record<string, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    IN_REVIEW: 'In Review',
    COMPLETED: 'Completed',
};

const statusColors: Record<string, string> = {
    TODO: '#667eea',
    IN_PROGRESS: '#f5576c',
    IN_REVIEW: '#4facfe',
    COMPLETED: '#11998e',
};

const priorityColors: Record<string, string> = {
    LOW: '#11998e',
    MEDIUM: '#f5576c',
    HIGH: '#fa709a',
    CRITICAL: '#ee0979',
};

// Helper: check if a task is overdue
const isTaskOverdue = (task: Task): boolean => {
    if (!task.dueDate || task.status === 'COMPLETED') return false;
    return new Date(task.dueDate) < new Date();
};

// Helper: get days overdue
const getDaysOverdue = (dueDate: string): number => {
    const now = new Date();
    const due = new Date(dueDate);
    const diffMs = now.getTime() - due.getTime();
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
};

// Helper: format due date for display
const formatDueDate = (dueDate: string): string => {
    const d = new Date(dueDate);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const Tasks: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
    const [showOverdueBanner, setShowOverdueBanner] = useState(true);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
        open: false, message: '', severity: 'success',
    });
    const [timerTask, setTimerTask] = useState<Task | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        projectId: projectId || '',
        taskType: 'DEVELOPMENT',
        priority: 'MEDIUM',
        status: 'TODO',
        dueDate: '',
        assignedToId: '',
    });

    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const user = useSelector((state: RootState) => state.auth.user);
    const userRole = user?.globalRole || '';
    const isPMOrAdmin = isManagementRole(userRole);

    // Count overdue tasks
    const overdueTaskCount = tasks.filter(isTaskOverdue).length;

    const fetchTasks = useCallback(async () => {
        try {
            const url = projectId ? `/tasks?projectId=${projectId}` : '/tasks';
            const response = await api.get(url);
            setTasks(response.data);
        } catch (error) {
            console.error('Error fetching tasks:', error);
        }
    }, [projectId]);

    const fetchProjects = useCallback(async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }, []);

    const fetchTeamMembers = useCallback(async (pid?: string) => {
        const targetProjectId = pid || projectId;
        if (!targetProjectId) return;
        try {
            const response = await api.get(`/projects/${targetProjectId}/members`);
            setTeamMembers(response.data);
        } catch (error) {
            console.error('Error fetching team members:', error);
        }
    }, [projectId]);

    useEffect(() => {
        fetchTasks();
        fetchProjects();
        if (isPMOrAdmin && projectId) {
            fetchTeamMembers(projectId);
        }
        // Trigger overdue check to create notifications
        api.post('/notifications/check-overdue').catch(() => { });
    }, [projectId, fetchTasks, fetchProjects, fetchTeamMembers, isPMOrAdmin]);

    const handleOpenDialog = (task?: Task) => {
        let initialProjectId = '';
        if (task) {
            setEditingTask(task);
            initialProjectId = task.projectId;
            setFormData({
                title: task.title,
                description: task.description || '',
                projectId: initialProjectId,
                taskType: task.taskType,
                priority: task.priority,
                status: task.status,
                dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
                assignedToId: task.assignedToId || '',
            });
        } else {
            setEditingTask(null);
            initialProjectId = projectId || (projects.length > 0 ? projects[0].id : '');
            setFormData({
                title: '',
                description: '',
                projectId: initialProjectId,
                taskType: 'DEVELOPMENT',
                priority: 'MEDIUM',
                status: 'TODO',
                dueDate: '',
                assignedToId: '',
            });
        }

        if (isPMOrAdmin && initialProjectId) {
            fetchTeamMembers(initialProjectId);
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingTask(null);
    };

    const handleSubmit = async () => {
        if (!formData.title || !formData.projectId) {
            alert('Please fill in title and select a project');
            return;
        }
        if (!editingTask && !formData.dueDate) {
            alert('Due date is required');
            return;
        }
        if (!editingTask && !formData.assignedToId) {
            alert('Please assign the task to a team member');
            return;
        }

        try {
            const submitData: Record<string, unknown> = {
                ...formData,
                dueDate: formData.dueDate || null,
                assignedToId: formData.assignedToId || null,
            };

            // Developers can only submit status updates
            if (!isPMOrAdmin && editingTask) {
                await api.put(`/tasks/${editingTask.id}`, { status: formData.status });
            } else if (editingTask) {
                await api.put(`/tasks/${editingTask.id}`, submitData);
            } else {
                await api.post('/tasks', submitData);
            }
            fetchTasks();
            handleCloseDialog();
        } catch (error: unknown) {
            console.error('Error saving task:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error saving task';
            alert(msg);
        }
    };

    const handleConfirmDelete = async () => {
        if (!taskToDelete) return;
        try {
            await api.delete(`/tasks/${taskToDelete.id}`);
            fetchTasks();
        } catch (error: unknown) {
            console.error('Error deleting task:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error deleting task';
            alert(msg);
        } finally {
            setTaskToDelete(null);
        }
    };

    const getTasksByStatus = useCallback(
        (status: string) => tasks.filter((t) => t.status === status),
        [tasks]
    );
    const getProjectName = (pId: string) => projects.find((p) => p.id === pId)?.name || 'Unknown';

    // Drag and Drop handler
    const handleDragEnd = async (result: DropResult) => {
        const { destination, source, draggableId } = result;

        // Dropped outside a column or same position
        if (!destination || (destination.droppableId === source.droppableId && destination.index === source.index)) {
            return;
        }

        const newStatus = destination.droppableId;
        const taskId = draggableId;
        const task = tasks.find((t) => t.id === taskId);

        if (!task) return;

        // Only the assigned team member can drag and update status
        if (task.assignedToId !== user?.id) {
            setSnackbar({ open: true, message: 'Only the assigned team member can update the task status', severity: 'error' });
            return;
        }

        // Optimistic update
        const previousTasks = [...tasks];
        setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
        );

        try {
            await api.put(`/tasks/${taskId}`, { status: newStatus });
            setSnackbar({ open: true, message: `Moved to ${statusLabels[newStatus]}`, severity: 'success' });
        } catch (error: unknown) {
            // Revert on failure
            setTasks(previousTasks);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Failed to update task status';
            setSnackbar({
                open: true,
                message: msg,
                severity: 'error',
            });
        }
    };

    // Developers editing: only show status field
    const isDevEditing = !isPMOrAdmin && editingTask;

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} flexDirection={{ xs: 'column', sm: 'row' }} gap={1.5} mb={3}>
                <Typography
                    variant="h4"
                    fontWeight="bold"
                    color="primary"
                    sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                >
                    Task Board
                </Typography>
                {isPMOrAdmin && (
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => handleOpenDialog()}
                        disabled={projects.length === 0}
                        sx={{ whiteSpace: 'nowrap' }}
                    >
                        New Task
                    </Button>
                )}
            </Box>

            {/* Overdue Tasks Alert Banner */}
            <Collapse in={overdueTaskCount > 0 && showOverdueBanner}>
                <Alert
                    severity="error"
                    variant="filled"
                    icon={<WarningAmberIcon />}
                    action={
                        <IconButton color="inherit" size="small" onClick={() => setShowOverdueBanner(false)}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    }
                    sx={{
                        mb: 3,
                        borderRadius: 2,
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                        '& .MuiAlert-message': { fontWeight: 600 },
                    }}
                >
                    {overdueTaskCount} task{overdueTaskCount !== 1 ? 's are' : ' is'} overdue! Please take immediate action.
                </Alert>
            </Collapse>

            {projects.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <Typography color="text.secondary" variant="h6">
                        {isPMOrAdmin
                            ? 'Please create a project first before creating tasks.'
                            : 'No tasks assigned to you yet.'}
                    </Typography>
                </Paper>
            ) : (
                <DragDropContext onDragEnd={handleDragEnd}>
                    <Box
                        sx={{
                            display: { xs: 'flex', lg: 'grid' },
                            gridTemplateColumns: { lg: 'repeat(4, 1fr)' },
                            gap: 2,
                            minHeight: { md: 'calc(100vh - 250px)' },
                            overflowX: { xs: 'auto', lg: 'visible' },
                            pb: { xs: 2, lg: 0 },
                            scrollSnapType: { xs: 'x mandatory', lg: 'none' },
                            WebkitOverflowScrolling: 'touch',
                        }}
                    >
                        {statusColumns.map((status) => (
                            <Droppable droppableId={status} key={status}>
                                {(provided, snapshot) => (
                                    <Paper
                                        ref={provided.innerRef}
                                        {...provided.droppableProps}
                                        sx={{
                                            p: { xs: 1.5, sm: 2 },
                                            borderTop: `4px solid ${statusColors[status]}`,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            minWidth: { xs: 280, sm: 300, lg: 'auto' },
                                            maxWidth: { xs: '85vw', sm: 'none' },
                                            maxHeight: { xs: 'none', lg: 'calc(100vh - 250px)' },
                                            height: { xs: 'auto', lg: '100%' },
                                            overflow: 'hidden',
                                            transition: 'background-color 0.2s ease',
                                            scrollSnapAlign: { xs: 'start', lg: 'none' },
                                            flexShrink: 0,
                                            bgcolor: snapshot.isDraggingOver
                                                ? theme.palette.mode === 'dark'
                                                    ? 'rgba(59, 130, 246, 0.08)'
                                                    : 'rgba(59, 130, 246, 0.04)'
                                                : 'inherit',
                                        }}
                                    >
                                        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                                            <Typography variant="subtitle1" fontWeight="600">
                                                {statusLabels[status]}
                                            </Typography>
                                            <Chip
                                                label={getTasksByStatus(status).length}
                                                size="small"
                                                sx={{ bgcolor: statusColors[status], color: 'white', fontWeight: 600 }}
                                            />
                                        </Box>
                                        <Box
                                            sx={{
                                                flex: 1,
                                                overflowY: 'auto',
                                                '&::-webkit-scrollbar': { width: 6 },
                                                '&::-webkit-scrollbar-thumb': {
                                                    bgcolor: 'rgba(0,0,0,0.2)',
                                                    borderRadius: 3
                                                },
                                                minHeight: { xs: 200, md: 0 }
                                            }}
                                        >
                                            <Stack spacing={2}>
                                                {getTasksByStatus(status).map((task, index) => (
                                                    <Draggable key={task.id} draggableId={task.id} index={index}>
                                                        {(provided, snapshot) => (
                                                            <Card
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                {...provided.dragHandleProps}
                                                                sx={{
                                                                    transition: 'all 0.2s ease',
                                                                    cursor: 'grab',
                                                                    opacity: snapshot.isDragging ? 0.85 : 1,
                                                                    transform: snapshot.isDragging ? 'rotate(2deg)' : 'none',
                                                                    boxShadow: snapshot.isDragging ? 8 : 1,
                                                                    '&:hover': {
                                                                        transform: snapshot.isDragging ? 'rotate(2deg)' : 'translateY(-2px)',
                                                                        boxShadow: 3,
                                                                    },
                                                                    ...(isTaskOverdue(task) && {
                                                                        borderLeft: '4px solid #ef4444',
                                                                        boxShadow: '0 0 12px rgba(239, 68, 68, 0.25)',
                                                                        animation: 'overdueGlow 2s ease-in-out infinite alternate',
                                                                        '@keyframes overdueGlow': {
                                                                            '0%': { boxShadow: '0 0 8px rgba(239, 68, 68, 0.2)' },
                                                                            '100%': { boxShadow: '0 0 16px rgba(239, 68, 68, 0.4)' },
                                                                        },
                                                                    }),
                                                                }}
                                                            >
                                                                <CardContent sx={{ pb: '8px !important' }}>
                                                                    {/* Overdue indicator */}
                                                                    {isTaskOverdue(task) && task.dueDate && (
                                                                        <Chip
                                                                            icon={<WarningAmberIcon sx={{ fontSize: 14 }} />}
                                                                            label={`OVERDUE by ${getDaysOverdue(task.dueDate)}d`}
                                                                            size="small"
                                                                            sx={{
                                                                                bgcolor: '#ef4444',
                                                                                color: 'white',
                                                                                fontSize: '0.65rem',
                                                                                height: 22,
                                                                                fontWeight: 700,
                                                                                mb: 1,
                                                                                width: '100%',
                                                                                '& .MuiChip-icon': { color: 'white' },
                                                                            }}
                                                                        />
                                                                    )}
                                                                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                                                                        <Typography variant="body2" fontWeight="600" sx={{ flex: 1, pr: 1 }}>
                                                                            {task.title}
                                                                        </Typography>
                                                                        <Chip
                                                                            label={task.priority}
                                                                            size="small"
                                                                            sx={{
                                                                                bgcolor: priorityColors[task.priority],
                                                                                color: 'white',
                                                                                fontSize: '0.65rem',
                                                                                height: 20,
                                                                            }}
                                                                        />
                                                                    </Box>
                                                                    <Typography variant="caption" color="primary" display="block" gutterBottom>
                                                                        {getProjectName(task.projectId)}
                                                                    </Typography>
                                                                    {task.description && (
                                                                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                                                                            {task.description.substring(0, 60)}{task.description.length > 60 && '...'}
                                                                        </Typography>
                                                                    )}
                                                                    <Box display="flex" gap={0.5} flexWrap="wrap" mb={1}>
                                                                        <Chip label={task.taskType} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                                                                    </Box>
                                                                    {/* Due date display */}
                                                                    {task.dueDate && (
                                                                        <Box display="flex" alignItems="center" gap={0.5} mb={1}>
                                                                            <EventBusyIcon sx={{
                                                                                fontSize: 14,
                                                                                color: isTaskOverdue(task) ? '#ef4444' : 'text.secondary'
                                                                            }} />
                                                                            <Typography
                                                                                variant="caption"
                                                                                sx={{
                                                                                    color: isTaskOverdue(task) ? '#ef4444' : 'text.secondary',
                                                                                    fontWeight: isTaskOverdue(task) ? 700 : 400,
                                                                                }}
                                                                            >
                                                                                Due: {formatDueDate(task.dueDate)}
                                                                            </Typography>
                                                                        </Box>
                                                                    )}
                                                                    {task.assignedTo && (
                                                                        <Box display="flex" alignItems="center" gap={0.5} mb={1}>
                                                                            <Avatar
                                                                                src={task.assignedTo.avatarUrl || undefined}
                                                                                sx={{ width: 18, height: 18, fontSize: '0.6rem' }}
                                                                            >
                                                                                {task.assignedTo.firstName[0]}
                                                                            </Avatar>
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                {task.assignedTo.firstName} {task.assignedTo.lastName}
                                                                            </Typography>
                                                                        </Box>
                                                                    )}
                                                                    <Box display="flex" gap={0.5} justifyContent="flex-end" alignItems="center">
                                                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); setTimerTask(task); }} color="info" title="Timer & Time Log">
                                                                            <AccessTimeIcon sx={{ fontSize: 16 }} />
                                                                        </IconButton>
                                                                        <IconButton size="small" onClick={() => handleOpenDialog(task)} color="primary">
                                                                            <EditIcon sx={{ fontSize: 16 }} />
                                                                        </IconButton>
                                                                        {isPMOrAdmin && (
                                                                            <IconButton size="small" onClick={() => setTaskToDelete(task)} color="error">
                                                                                <DeleteIcon sx={{ fontSize: 16 }} />
                                                                            </IconButton>
                                                                        )}
                                                                    </Box>
                                                                </CardContent>
                                                            </Card>
                                                        )}
                                                    </Draggable>
                                                ))}
                                                {provided.placeholder}
                                            </Stack>
                                        </Box>
                                    </Paper>
                                )}
                            </Droppable>
                        ))}
                    </Box>
                </DragDropContext>
            )
            }

            <Dialog
                open={openDialog}
                onClose={handleCloseDialog}
                maxWidth="sm"
                fullWidth
                fullScreen={isMobile}
            >
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    {editingTask ? (isDevEditing ? 'Update Task Status' : 'Edit Task') : 'New Task'}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {/* Developers editing can only change status */}
                        {isDevEditing ? (
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    label="Status"
                                >
                                    <MenuItem value="TODO">To Do</MenuItem>
                                    <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                                    <MenuItem value="IN_REVIEW">In Review</MenuItem>
                                    <MenuItem value="COMPLETED">Completed</MenuItem>
                                </Select>
                            </FormControl>
                        ) : (
                            <>
                                <TextField
                                    label="Task Title"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    fullWidth
                                    required
                                />
                                <TextField
                                    label="Description"
                                    multiline
                                    rows={2}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    fullWidth
                                />
                                <FormControl fullWidth required>
                                    <InputLabel>Project</InputLabel>
                                    <Select
                                        value={formData.projectId}
                                        onChange={(e) => {
                                            const newProjectId = e.target.value;
                                            setFormData({ ...formData, projectId: newProjectId, assignedToId: '' });
                                            if (isPMOrAdmin && newProjectId) {
                                                fetchTeamMembers(newProjectId);
                                            }
                                        }}
                                        label="Project"
                                        disabled={!!projectId}
                                    >
                                        {projects.map((p) => (
                                            <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl fullWidth required>
                                    <InputLabel>Assign To</InputLabel>
                                    <Select
                                        value={formData.assignedToId}
                                        onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                                        label="Assign To"
                                    >
                                        <MenuItem value="">Unassigned</MenuItem>
                                        {teamMembers
                                            .filter(m => !(isProjectManagerRole(userRole) && m.id === user?.id))
                                            .map((m) => (
                                                <MenuItem key={m.id} value={m.id}>
                                                    {m.firstName} {m.lastName} ({getRoleLabel(m.globalRole)})
                                                </MenuItem>
                                            ))}
                                    </Select>
                                </FormControl>
                                <Box display="flex" gap={2}>
                                    <FormControl sx={{ flex: 1 }}>
                                        <InputLabel>Type</InputLabel>
                                        <Select
                                            value={formData.taskType}
                                            onChange={(e) => setFormData({ ...formData, taskType: e.target.value })}
                                            label="Type"
                                        >
                                            <MenuItem value="DEVELOPMENT">Development</MenuItem>
                                            <MenuItem value="DESIGN">Design</MenuItem>
                                            <MenuItem value="TESTING">Testing</MenuItem>
                                            <MenuItem value="DOCUMENTATION">Documentation</MenuItem>
                                            <MenuItem value="REVIEW">Review</MenuItem>
                                        </Select>
                                    </FormControl>
                                    <FormControl sx={{ flex: 1 }}>
                                        <InputLabel>Priority</InputLabel>
                                        <Select
                                            value={formData.priority}
                                            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                            label="Priority"
                                        >
                                            <MenuItem value="LOW">Low</MenuItem>
                                            <MenuItem value="MEDIUM">Medium</MenuItem>
                                            <MenuItem value="HIGH">High</MenuItem>
                                            <MenuItem value="CRITICAL">Critical</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Box>
                                {editingTask && (
                                    <FormControl fullWidth>
                                        <InputLabel>Status</InputLabel>
                                        <Select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            label="Status"
                                            disabled={editingTask.assignedToId !== user?.id}
                                        >
                                            <MenuItem value="TODO">To Do</MenuItem>
                                            <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                                            <MenuItem value="IN_REVIEW">In Review</MenuItem>
                                            <MenuItem value="COMPLETED">Completed</MenuItem>
                                        </Select>
                                    </FormControl>
                                )}
                                <TextField
                                    label="Due Date"
                                    type="date"
                                    value={formData.dueDate}
                                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                    fullWidth
                                    required={!editingTask}
                                />
                            </>
                        )}

                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained">
                        {editingTask ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={3000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={() => setSnackbar({ ...snackbar, open: false })}
                    severity={snackbar.severity}
                    variant="filled"
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>

            <ConfirmDialog
                open={!!taskToDelete}
                title="Delete Task"
                content={`Are you sure you want to delete the task "${taskToDelete?.title}"? This action cannot be undone.`}
                confirmText="Delete Task"
                isDangerous
                onConfirm={handleConfirmDelete}
                onClose={() => setTaskToDelete(null)}
            />

            {/* Timer & Time Log Dialog */}
            <Dialog
                open={!!timerTask}
                onClose={() => setTimerTask(null)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{ bgcolor: isDark ? '#152a46' : '#0288d1', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AccessTimeIcon />
                    Timer & Time Log — {timerTask?.title}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    {timerTask && (
                        <WorkTimerPanel taskId={timerTask.id} assignedToId={timerTask.assignedToId} />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setTimerTask(null)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box >
    );
};

export default Tasks;
