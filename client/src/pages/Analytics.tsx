import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
    Box, Typography, Paper, Grid, CircularProgress, useTheme,
    LinearProgress,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import BugReportIcon from '@mui/icons-material/BugReport';
import AssessmentIcon from '@mui/icons-material/Assessment';
import VerifiedIcon from '@mui/icons-material/Verified';
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell,
    BarChart, Bar, LineChart, Line
} from 'recharts';
import api from '../services/api';

/* ───────────────────────── Interfaces ───────────────────────── */

interface OverviewData {
    totalProjects: number;
    activeProjects: number;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    totalBugs: number;
    openBugs: number;
    resolvedBugs: number;
    bugResolutionRate: number;
    activeDevs: number;
    statusBreakdown: Record<string, number>;
}

interface TaskOverTime { week: string; created: number; completed: number; }
interface BugBySeverity { severity: string; count: number; }
interface DevWorkload {
    name: string; total: number; completed: number; inProgress: number; completionRate: number;
}
interface WorkSummary {
    totalHours: number;
    hoursPerUser: { name: string; hours: number }[];
    hoursPerTask: { name: string; hours: number }[];
}

/* ───────────────────────── Palette ───────────────────────── */

const SEVERITY_COLORS: Record<string, string> = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#eab308',
    LOW: '#22c55e',
};

const GRADIENTS = {
    blue: ['#3b82f6', '#1d4ed8'],
    green: ['#22c55e', '#16a34a'],
    red: ['#ef4444', '#dc2626'],
    purple: ['#8b5cf6', '#7c3aed'],
    amber: ['#f59e0b', '#d97706'],
    cyan: ['#06b6d4', '#0891b2'],
};

/* ───────────────────────── AnimatedNumber ───────────────────────── */

const AnimatedNumber: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
    const [display, setDisplay] = useState(0);
    useEffect(() => {
        let start = 0;
        const duration = 800;
        const stepTime = 16;
        const steps = duration / stepTime;
        const increment = value / steps;
        const timer = setInterval(() => {
            start += increment;
            if (start >= value) { setDisplay(value); clearInterval(timer); }
            else { setDisplay(Math.floor(start)); }
        }, stepTime);
        return () => clearInterval(timer);
    }, [value]);
    return <>{display}{suffix}</>;
};

/* ───────────────────────── Component ───────────────────────── */

