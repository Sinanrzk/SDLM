import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
    Box, Typography, Paper, Card, CardContent, Grid, Chip,
    Skeleton, useTheme, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, alpha, Link, Fade,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import GroupIcon from '@mui/icons-material/Group';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import GitHubIcon from '@mui/icons-material/GitHub';
import api from '../services/api';
import GitHubSettings from '../components/project/GitHubSettings';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { isAdmin, isProjectManagerRole } from '../constants/roles';

interface TaskSummary {
    status: string;
    _count: { id: number };
}

interface RecentTask {
    id: string;
    title: string;
    status: string;
    priority: string;
    taskType: string;
    assignedTo?: { firstName: string; lastName: string } | null;
}

interface RecentBug {
    id: string;
    title: string;
    severity: string;
    status: string;
    assignedTo?: { firstName: string; lastName: string } | null;
}

interface MemberInfo {
    id: string;
    userId?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    globalRole?: string;
    projectRole?: string;
    role?: string;
    user?: { id: string; firstName: string; lastName: string };
}

interface LinkedAction {
    action: string;
    entityType: string;
    entityId: string;
}

interface CommitData {
    id: string;
    hash: string;
    message: string;
    authorName: string;
    authorEmail?: string;
    url: string;
    timestamp: string;
    linkedActions: LinkedAction[];
}

const TASK_STATUS_COLORS: Record<string, string> = {
    TODO: '#64748b',
    IN_PROGRESS: '#3b82f6',
    IN_REVIEW: '#8b5cf6',
    COMPLETED: '#22c55e',
};

const TASK_STATUS_LABELS: Record<string, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    IN_REVIEW: 'In Review',
    COMPLETED: 'Completed',
};

const SEVERITY_COLORS: Record<string, string> = {
    LOW: '#22c55e',
    MEDIUM: '#f59e0b',
    HIGH: '#ef4444',
    CRITICAL: '#dc2626',
};

const BUG_STATUS_COLORS: Record<string, string> = {
    OPEN: '#ef4444',
    IN_PROGRESS: '#f59e0b',
    RESOLVED: '#22c55e',
    VERIFIED: '#3b82f6',
    CLOSED: '#64748b',
};

const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
};

const PRIORITY_COLORS: Record<string, string> = {
    LOW: '#22c55e',
    MEDIUM: '#3b82f6',
    HIGH: '#f59e0b',
    CRITICAL: '#ef4444',
};

