import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Paper, List, ListItem, ListItemText, ListItemIcon,
    Button, Chip, CircularProgress, Divider, IconButton
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import UpdateIcon from '@mui/icons-material/Update';
import InfoIcon from '@mui/icons-material/Info';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CircleIcon from '@mui/icons-material/Circle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VideocamIcon from '@mui/icons-material/Videocam';
import api from '../services/api';
import { formatDateTime } from '../utils/formatDate';
import { useNavigate } from 'react-router-dom';

interface Notification {
    id: string;
    type: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
    referenceType?: string | null;
    referenceId?: string | null;
    projectId?: string | null;
}

const typeIcons: Record<string, React.ReactNode> = {
    TASK_ASSIGNED: <AssignmentIcon color="primary" />,
    BUG_ASSIGNED: <BugReportIcon color="error" />,
    STATUS_UPDATE: <UpdateIcon color="info" />,
    BUG_REPORTED: <BugReportIcon sx={{ color: '#f59e0b' }} />,
    PROJECT_UPDATE: <InfoIcon color="primary" />,

    DEADLINE_REMINDER: <InfoIcon sx={{ color: '#ef4444' }} />,
    TASK_OVERDUE: <WarningAmberIcon sx={{ color: '#ef4444' }} />,
    MEETING_SCHEDULED: <VideocamIcon sx={{ color: '#8b5cf6' }} />,
};

const Notifications: React.FC = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const response = await api.get('/notifications');
            setNotifications(response.data.notifications);
            setUnreadCount(response.data.unreadCount);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id: string) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications(prev =>
                prev.map(n => n.id === id ? { ...n, isRead: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.put('/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const handleNotificationClick = (notification: Notification) => {
        // Mark as read if unread
        if (!notification.isRead) {
            markAsRead(notification.id);
        }

        // Navigate based on reference type
        if (notification.projectId) {
            if (notification.referenceType === 'TASK') {
                navigate(`/projects/${notification.projectId}/tasks`);
            } else if (notification.referenceType === 'BUG') {
                navigate(`/projects/${notification.projectId}/bugs`);
            } else if (notification.referenceType === 'PROJECT') {
                navigate(`/projects/${notification.projectId}`);
            }
        }
        // Meeting notifications navigate to meetings page
        if (notification.referenceType === 'MEETING') {
            navigate('/meetings');
        }
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Box display="flex" alignItems="center" gap={1}>
                    <NotificationsIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="primary" />
                    <Typography
                        variant="h4"
                        fontWeight="bold"
                        color="primary"
                        sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                    >
                        Notifications
                    </Typography>
                    {unreadCount > 0 && (
                        <Chip
                            label={`${unreadCount} unread`}
                            size="small"
                            color="error"
                            sx={{ fontWeight: 600 }}
                        />
                    )}
                </Box>
                {unreadCount > 0 && (
                    <Button
                        variant="outlined"
                        startIcon={<DoneAllIcon />}
                        onClick={markAllAsRead}
                        size="small"
                    >
                        Mark All Read
                    </Button>
                )}
            </Box>

            {loading ? (
                <Box display="flex" justifyContent="center" py={6}>
                    <CircularProgress />
                </Box>
            ) : notifications.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <NotificationsIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                    <Typography color="text.secondary">
                        No notifications yet.
                    </Typography>
                </Paper>
            ) : (
                <Paper>
                    <List disablePadding>
                        {notifications.map((notification, index) => (
                            <React.Fragment key={notification.id}>
                                <ListItem
                                    sx={{
                                        bgcolor: notification.isRead ? 'transparent' : 'action.hover',
                                        cursor: 'pointer',
                                        transition: 'background-color 0.2s',
                                        '&:hover': {
                                            bgcolor: 'action.selected',
                                        },
                                        py: 2,
                                    }}
                                    onClick={() => handleNotificationClick(notification)}
                                    secondaryAction={
                                        !notification.isRead ? (
                                            <IconButton size="small" onClick={(e) => { e.stopPropagation(); markAsRead(notification.id); }}>
                                                <CircleIcon sx={{ fontSize: 10, color: 'primary.main' }} />
                                            </IconButton>
                                        ) : null
                                    }
                                >
                                    <ListItemIcon>
                                        {typeIcons[notification.type] || <InfoIcon />}
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={
                                            <Typography
                                                variant="body2"
                                                fontWeight={notification.isRead ? 400 : 600}
                                            >
                                                {notification.title}
                                            </Typography>
                                        }
                                        secondary={
                                            <Box>
                                                <Typography variant="caption" color="text.secondary" display="block">
                                                    {notification.message}
                                                </Typography>
                                                <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5 }}>
                                                    {formatDateTime(notification.createdAt)}
                                                </Typography>
                                            </Box>
                                        }
                                    />
                                </ListItem>
                                {index < notifications.length - 1 && <Divider />}
                            </React.Fragment>
                        ))}
                    </List>
                </Paper>
            )}
        </Box>
    );
};

export default Notifications;