const Analytics: React.FC = () => {
    const { projectId } = useParams<{ projectId?: string }>();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState<OverviewData | null>(null);
    const [tasksOverTime, setTasksOverTime] = useState<TaskOverTime[]>([]);
    const [bugsBySeverity, setBugsBySeverity] = useState<BugBySeverity[]>([]);
    const [workload, setWorkload] = useState<DevWorkload[]>([]);
    const [workSummary, setWorkSummary] = useState<WorkSummary | null>(null);

    const qs = projectId ? `?projectId=${projectId}` : '';

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [overviewRes, tasksRes, bugsRes, devRes, summaryRes] = await Promise.all([
                    api.get(`/analytics/overview${qs}`),
                    api.get(`/analytics/tasks-over-time${qs}`),
                    api.get(`/analytics/bugs-by-severity${qs}`),
                    api.get(`/analytics/developer-workload${qs}`),
                    api.get(`/analytics/work-summary${qs}`).catch(() => ({ data: null })),
                ]);
                setOverview(overviewRes.data);
                setTasksOverTime(tasksRes.data);
                setBugsBySeverity(bugsRes.data);
                setWorkload(devRes.data);
                if (summaryRes.data) setWorkSummary(summaryRes.data);
            } catch (err) {
                console.error('Analytics fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, [qs]);



    /* ── Styles ── */
    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress size={48} />
            </Box>
        );
    }

    const cardSx = {
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        background: isDark
            ? 'linear-gradient(135deg, rgba(15,33,55,0.95), rgba(21,42,70,0.95))'
            : 'linear-gradient(135deg, #ffffff, #f8fafc)',
        border: isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0',
        boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.35)' : '0 2px 12px rgba(0,0,0,0.06)',
        transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
        '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.5)' : '0 6px 24px rgba(0,0,0,0.1)',
        },
    };

    const chartPaperSx = {
        ...cardSx,
        p: { xs: 1.5, sm: 2, md: 3 },
        height: { xs: 300, sm: 350, md: 400 },
        display: 'flex',
        flexDirection: 'column' as const,
    };

    const tooltipStyle = {
        backgroundColor: isDark ? '#1e293b' : '#fff',
        border: `1px solid ${isDark ? 'rgba(59,130,246,0.3)' : '#e2e8f0'}`,
        borderRadius: 10,
        color: isDark ? '#e2e8f0' : '#1e293b',
        padding: '10px 14px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
    };

    /* ── Summary cards – context-aware ── */
    const summaryCards = [
        ...(projectId ? [
            {
                label: 'Total Tasks',
                value: overview?.totalTasks ?? 0,
                sub: `${overview?.statusBreakdown?.['IN_PROGRESS'] ?? 0} in progress`,
                icon: <AssessmentIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.blue,
            },
            {
                label: 'Completion Rate',
                value: overview?.completionRate ?? 0,
                sub: `${overview?.completedTasks ?? 0} / ${overview?.totalTasks ?? 0} done`,
                icon: <TrendingUpIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.green,
                suffix: '%',
            },
            {
                label: 'Open Bugs',
                value: overview?.openBugs ?? 0,
                sub: `${overview?.totalBugs ?? 0} total bugs`,
                icon: <BugReportIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.red,
            },
            {
                label: 'Bug Resolution',
                value: overview?.bugResolutionRate ?? 0,
                sub: `${overview?.resolvedBugs ?? 0} resolved`,
                icon: <VerifiedIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.cyan,
                suffix: '%',
            },
        ] : [
            {
                label: 'Total Projects',
                value: overview?.totalProjects ?? 0,
                sub: `${overview?.activeProjects ?? 0} active`,
                icon: <AssessmentIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.blue,
            },
            {
                label: 'Completion Rate',
                value: overview?.completionRate ?? 0,
                sub: `${overview?.completedTasks ?? 0} / ${overview?.totalTasks ?? 0} tasks`,
                icon: <TrendingUpIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.green,
                suffix: '%',
            },
            {
                label: 'Open Bugs',
                value: overview?.openBugs ?? 0,
                sub: `${overview?.totalBugs ?? 0} total`,
                icon: <BugReportIcon sx={{ fontSize: 36 }} />,
                gradient: GRADIENTS.red,
            },
        ]),
        {
            label: 'Avg Task Velocity',
            value: overview?.activeDevs && tasksOverTime.length > 0
                ? ((overview.completedTasks || 0) / overview.activeDevs / tasksOverTime.length).toFixed(1)
                : '—',
            sub: overview?.activeDevs && tasksOverTime.length > 0 ? 'tasks / dev / week' : 'Insufficient data',
            icon: <TrendingUpIcon sx={{ fontSize: 36 }} />,
            gradient: GRADIENTS.cyan,
        },
        ...(workSummary ? [{
            label: 'Total Work Hours',
            value: workSummary.totalHours,
            sub: 'logged time',
            icon: <AccessTimeFilledIcon sx={{ fontSize: 36 }} />,
            gradient: GRADIENTS.amber,
            suffix: 'h'
        }] : [])
    ];
    
    // Bug trend data comes from API or is empty
    const bugTrendData: any[] = [];

    return (
        <Box>
            {/* Page Title */}
            <Typography
                variant="h4"
                sx={{
                    fontWeight: 700,
                    mb: 0.5,
                    color: isDark ? '#e2e8f0' : '#1e293b',
                    letterSpacing: '-0.02em',
                }}
            >
                {projectId ? 'Project Analytics' : 'Analytics & Reports'}
            </Typography>
            <Typography variant="body2" sx={{ mb: 3, opacity: 0.6 }}>
                {projectId
                    ? 'Performance metrics and insights for this project'
                    : 'Organization-wide performance overview'}
            </Typography>

            {/* ─── Summary Cards ─── */}
            <Box
                sx={{
                    display: 'grid',
                    gap: 2.5,
                    mb: 3,
                    gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(2, minmax(0, 1fr))',
                        md: 'repeat(3, minmax(0, 1fr))',
                        xl: `repeat(${summaryCards.length}, minmax(0, 1fr))`,
                    },
                }}
            >
                {summaryCards.map((card, i) => (
                    <Paper
                        key={card.label + i}
                        sx={{
                            p: 2.5,
                            height: '100%',
                            minWidth: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            borderRadius: 3,
                            background: `linear-gradient(135deg, ${card.gradient[0]}22, ${card.gradient[1]}11)`,
                            border: `1px solid ${card.gradient[0]}33`,
                            boxShadow: isDark
                                ? `0 4px 20px ${card.gradient[0]}15`
                                : `0 2px 12px ${card.gradient[0]}10`,
                            transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                            '&:hover': {
                                transform: 'translateY(-3px)',
                                boxShadow: isDark
                                    ? `0 8px 32px ${card.gradient[0]}25`
                                    : `0 6px 24px ${card.gradient[0]}18`,
                            },
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant="caption" sx={{ opacity: 0.7, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.68rem', display: 'block' }} noWrap>
                                    {card.label}
                                </Typography>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: card.gradient[0], my: 0.5, lineHeight: 1.15 }}>
                                    {typeof card.value === 'number' ? <AnimatedNumber value={card.value} suffix={card.suffix || ''} /> : card.value}
                                </Typography>
                                <Typography variant="caption" sx={{ opacity: 0.6, fontSize: '0.72rem', display: 'block' }} noWrap>
                                    {card.sub}
                                </Typography>
                            </Box>
                            <Box
                                sx={{
                                    color: card.gradient[0],
                                    opacity: 0.3,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    width: 48,
                                    height: 48,
                                    borderRadius: '50%',
                                    background: `${card.gradient[0]}14`,
                                }}
                            >
                                {card.icon}
                            </Box>
                        </Box>
                    </Paper>
                ))}
            </Box>

            {/* ─── Charts Row 1: Tasks Over Time + Bug Trend Side by Side ─── */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
                    <Paper sx={{ ...chartPaperSx, minWidth: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, letterSpacing: '-0.01em' }}>
                            Tasks Over Time
                            <Typography component="span" variant="caption" sx={{ ml: 1, opacity: 0.5 }}>
                                Last 12 weeks
                            </Typography>
                        </Typography>
                        <Box sx={{ flexGrow: 1, minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={tasksOverTime}>
                                    <defs>
                                        <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} />
                                    <XAxis dataKey="week" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                    <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} allowDecimals={false} tickLine={false} axisLine={false} />
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Legend wrapperStyle={{ paddingTop: 8 }} />
                                    <Area type="monotone" dataKey="created" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gradCreated)" name="Created" dot={{ r: 3, fill: '#3b82f6' }} activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }} />
                                    <Area type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2.5} fill="url(#gradCompleted)" name="Completed" dot={{ r: 3, fill: '#22c55e' }} activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
                    <Paper sx={{ ...chartPaperSx, minWidth: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, letterSpacing: '-0.01em' }}>
                            Bug Trend Analysis
                            <Typography component="span" variant="caption" sx={{ ml: 1, opacity: 0.5 }}>
                                Reported vs Resolved
                            </Typography>
                        </Typography>
                        <Box sx={{ flexGrow: 1, minHeight: 0 }}>
                            {bugTrendData && bugTrendData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={bugTrendData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} />
                                        <XAxis dataKey="name" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                        <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} allowDecimals={false} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={tooltipStyle} />
                                        <Legend wrapperStyle={{ paddingTop: 8 }} />
                                        <Line type="monotone" dataKey="reported" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} name="Reported" />
                                        <Line type="monotone" dataKey="resolved" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} name="Resolved" />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'text.secondary', typography: 'body2' }}>
                                    Bug trend data will appear here once available.
                                </Box>
                            )}
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* ─── Charts Row 2: Bugs by Severity + Developer Workload ─── */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
                {/* Bugs by Severity – Donut */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Paper sx={{ ...chartPaperSx, height: 420 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                            Bugs by Severity
                        </Typography>
                        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            {bugsBySeverity.length === 0 ? (
                                <Typography variant="body2" sx={{ opacity: 0.5 }}>No bugs reported</Typography>
                            ) : (
                                <>
                                    <ResponsiveContainer width="100%" height={220}>
                                        <PieChart>
                                            <Pie
                                                data={bugsBySeverity}
                                                dataKey="count"
                                                nameKey="severity"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={55}
                                                outerRadius={85}
                                                paddingAngle={4}
                                                strokeWidth={0}
                                            >
                                                {bugsBySeverity.map((entry) => (
                                                    <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] || '#6b7280'} />
                                                ))}
                                            </Pie>
                                            <Tooltip contentStyle={tooltipStyle} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    {/* Legend */}
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'center', mt: 1 }}>
                                        {bugsBySeverity.map((entry) => (
                                            <Box key={entry.severity} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: SEVERITY_COLORS[entry.severity] || '#6b7280' }} />
                                                <Typography variant="caption" sx={{ fontWeight: 500, opacity: 0.8 }}>
                                                    {entry.severity} ({entry.count})
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </>
                            )}
                        </Box>
                    </Paper>
                </Grid>

                {/* Developer Workload – Stacked Bar */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper sx={{ ...chartPaperSx, height: 420 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                            Developer Workload
                            <Typography component="span" variant="caption" sx={{ ml: 1, opacity: 0.5 }}>
                                Task distribution
                            </Typography>
                        </Typography>
                        <Box sx={{ flexGrow: 1 }}>
                            {workload.length === 0 ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                    <Typography variant="body2" sx={{ opacity: 0.5 }}>No workload data</Typography>
                                </Box>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={workload.map(d => ({ ...d, todo: d.total - d.completed - d.inProgress }))} layout="vertical" barSize={24}>
                                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} horizontal={false} />
                                        <XAxis type="number" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} allowDecimals={false} tickLine={false} axisLine={false} />
                                        <YAxis type="category" dataKey="name" width={110} tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
                                        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                                        <Legend wrapperStyle={{ paddingTop: 8 }} />
                                        <Bar dataKey="todo" stackId="a" fill="#f59e0b" name="To Do" radius={[0, 0, 0, 0]} />
                                        <Bar dataKey="inProgress" stackId="a" fill="#3b82f6" name="In Progress" />
                                        <Bar dataKey="completed" stackId="a" fill="#22c55e" name="Completed" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* ─── Task Status Breakdown (evenly distributed 4 tiles) ─── */}
            {overview?.statusBreakdown && Object.keys(overview.statusBreakdown).length > 0 && (
                <Paper sx={{ ...cardSx, p: 3, mb: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                        Task Status Distribution
                    </Typography>
                    <Grid container spacing={2.5}>
                        {[
                            { key: 'TODO', label: 'To Do', color: '#64748b' },
                            { key: 'IN_PROGRESS', label: 'In Progress', color: '#3b82f6' },
                            { key: 'IN_REVIEW', label: 'In Review', color: '#8b5cf6' },
                            { key: 'COMPLETED', label: 'Completed', color: '#22c55e' },
                        ].map(({ key, label, color }) => {
                            const count = overview.statusBreakdown[key] || 0;
                            const pct = overview.totalTasks > 0 ? Math.round((count / overview.totalTasks) * 100) : 0;
                            return (
                                <Grid size={{ xs: 6, sm: 6, md: 3 }} key={key}>
                                    <Box sx={{
                                        p: 2.5,
                                        borderRadius: 2,
                                        height: '100%',
                                        background: `${color}08`,
                                        border: `1px solid ${color}22`,
                                        textAlign: 'center',
                                    }}>
                                        <Typography variant="h5" sx={{ fontWeight: 700, color, mb: 0.5 }}>
                                            {count}
                                        </Typography>
                                        <Typography variant="caption" sx={{ fontWeight: 500, opacity: 0.7 }}>
                                            {label}
                                        </Typography>
                                        <LinearProgress
                                            variant="determinate"
                                            value={pct}
                                            sx={{
                                                mt: 1.5,
                                                height: 5,
                                                borderRadius: 2,
                                                bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                                                '& .MuiLinearProgress-bar': { borderRadius: 2, bgcolor: color },
                                            }}
                                        />
                                    </Box>
                                </Grid>
                            );
                        })}
                    </Grid>
                </Paper>
            )}

            {/* ─── Work Time Analytics ─── */}
            {workSummary && (
                <Grid container spacing={3} sx={{ mb: 3 }}>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Paper sx={chartPaperSx}>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                Work Hours Selected by Team Member
                            </Typography>
                            <Box sx={{ flexGrow: 1 }}>
                                {workSummary.hoursPerUser.length === 0 ? (
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                        <Typography variant="body2" sx={{ opacity: 0.5 }}>No work hours logged yet</Typography>
                                    </Box>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={workSummary.hoursPerUser} layout="vertical" barSize={24} margin={{ left: 20 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} horizontal={false} />
                                            <XAxis type="number" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                            <YAxis type="category" dataKey="name" width={100} tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                                            <Bar dataKey="hours" fill="#06b6d4" name="Hours" radius={[0, 4, 4, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </Box>
                        </Paper>
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <Paper sx={chartPaperSx}>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                                Time Spent by Task
                            </Typography>
                            <Box sx={{ flexGrow: 1 }}>
                                {workSummary.hoursPerTask.length === 0 ? (
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                        <Typography variant="body2" sx={{ opacity: 0.5 }}>No work hours logged yet</Typography>
                                    </Box>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={workSummary.hoursPerTask} barSize={32}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'} vertical={false} />
                                            <XAxis dataKey="name" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} interval={0} angle={-30} textAnchor="end" height={60} tickLine={false} axisLine={false} />
                                            <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
                                            <Bar dataKey="hours" fill="#8b5cf6" name="Hours" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </Box>
                        </Paper>
                    </Grid>
                </Grid>
            )}
        </Box>
    );
};

export default Analytics;