const ProjectDashboard: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const currentUser = useSelector((state: RootState) => state.auth.user);

    const [loading, setLoading] = useState(true);
    const [taskSummary, setTaskSummary] = useState<TaskSummary[]>([]);
    const [recentTasks, setRecentTasks] = useState<RecentTask[]>([]);
    const [recentBugs, setRecentBugs] = useState<RecentBug[]>([]);
    const [members, setMembers] = useState<MemberInfo[]>([]);
    const [recentCommits, setRecentCommits] = useState<CommitData[]>([]);
    const [totalTasks, setTotalTasks] = useState(0);

    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            const [tasksRes, bugsRes, membersRes, commitsRes] = await Promise.all([
                api.get(`/tasks?projectId=${projectId}`),
                api.get(`/bugs?projectId=${projectId}`),
                api.get(`/users/project/${projectId}/members`).catch(() => ({ data: [] })),
                api.get(`/commits?projectId=${projectId}`).catch(() => ({ data: [] })),
            ]);

            const tasks: RecentTask[] = tasksRes.data;
            const bugs: RecentBug[] = bugsRes.data;

            // Compute task summary by status
            const statusCounts: Record<string, number> = {};
            tasks.forEach((t) => {
                statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
            });
            setTaskSummary(
                Object.entries(statusCounts).map(([status, count]) => ({
                    status,
                    _count: { id: count },
                }))
            );
            setTotalTasks(tasks.length);
            setRecentTasks(tasks.slice(0, 8));

            setRecentBugs(bugs.slice(0, 8));

            setMembers(membersRes.data);
            if (commitsRes.data && Array.isArray(commitsRes.data)) {
                setRecentCommits(commitsRes.data);
            }
        } catch (error) {
            console.error('Error fetching project dashboard:', error);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        if (projectId) {
            fetchDashboardData();
        }
    }, [projectId, fetchDashboardData]);

    const completedTasks = taskSummary.find(s => s.status === 'COMPLETED')?._count.id || 0;
    const openBugs = recentBugs.filter(b => b.status === 'OPEN' || b.status === 'IN_PROGRESS').length;

    const currentMember = members.find(m => m.userId === currentUser?.id || m.user?.id === currentUser?.id || m.id === currentUser?.id);
    const isManager = isAdmin(currentUser?.globalRole) || isProjectManagerRole(currentMember?.role) || isProjectManagerRole(currentMember?.projectRole);

    const cardSx = {
        borderRadius: 3,
        background: isDark
            ? 'linear-gradient(135deg, rgba(15,33,55,0.9), rgba(21,42,70,0.9))'
            : '#fff',
        border: isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0',
        boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 1px 8px rgba(0,0,0,0.06)',
        transition: 'all 0.3s ease',
        '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.4)' : '0 4px 16px rgba(0,0,0,0.1)',
        },
    };

    if (loading) {
        return (
            <Box>
                <Box display="flex" gap={3} flexWrap="wrap" mb={3}>
                    {[1, 2, 3, 4].map(i => (
                        <Box key={i} sx={{ flex: '1 1 200px', minWidth: 180 }}>
                            <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 2 }} />
                        </Box>
                    ))}
                </Box>
                <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />
            </Box>
        );
    }

    const summaryCards = [
        {
            label: 'Total Tasks',
            value: totalTasks,
            icon: <AssignmentIcon sx={{ fontSize: 32 }} />,
            color: '#3b82f6',
            gradient: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
        },
        {
            label: 'Completed',
            value: completedTasks,
            icon: <CheckCircleIcon sx={{ fontSize: 32 }} />,
            color: '#22c55e',
            gradient: 'linear-gradient(135deg, #14532d 0%, #22c55e 100%)',
        },
        {
            label: 'Open Bugs',
            value: openBugs,
            icon: <BugReportIcon sx={{ fontSize: 32 }} />,
            color: '#ef4444',
            gradient: 'linear-gradient(135deg, #7f1d1d 0%, #ef4444 100%)',
        },
        {
            label: 'Members',
            value: members.length,
            icon: <GroupIcon sx={{ fontSize: 32 }} />,
            color: '#8b5cf6',
            gradient: 'linear-gradient(135deg, #3b0764 0%, #8b5cf6 100%)',
        },
    ];

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
            }}
        >
            {/* Summary Cards */}
            <Box display="flex" gap={{ xs: 2, sm: 3 }} flexWrap="wrap">
                {summaryCards.map((card, index) => (
                    <Box key={card.label} sx={{ flex: { xs: '1 1 calc(50% - 8px)', sm: '1 1 200px' }, minWidth: { xs: 140, sm: 180 } }}>
                        <Fade in timeout={500 + index * 80}>
                            <Card sx={{ background: card.gradient, color: 'white', borderRadius: 3 }}>
                                <CardContent sx={{ py: 2.5, px: { xs: 2, sm: 2.5 } }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="center">
                                        <Box>
                                            <Typography variant="body2" sx={{ opacity: 0.85, fontWeight: 500, mb: 0.5 }}>
                                                {card.label}
                                            </Typography>
                                            <Typography variant="h3" fontWeight={700}>
                                                {card.value}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ opacity: 0.3 }}>{card.icon}</Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Box>
                ))}
            </Box>



            <Grid container spacing={3} alignItems="stretch">
                {/* Recent Tasks */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Fade in timeout={600}>
                        <Paper
                            sx={{
                                ...cardSx,
                                p: 0,
                                overflow: 'hidden',
                                display: 'flex',
                                flexDirection: 'column',
                                height: '100%',
                            }}
                        >
                            <Typography variant="h6" sx={{ fontWeight: 600, p: 2.5, pb: 1 }}>
                                Recent Tasks
                            </Typography>
                            <TableContainer
                                sx={{
                                    maxHeight: 360,
                                    overflowX: 'auto',
                                }}
                            >
                                <Table size="small" stickyHeader sx={{ minWidth: 400 }}>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 600 }}>Task</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>Priority</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {recentTasks.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={3} align="center">
                                                    <Typography color="text.secondary" py={2}>No tasks yet</Typography>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            recentTasks.map(task => (
                                                <TableRow key={task.id} hover>
                                                    <TableCell>
                                                        <Typography variant="body2" fontWeight={500}>
                                                            {task.title}
                                                        </Typography>
                                                        {task.assignedTo && (
                                                            <Typography variant="caption" color="text.secondary">
                                                                {task.assignedTo.firstName} {task.assignedTo.lastName}
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={TASK_STATUS_LABELS[task.status] || task.status}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: alpha(TASK_STATUS_COLORS[task.status] || '#ccc', 0.15),
                                                                color: TASK_STATUS_COLORS[task.status] || '#ccc',
                                                                fontWeight: 600,
                                                                fontSize: '0.7rem',
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={task.priority}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: PRIORITY_COLORS[task.priority] || '#ccc',
                                                                color: 'white',
                                                                fontWeight: 600,
                                                                fontSize: '0.7rem',
                                                            }}
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Fade>
                </Grid>

                {/* Recent Bugs */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Fade in timeout={700}>
                        <Paper
                            sx={{
                                ...cardSx,
                                p: 0,
                                overflow: 'hidden',
                                display: 'flex',
                                flexDirection: 'column',
                                height: '100%',
                            }}
                        >
                            <Typography variant="h6" sx={{ fontWeight: 600, p: 2.5, pb: 1 }}>
                                Recent Bugs
                            </Typography>
                            <TableContainer
                                sx={{
                                    maxHeight: 360,
                                    overflowX: 'auto',
                                }}
                            >
                                <Table size="small" stickyHeader sx={{ minWidth: 400 }}>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 600 }}>Bug</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>Severity</TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {recentBugs.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={3} align="center">
                                                    <Typography color="text.secondary" py={2}>No bugs reported</Typography>
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            recentBugs.map(bug => (
                                                <TableRow key={bug.id} hover>
                                                    <TableCell>
                                                        <Typography variant="body2" fontWeight={500}>
                                                            {bug.title}
                                                        </Typography>
                                                        {bug.assignedTo && (
                                                            <Typography variant="caption" color="text.secondary">
                                                                {bug.assignedTo.firstName} {bug.assignedTo.lastName}
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={bug.severity}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: SEVERITY_COLORS[bug.severity] || '#ccc',
                                                                color: 'white',
                                                                fontWeight: 600,
                                                                fontSize: '0.7rem',
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={bug.status.replace('_', ' ')}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: BUG_STATUS_COLORS[bug.status] || '#ccc',
                                                                color: 'white',
                                                                fontWeight: 600,
                                                                fontSize: '0.7rem',
                                                            }}
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Fade>
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                {/* GitHub Activity */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Fade in timeout={800}>
                        <Paper sx={{ ...cardSx, p: 0, overflow: 'hidden' }}>
                            <Box display="flex" alignItems="center" gap={1} sx={{ p: 2.5, pb: 1 }}>
                                <GitHubIcon sx={{ fontSize: 22 }} />
                                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                    GitHub Activity
                                </Typography>
                            </Box>
                            <Box
                                sx={{
                                    px: 2.5,
                                    pb: 2.5,
                                    pt: 1,
                                    maxHeight: 360,
                                    overflowY: 'auto',
                                    overflowX: 'auto',
                                    scrollbarWidth: 'thin',
                                    '&::-webkit-scrollbar': {
                                        height: 6,
                                        width: 6,
                                    },
                                    '&::-webkit-scrollbar-track': {
                                        backgroundColor: isDark ? 'rgba(15,23,42,0.7)' : '#e5e7eb',
                                        borderRadius: 999,
                                    },
                                    '&::-webkit-scrollbar-thumb': {
                                        backgroundColor: isDark ? 'rgba(148,163,184,0.9)' : '#9ca3af',
                                        borderRadius: 999,
                                    },
                                    '&::-webkit-scrollbar-thumb:hover': {
                                        backgroundColor: isDark ? 'rgba(148,163,184,1)' : '#6b7280',
                                    },
                                }}
                            >
                                {recentCommits.length === 0 ? (
                                    <Box
                                        display="flex"
                                        flexDirection="column"
                                        alignItems="center"
                                        justifyContent="center"
                                        sx={{ py: 3, textAlign: 'center' }}
                                    >
                                        <GitHubIcon sx={{ fontSize: 40, opacity: 0.2, mb: 1 }} />
                                        <Typography color="text.secondary" variant="body2">
                                            No commits yet. Push to your linked GitHub repo to see activity here.
                                        </Typography>
                                    </Box>
                                ) : (
                                    recentCommits.map((commit, index) => (
                                        <Box
                                            key={commit.id}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'flex-start',
                                                gap: 1.5,
                                                py: 1.5,
                                                borderBottom:
                                                    index === recentCommits.length - 1
                                                        ? 'none'
                                                        : `1px solid ${alpha(theme.palette.divider, 0.6)}`,
                                            }}
                                        >
                                            <GitHubIcon sx={{ fontSize: 20, mt: 0.3, opacity: 0.6 }} />
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography
                                                    variant="body2"
                                                    fontWeight={600}
                                                    sx={{
                                                        mb: 0.5,
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 2,
                                                        WebkitBoxOrient: 'vertical',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                    }}
                                                >
                                                    {commit.message}
                                                </Typography>
                                                <Box
                                                    display="flex"
                                                    alignItems="center"
                                                    gap={1}
                                                    flexWrap="wrap"
                                                    sx={{ mb: commit.linkedActions.length > 0 ? 0.5 : 0 }}
                                                >
                                                    <Link
                                                        href={commit.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        sx={{
                                                            fontFamily: 'monospace',
                                                            fontSize: '0.75rem',
                                                            color: '#3b82f6',
                                                            textDecoration: 'none',
                                                            '&:hover': { textDecoration: 'underline' },
                                                            wordBreak: 'break-all',
                                                        }}
                                                    >
                                                        {commit.hash.substring(0, 7)}
                                                    </Link>
                                                    <Typography variant="caption" color="text.secondary">
                                                        by {commit.authorName}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {getRelativeTime(commit.timestamp)}
                                                    </Typography>
                                                </Box>
                                                {commit.linkedActions.length > 0 && (
                                                    <Box display="flex" gap={0.5} flexWrap="wrap">
                                                        {commit.linkedActions.map((la, i) => (
                                                            <Chip
                                                                key={i}
                                                                label={la.action}
                                                                size="small"
                                                                sx={{
                                                                    fontSize: '0.65rem',
                                                                    height: 20,
                                                                    bgcolor: la.entityType === 'TASK'
                                                                        ? alpha('#22c55e', 0.15)
                                                                        : alpha('#f59e0b', 0.15),
                                                                    color: la.entityType === 'TASK'
                                                                        ? '#22c55e'
                                                                        : '#f59e0b',
                                                                    fontWeight: 600,
                                                                }}
                                                            />
                                                        ))}
                                                    </Box>
                                                )}
                                            </Box>
                                        </Box>
                                    ))
                                )}
                            </Box>
                        </Paper>
                    </Fade>
                </Grid>

                {/* GitHub Settings */}
                {isManager && (
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Fade in timeout={900}>
                            <Box>
                                {projectId && <GitHubSettings projectId={projectId} />}
                            </Box>
                        </Fade>
                    </Grid>
                )}
            </Grid>
        </Box>
    );
};

export default ProjectDashboard;
