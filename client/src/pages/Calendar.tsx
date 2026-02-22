import React, { useEffect, useState, useMemo } from 'react';
import {
    Box, Typography, Paper, Dialog, DialogTitle, DialogContent,
    List, ListItem, ListItemText, Chip, Snackbar, Alert
} from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import type { EventInput, EventClickArg, EventDropArg } from '@fullcalendar/core';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

interface Task {
    id: string;
    title: string;
    status: string;
    priority: string;
    taskType: string;
    dueDate: string | null;
    projectId: string;
    assignedTo?: { firstName: string; lastName: string } | null;
}

interface Project {
    id: string;
    name: string;
}

const statusColors: Record<string, string> = {
    TODO: '#667eea',
    IN_PROGRESS: '#f5576c',
    IN_REVIEW: '#4facfe',
    COMPLETED: '#11998e',
    BLOCKED: '#ef4444',
};

const priorityColors: Record<string, string> = {
    LOW: '#11998e',
    MEDIUM: '#3b82f6',
    HIGH: '#f59e0b',
    CRITICAL: '#ef4444',
};

const Calendar: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [openDateDialog, setOpenDateDialog] = useState(false);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
        open: false, message: '', severity: 'success',
    });

    const user = useSelector((state: RootState) => state.auth.user);
    const userRole = user?.globalRole || '';
    const isPMOrAdmin = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

    useEffect(() => {
        fetchTasks();
        fetchProjects();
    }, []);

    const fetchTasks = async () => {
        try {
            const response = await api.get('/tasks');
            setTasks(response.data);
        } catch (error) {
            console.error('Error fetching tasks:', error);
        }
    };

    const fetchProjects = async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    };

    const getProjectName = (projectId: string) =>
        projects.find((p) => p.id === projectId)?.name || '';

    // Map tasks to FullCalendar events
    const events: EventInput[] = useMemo(() =>
        tasks
            .filter((t) => t.dueDate)
            .map((t) => ({
                id: t.id,
                title: t.title,
                date: t.dueDate!.split('T')[0],
                backgroundColor: statusColors[t.status] || '#64748b',
                borderColor: 'transparent',
                extendedProps: {
                    status: t.status,
                    priority: t.priority,
                    taskType: t.taskType,
                    projectId: t.projectId,
                    assignedTo: t.assignedTo,
                },
            })),
        [tasks]
    );

    // Handle clicking on a date
    const handleDateClick = (info: { dateStr: string }) => {
        setSelectedDate(info.dateStr);
        setOpenDateDialog(true);
    };

    // Handle clicking on an event
    const handleEventClick = (info: EventClickArg) => {
        const task = tasks.find((t) => t.id === info.event.id);
        if (task) {
            setSelectedDate(task.dueDate ? task.dueDate.split('T')[0] : null);
            setOpenDateDialog(true);
        }
    };

    // Handle drag-and-drop to reschedule (PM only)
    const handleEventDrop = async (info: EventDropArg) => {
        if (!isPMOrAdmin) {
            info.revert();
            setSnackbar({ open: true, message: 'Only PMs and Admins can reschedule tasks', severity: 'error' });
            return;
        }

        const taskId = info.event.id;
        const newDate = info.event.startStr;

        try {
            await api.put(`/tasks/${taskId}`, { dueDate: newDate });
            setTasks((prev) =>
                prev.map((t) => (t.id === taskId ? { ...t, dueDate: newDate } : t))
            );
            setSnackbar({ open: true, message: 'Task rescheduled', severity: 'success' });
        } catch (error: any) {
            info.revert();
            setSnackbar({ open: true, message: error.response?.data?.message || 'Failed to reschedule', severity: 'error' });
        }
    };

    const tasksOnDate = selectedDate
        ? tasks.filter((t) => t.dueDate && t.dueDate.split('T')[0] === selectedDate)
        : [];

    return (
        <Box>
            <Box display="flex" alignItems="center" gap={1} mb={3}>
                <CalendarMonthIcon color="primary" />
                <Typography variant="h4" fontWeight="bold" color="primary" sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
                    Calendar
                </Typography>
            </Box>

            <Paper sx={{ p: 2 }}>
                <Box sx={{
                    '& .fc': {
                        fontFamily: 'inherit',
                    },
                    '& .fc-toolbar-title': {
                        fontSize: '1.2rem !important',
                        fontWeight: 600,
                    },
                    '& .fc-button': {
                        bgcolor: '#2563eb !important',
                        borderColor: '#2563eb !important',
                        fontSize: '0.8rem !important',
                        textTransform: 'capitalize !important' as any,
                    },
                    '& .fc-button:hover': {
                        bgcolor: '#1d4ed8 !important',
                    },
                    '& .fc-button-active': {
                        bgcolor: '#1e40af !important',
                    },
                    '& .fc-daygrid-event': {
                        borderRadius: '4px !important',
                        padding: '2px 4px !important',
                        fontSize: '0.75rem !important',
                        cursor: 'pointer',
                    },
                    '& .fc-day-today': {
                        bgcolor: 'rgba(59, 130, 246, 0.06) !important',
                    },
                    '& .fc-daygrid-day:hover': {
                        bgcolor: 'rgba(59, 130, 246, 0.03)',
                    },
                    '& .fc th': {
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        padding: '8px',
                    },
                }}>
                    <FullCalendar
                        plugins={[dayGridPlugin, interactionPlugin]}
                        initialView="dayGridMonth"
                        events={events}
                        editable={isPMOrAdmin}
                        droppable={isPMOrAdmin}
                        dateClick={handleDateClick}
                        eventClick={handleEventClick}
                        eventDrop={handleEventDrop}
                        headerToolbar={{
                            left: 'prev,next today',
                            center: 'title',
                            right: 'dayGridMonth,dayGridWeek',
                        }}
                        height="auto"
                        dayMaxEvents={3}
                    />
                </Box>
            </Paper>

            {/* Date Tasks Dialog */}
            <Dialog open={openDateDialog} onClose={() => setOpenDateDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Tasks due on {selectedDate}
                </DialogTitle>
                <DialogContent>
                    {tasksOnDate.length === 0 ? (
                        <Typography color="text.secondary" sx={{ py: 2 }}>
                            No tasks due on this date.
                        </Typography>
                    ) : (
                        <List>
                            {tasksOnDate.map((task) => (
                                <ListItem
                                    key={task.id}
                                    divider
                                    secondaryAction={
                                        <Box display="flex" gap={0.5}>
                                            <Chip
                                                label={task.priority}
                                                size="small"
                                                sx={{ bgcolor: priorityColors[task.priority], color: 'white', fontSize: '0.65rem', height: 20 }}
                                            />
                                            <Chip
                                                label={task.status.replace('_', ' ')}
                                                size="small"
                                                sx={{ bgcolor: statusColors[task.status], color: 'white', fontSize: '0.65rem', height: 20 }}
                                            />
                                        </Box>
                                    }
                                >
                                    <ListItemText
                                        primary={task.title}
                                        secondary={`${getProjectName(task.projectId)} ${task.assignedTo ? `• ${task.assignedTo.firstName} ${task.assignedTo.lastName}` : ''}`}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    )}
                </DialogContent>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={3000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} variant="filled">
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default Calendar;
