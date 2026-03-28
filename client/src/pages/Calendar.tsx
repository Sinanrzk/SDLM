import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
    Box, Typography, Paper, Dialog, DialogTitle, DialogContent,
    List, ListItem, ListItemText, Chip, Snackbar, Alert, useTheme
} from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import type { EventInput, EventClickArg, EventDropArg } from '@fullcalendar/core';
import api from '../services/api';
import { formatDate } from '../utils/formatDate';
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
    project?: { id: string; name: string } | null;
}

interface Project {
    id: string;
    name: string;
    endDate: string | null;
    status: string;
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

    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const user = useSelector((state: RootState) => state.auth.user);
    const userRole = user?.globalRole || '';
    const isPMOrAdmin = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

    const fetchTasks = useCallback(async () => {
        try {
            const response = await api.get('/tasks');
            setTasks(response.data);
        } catch (error) {
            console.error('Error fetching tasks:', error);
        }
    }, []);

    const fetchProjects = useCallback(async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchTasks();
        fetchProjects();
    }, [fetchTasks, fetchProjects]);

    const getProjectName = (projectId: string) =>
        projects.find((p) => p.id === projectId)?.name || '';

    // Build calendar events: tasks with due dates + project end dates
    const events: EventInput[] = useMemo(() => {
        // Task events — show tasks assigned to the current user
        const taskEvents: EventInput[] = tasks
            .filter((t) => t.dueDate)
            .map((t) => {
                const assigneeName = t.assignedTo
                    ? `${t.assignedTo.firstName} ${t.assignedTo.lastName}`
                    : null;
                const eventTitle = isPMOrAdmin && assigneeName
                    ? `📋 ${t.title} (→ ${assigneeName})`
                    : `📋 ${t.title}`;
                return {
                    id: `task-${t.id}`,
                    title: eventTitle,
                    date: t.dueDate!.split('T')[0],
                    backgroundColor: statusColors[t.status] || '#64748b',
                    borderColor: 'transparent',
                    textColor: '#ffffff',
                    extendedProps: {
                        type: 'task',
                        status: t.status,
                        priority: t.priority,
                        taskType: t.taskType,
                        projectId: t.projectId,
                        assignedTo: t.assignedTo,
                    },
                };
            });

        // Project deadline events — visible to ALL team members
        const projectEvents: EventInput[] = projects
            .filter((p) => p.endDate && p.status !== 'COMPLETED')
            .map((p) => ({
                id: `project-${p.id}`,
                title: `🏁 ${p.name} (Due)`,
                date: p.endDate!.split('T')[0],
                backgroundColor: isDark ? '#7c3aed' : '#6d28d9',
                borderColor: 'transparent',
                textColor: '#ffffff',
                extendedProps: {
                    type: 'project',
                    projectName: p.name,
                    status: p.status,
                },
            }));

        return [...taskEvents, ...projectEvents];
    }, [tasks, projects, isDark, isPMOrAdmin]);

    // Handle clicking on a date
    const handleDateClick = (info: { dateStr: string }) => {
        setSelectedDate(info.dateStr);
        setOpenDateDialog(true);
    };

    // Handle clicking on an event
    const handleEventClick = (info: EventClickArg) => {
        const dateStr = info.event.startStr;
        setSelectedDate(dateStr);
        setOpenDateDialog(true);
    };

    // Handle drag-and-drop to reschedule (PM only) — only for tasks, not projects
    const handleEventDrop = async (info: EventDropArg) => {
        const eventType = info.event.extendedProps.type;

        if (eventType === 'project') {
            info.revert();
            setSnackbar({ open: true, message: 'Project deadlines cannot be rescheduled via drag', severity: 'error' });
            return;
        }

        if (!isPMOrAdmin) {
            info.revert();
            setSnackbar({ open: true, message: 'Only PMs and Admins can reschedule tasks', severity: 'error' });
            return;
        }

        const taskId = info.event.id.replace('task-', '');
        const newDate = info.event.startStr;

        try {
            await api.put(`/tasks/${taskId}`, { dueDate: newDate });
            setTasks((prev) =>
                prev.map((t) => (t.id === taskId ? { ...t, dueDate: newDate } : t))
            );
            setSnackbar({ open: true, message: 'Task rescheduled', severity: 'success' });
        } catch (error: unknown) {
            info.revert();
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Failed to reschedule';
            setSnackbar({ open: true, message: msg, severity: 'error' });
        }
    };

    // All items on the selected date (tasks + projects)
    const tasksOnDate = selectedDate
        ? tasks.filter((t) => t.dueDate && t.dueDate.split('T')[0] === selectedDate)
        : [];

    const projectsOnDate = selectedDate
        ? projects.filter((p) => p.endDate && p.endDate.split('T')[0] === selectedDate)
        : [];

    return (
        <Box>
            <Box display="flex" alignItems="center" gap={1} mb={3}>
                <CalendarMonthIcon color="primary" />
                <Typography variant="h4" fontWeight="bold" color="primary" sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
                    Calendar
                </Typography>
            </Box>

            <Paper sx={{
                p: { xs: 1, sm: 2 },
                bgcolor: isDark ? '#0f2137' : '#ffffff',
                border: isDark ? '1px solid rgba(59, 130, 246, 0.15)' : '1px solid #e2e8f0',
                boxShadow: isDark ? 'none' : undefined,
                overflow: 'hidden',
            }}>
                <Box sx={{
                    '& .fc': {
                        fontFamily: 'inherit',
                    },
                    '& .fc-toolbar-title': {
                        fontSize: '1.2rem !important',
                        fontWeight: 600,
                        color: isDark ? '#e2e8f0 !important' : 'inherit',
                    },
                    '& .fc-button': {
                        bgcolor: '#2563eb !important',
                        borderColor: '#2563eb !important',
                        color: '#fff !important',
                        fontSize: '0.8rem !important',
                        textTransform: 'capitalize !important' as const,
                    },
                    '& .fc-button:hover': {
                        bgcolor: '#1d4ed8 !important',
                    },
                    '& .fc-button-active': {
                        bgcolor: '#1e40af !important',
                    },
                    '& .fc-daygrid-event': {
                        borderRadius: '4px !important',
                        padding: '2px 6px !important',
                        fontSize: '0.75rem !important',
                        cursor: 'pointer',
                    },
                    '& .fc-day-today': {
                        bgcolor: isDark
                            ? 'rgba(59, 130, 246, 0.12) !important'
                            : 'rgba(59, 130, 246, 0.06) !important',
                    },
                    '& .fc-daygrid-day:hover': {
                        bgcolor: isDark
                            ? 'rgba(59, 130, 246, 0.08)'
                            : 'rgba(59, 130, 246, 0.03)',
                    },
                    // Dark mode: day numbers, day headers, text
                    '& .fc th': {
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        padding: '8px',
                        color: isDark ? '#e2e8f0 !important' : 'inherit',
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.15) !important' : undefined,
                        bgcolor: isDark ? '#152a46 !important' : undefined,
                    },
                    '& .fc td': {
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.12) !important' : undefined,
                    },
                    '& .fc-daygrid-day-number': {
                        color: isDark ? '#94a3b8 !important' : 'inherit',
                    },
                    '& .fc-col-header-cell-cushion': {
                        color: isDark ? '#e2e8f0 !important' : 'inherit',
                    },
                    '& .fc-daygrid-day-frame': {
                        minHeight: { xs: '50px', sm: '80px' },
                    },
                    '& .fc-daygrid-day': {
                        bgcolor: isDark ? '#0a1628 !important' : '#ffffff !important',
                    },
                    '& .fc-day-other .fc-daygrid-day-frame': {
                        bgcolor: isDark ? 'rgba(15, 33, 55, 0.4)' : 'rgba(241, 245, 249, 0.8)',
                    },
                    // More events link
                    '& .fc-daygrid-more-link': {
                        color: isDark ? '#60a5fa !important' : '#2563eb !important',
                        fontWeight: 600,
                    },
                    // Scrollbar on dark
                    '& .fc-scrollgrid': {
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.15) !important' : undefined,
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

            {/* Date Detail Dialog */}
            <Dialog open={openDateDialog} onClose={() => setOpenDateDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{
                    bgcolor: isDark ? '#152a46' : 'primary.main',
                    color: 'white',
                    borderBottom: isDark ? '1px solid rgba(59, 130, 246, 0.2)' : 'none',
                }}>
                    Events on {formatDate(selectedDate)}
                </DialogTitle>
                <DialogContent sx={{ bgcolor: isDark ? '#0a1628' : undefined }}>
                    {/* Project deadlines on this date */}
                    {projectsOnDate.length > 0 && (
                        <Box sx={{ mt: 2, mb: 1 }}>
                            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 600 }}>
                                🏁 Project Deadlines
                            </Typography>
                            <List dense>
                                {projectsOnDate.map((project) => (
                                    <ListItem key={project.id} divider>
                                        <ListItemText
                                            primary={project.name}
                                            secondary={`Status: ${project.status.replace('_', ' ')}`}
                                            primaryTypographyProps={{ color: isDark ? '#e2e8f0' : undefined }}
                                            secondaryTypographyProps={{ color: isDark ? '#94a3b8' : undefined }}
                                        />
                                        <Chip
                                            label="Project Due"
                                            size="small"
                                            sx={{ bgcolor: '#7c3aed', color: 'white', fontSize: '0.65rem', height: 20 }}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </Box>
                    )}

                    {/* Tasks on this date */}
                    {tasksOnDate.length > 0 && (
                        <Box sx={{ mt: 2, mb: 1 }}>
                            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 600 }}>
                                📋 Tasks Due
                            </Typography>
                            <List dense>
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
                                            primaryTypographyProps={{ color: isDark ? '#e2e8f0' : undefined }}
                                            secondaryTypographyProps={{ color: isDark ? '#94a3b8' : undefined }}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </Box>
                    )}

                    {tasksOnDate.length === 0 && projectsOnDate.length === 0 && (
                        <Typography color="text.secondary" sx={{ py: 2 }}>
                            No events on this date.
                        </Typography>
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
