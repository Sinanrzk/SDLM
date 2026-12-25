import React, { useEffect, useState, useCallback } from 'react';
import { Outlet, useParams, useNavigate, useLocation } from 'react-router-dom';
import {
    Box, Typography, Tabs, Tab, Chip, Skeleton, IconButton, useTheme,
    LinearProgress, Paper, Badge
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import BugReportIcon from '@mui/icons-material/BugReport';
import HistoryIcon from '@mui/icons-material/History';
import BarChartIcon from '@mui/icons-material/BarChart';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChatIcon from '@mui/icons-material/Chat';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import { isManagementRole } from '../../constants/roles';

interface ProjectInfo {
    id: string;
    name: string;
    projectCode: string;
    status: string;
    priority: string;
    progressPercent: number;
}

const statusColors: Record<string, string> = {
    PLANNING: '#667eea',
    ACTIVE: '#11998e',
    ON_HOLD: '#d53a4fff',
    COMPLETED: '#4facfe',
    CANCELLED: '#423a3aff',
};

const tabConfig = [
    { label: 'Dashboard', icon: <DashboardIcon />, path: '' },
    { label: 'Tasks', icon: <AssignmentIcon />, path: 'tasks' },
    { label: 'Bugs', icon: <BugReportIcon />, path: 'bugs' },
    { label: 'Members', icon: <GroupIcon />, path: 'members' },
    { label: 'Activity', icon: <HistoryIcon />, path: 'activity', pmOnly: true },
    { label: 'Analytics', icon: <BarChartIcon />, path: 'analytics', pmOnly: true },
    { label: 'Discussion', icon: <ChatIcon />, path: 'discussion' },
];

const ProjectLayout: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const [project, setProject] = useState<ProjectInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [unreadChatCount, setUnreadChatCount] = useState(0);

    const { user } = useSelector((state: RootState) => state.auth);
    const isPMOrAdmin = isManagementRole(user?.globalRole);

    // Filter tabs based on role
    const visibleTabs = tabConfig.filter(tab => !tab.pmOnly || isPMOrAdmin);

    const fetchProject = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get(`/projects/${projectId}`);
            setProject(response.data);
        } catch (error) {
            console.error('Error fetching project:', error);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    const fetchUnreadChat = useCallback(async () => {
        try {
            // Check general chat unread messages for this project
            const response = await api.get(`/chat/${projectId}/unread`);
            setUnreadChatCount(response.data.count || 0);
        } catch {
            // Ignore if endpoint not explicitly defined yet
        }
    }, [projectId]);

    useEffect(() => {
        if (projectId) {
            fetchProject();
            fetchUnreadChat();
        }
    }, [projectId, fetchProject, fetchUnreadChat]);

    // Determine active tab from URL using visibleTabs
    const getActiveTab = (): number => {
        const pathAfterProject = location.pathname.split(`/projects/${projectId}`)[1] || '';
        const cleanPath = pathAfterProject.replace(/^\//, '');
        const tabIndex = visibleTabs.findIndex(t => t.path === cleanPath);
        return tabIndex >= 0 ? tabIndex : 0;
    };

    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        const tab = visibleTabs[newValue];
        const basePath = `/projects/${projectId}`;
        navigate(tab.path ? `${basePath}/${tab.path}` : basePath);
    };

    if (loading) {
        return (
            <Box>
                <Skeleton variant="rectangular" height={64} sx={{ borderRadius: 2, mb: 2 }} />
                <Skeleton variant="rectangular" height={48} sx={{ borderRadius: 1, mb: 3 }} />
                <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />
            </Box>
        );
    }

    if (!project) {
        return (
            <Box textAlign="center" py={8}>
                <Typography variant="h5" color="text.secondary">
                    Project not found
                </Typography>
                <IconButton onClick={() => navigate('/projects')} sx={{ mt: 2 }}>
                    <ArrowBackIcon />
                </IconButton>
            </Box>
        );
    }

    return (
        <Box>
            {/* Project Header */}
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 2, md: 3 },
                    mb: 0,
                    borderRadius: '12px 12px 0 0',
                    background: isDark
                        ? 'linear-gradient(135deg, rgba(15,33,55,0.95) 0%, rgba(21,42,70,0.95) 100%)'
                        : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                    border: isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0',
                    borderBottom: 'none',
                }}
            >
                <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
                    <IconButton
                        onClick={() => navigate('/projects')}
                        size="small"
                        sx={{
                            bgcolor: isDark ? 'rgba(59,130,246,0.15)' : 'rgba(30,64,175,0.08)',
                            '&:hover': {
                                bgcolor: isDark ? 'rgba(59,130,246,0.25)' : 'rgba(30,64,175,0.15)',
                            },
                        }}
                    >
                        <ArrowBackIcon fontSize="small" />
                    </IconButton>
                    <Box flex={1}>
                        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
                            <Typography
                                variant="h5"
                                fontWeight={700}
                                sx={{
                                    background: isDark
                                        ? 'linear-gradient(135deg, #e2e8f0, #94a3b8)'
                                        : 'linear-gradient(135deg, #1e293b, #475569)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                }}
                            >
                                {project.name}
                            </Typography>
                            <Chip
                                label={project.projectCode}
                                size="small"
                                variant="outlined"
                                sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                            />
                            <Chip
                                label={project.status.replace('_', ' ')}
                                size="small"
                                sx={{
                                    bgcolor: statusColors[project.status] || '#667eea',
                                    color: 'white',
                                    fontWeight: 600,
                                    fontSize: '0.7rem',
                                }}
                            />
                        </Box>
                        <Box display="flex" alignItems="center" gap={1.5} mt={1}>
                            <Typography variant="caption" color="text.secondary">
                                Progress
                            </Typography>
                            <LinearProgress
                                variant="determinate"
                                value={project.progressPercent}
                                sx={{
                                    width: { xs: 80, sm: 120 },
                                    height: 6,
                                    borderRadius: 3,
                                    bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 3,
                                        background: project.progressPercent >= 75
                                            ? '#22c55e'
                                            : project.progressPercent >= 40
                                                ? '#3b82f6'
                                                : '#f59e0b',
                                    },
                                }}
                            />
                            <Typography variant="caption" fontWeight={600}>
                                {project.progressPercent}%
                            </Typography>
                        </Box>
                    </Box>
                </Box>
            </Paper>

            {/* Tab Navigation */}
            <Paper
                elevation={0}
                sx={{
                    borderRadius: '0 0 12px 12px',
                    mb: 3,
                    background: isDark
                        ? 'rgba(15,33,55,0.7)'
                        : '#fff',
                    border: isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0',
                    borderTop: 'none',
                    overflow: 'hidden',
                }}
            >
                <Tabs
                    value={getActiveTab()}
                    onChange={handleTabChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{
                        minHeight: 48,
                        '& .MuiTab-root': {
                            minHeight: 48,
                            textTransform: 'none',
                            fontWeight: 600,
                            fontSize: { xs: '0.75rem', sm: '0.85rem' },
                            gap: 0.5,
                            px: { xs: 1.5, sm: 2 },
                            transition: 'all 0.2s ease',
                            '&:hover': {
                                bgcolor: isDark
                                    ? 'rgba(59,130,246,0.08)'
                                    : 'rgba(30,64,175,0.04)',
                            },
                        },
                        '& .Mui-selected': {
                            color: isDark ? '#60a5fa !important' : '#2563eb !important',
                        },
                        '& .MuiTabs-indicator': {
                            height: 3,
                            borderRadius: '3px 3px 0 0',
                            background: isDark
                                ? 'linear-gradient(90deg, #3b82f6, #60a5fa)'
                                : 'linear-gradient(90deg, #1e40af, #3b82f6)',
                        },
                    }}
                >
                    {visibleTabs.map((tab) => (
                        <Tab
                            key={tab.path}
                            icon={
                                tab.path === 'discussion' && unreadChatCount > 0 ? (
                                    <Badge badgeContent={unreadChatCount} color="error">
                                        {tab.icon}
                                    </Badge>
                                ) : (
                                    tab.icon
                                )
                            }
                            label={tab.label}
                            iconPosition="start"
                        />
                    ))}
                </Tabs>
            </Paper>

            {/* Page Content */}
            <Outlet context={{ project, refreshProject: fetchProject }} />
        </Box>
    );
};

export default ProjectLayout;
