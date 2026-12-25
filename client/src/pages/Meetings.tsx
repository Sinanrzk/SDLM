import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Paper, Button, Chip, CircularProgress, Snackbar, Alert,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
    FormControl, InputLabel, Select, Checkbox, ListItemText as MuiListItemText,
    Avatar, AvatarGroup, Tooltip, IconButton, useTheme, Tabs, Tab,
    OutlinedInput, FormControlLabel, Switch, Divider,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { Dayjs } from 'dayjs';
import type { SelectChangeEvent } from '@mui/material/Select';
import VideocamIcon from '@mui/icons-material/Videocam';
import AddIcon from '@mui/icons-material/Add';
import LinkIcon from '@mui/icons-material/Link';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import GroupsIcon from '@mui/icons-material/Groups';
import DeleteIcon from '@mui/icons-material/Delete';
import EventIcon from '@mui/icons-material/Event';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { isAdmin, isManagementRole } from '../constants/roles';

/* ─── Types ─── */
interface Participant {
    id: string;
    user: { id: string; firstName: string; lastName: string; avatarUrl?: string | null };
}

interface Meeting {
    id: string;
    title: string;
    description?: string | null;
    platform: 'GOOGLE_MEET' | 'ZOOM';
    meetingLink: string;
    scheduledAt: string;
    durationMinutes: number;
    createdAt: string;
    project: { id: string; name: string; projectCode: string };
    scheduledBy: { id: string; firstName: string; lastName: string; avatarUrl?: string | null };
    participants: Participant[];
}

interface Project {
    id: string;
    name: string;
    projectCode: string;
}

interface ProjectMember {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    projectRole: string;
    avatarUrl?: string | null;
}

/* ─── Constants ─── */
const platformMeta: Record<string, { label: string; color: string; gradient: string; icon: string }> = {
    GOOGLE_MEET: {
        label: 'Google Meet',
        color: '#00897b',
        gradient: 'linear-gradient(135deg, #00897b 0%, #00acc1 100%)',
        icon: '🟢',
    },
    ZOOM: {
        label: 'Zoom',
        color: '#2d8cff',
        gradient: 'linear-gradient(135deg, #2d8cff 0%, #4b5eff 100%)',
        icon: '🔵',
    },
};

const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];

/* ─── Component ─── */
const Meetings: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const user = useSelector((state: RootState) => state.auth.user);
    const isAdminOrPM = isManagementRole(user?.globalRole);

    // Data state
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState(0); // 0 = Upcoming, 1 = Past

    // Dialog state
    const [dialogOpen, setDialogOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [projectId, setProjectId] = useState('');
    const [platform, setPlatform] = useState<'GOOGLE_MEET' | 'ZOOM'>('GOOGLE_MEET');
    const [meetingLink, setMeetingLink] = useState('');
    const [scheduledAt, setScheduledAt] = useState<Dayjs | null>(null);
    const [durationMinutes, setDurationMinutes] = useState(30);
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [selectAll, setSelectAll] = useState(true);

    // Project/member data for dialog
    const [projects, setProjects] = useState<Project[]>([]);
    const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
    const [loadingMembers, setLoadingMembers] = useState(false);

    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
        open: false, message: '', severity: 'success',
    });

    /* ─── Data fetching ─── */
    const fetchMeetings = useCallback(async () => {
        try {
            setLoading(true);
            const res = await api.get('/meetings');
            setMeetings(res.data);
        } catch (err) {
            console.error('Error fetching meetings:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchProjects = useCallback(async () => {
        try {
            const res = await api.get('/projects');
            setProjects(res.data);
        } catch (err) {
            console.error('Error fetching projects:', err);
        }
    }, []);

    const fetchProjectMembers = useCallback(async (projId: string) => {
        try {
            setLoadingMembers(true);
            const res = await api.get(`/projects/${projId}/members`);
            const members: ProjectMember[] = res.data;
            setProjectMembers(members);
            // Default: select all
            const allIds = members.map((m) => m.id);
            setSelectedMemberIds(allIds);
            setSelectAll(true);
        } catch (err) {
            console.error('Error fetching project members:', err);
        } finally {
            setLoadingMembers(false);
        }
    }, []);

    useEffect(() => {
        fetchMeetings();
    }, [fetchMeetings]);

    /* ─── Derived data ─── */
    const now = new Date();
    const upcomingMeetings = meetings.filter(
        (m) => new Date(m.scheduledAt).getTime() + m.durationMinutes * 60000 >= now.getTime()
    ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

    const pastMeetings = meetings.filter(
        (m) => new Date(m.scheduledAt).getTime() + m.durationMinutes * 60000 < now.getTime()
    ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

    const displayedMeetings = tab === 0 ? upcomingMeetings : pastMeetings;

    /* ─── Handlers ─── */
    const handleOpenDialog = () => {
        setTitle('');
        setDescription('');
        setProjectId('');
        setPlatform('GOOGLE_MEET');
        setMeetingLink('');
        setScheduledAt(null);
        setDurationMinutes(30);
        setSelectedMemberIds([]);
        setSelectAll(true);
        setProjectMembers([]);
        fetchProjects();
        setDialogOpen(true);
    };

    const handleProjectChange = (e: SelectChangeEvent) => {
        const pId = e.target.value;
        setProjectId(pId);
        if (pId) fetchProjectMembers(pId);
        else {
            setProjectMembers([]);
            setSelectedMemberIds([]);
        }
    };

    const handleMemberToggle = (memberId: string) => {
        setSelectedMemberIds((prev) => {
            const next = prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId];
            setSelectAll(next.length === projectMembers.length);
            return next;
        });
    };

    const handleSelectAllToggle = () => {
        if (selectAll) {
            setSelectedMemberIds([]);
            setSelectAll(false);
        } else {
            setSelectedMemberIds(projectMembers.map((m) => m.id));
            setSelectAll(true);
        }
    };

    const handleSubmit = async () => {
        if (!title.trim() || !projectId || !meetingLink.trim() || !scheduledAt) {
            setSnackbar({ open: true, message: 'Please fill all required fields', severity: 'error' });
            return;
        }
        if (selectedMemberIds.length === 0) {
            setSnackbar({ open: true, message: 'Please select at least one member', severity: 'error' });
            return;
        }
        try {
            setSaving(true);
            await api.post('/meetings', {
                title: title.trim(),
                description: description.trim() || null,
                projectId,
                platform,
                meetingLink: meetingLink.trim(),
                scheduledAt: scheduledAt?.toISOString(),
                durationMinutes,
                participantIds: selectedMemberIds,
            });
            setDialogOpen(false);
            setSnackbar({ open: true, message: 'Meeting scheduled successfully!', severity: 'success' });
            fetchMeetings();
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to schedule meeting';
            setSnackbar({ open: true, message: msg, severity: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (meetingId: string) => {
        try {
            await api.delete(`/meetings/${meetingId}`);
            setSnackbar({ open: true, message: 'Meeting deleted', severity: 'success' });
            fetchMeetings();
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to delete meeting';
            setSnackbar({ open: true, message: msg, severity: 'error' });
        }
    };

    /* ─── Helpers ─── */
    const formatMeetingDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    };

    const formatMeetingTime = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const isLive = (meeting: Meeting) => {
        const start = new Date(meeting.scheduledAt).getTime();
        const end = start + meeting.durationMinutes * 60000;
        const n = Date.now();
        return n >= start && n <= end;
    };

    const getInitials = (first: string, last: string) =>
        `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase();

    /* ─── Render ─── */
    return (
        <Box>
            {/* Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box display="flex" alignItems="center" gap={1.5}>
                    <VideocamIcon sx={{ fontSize: { xs: 28, md: 36 }, color: '#3b82f6' }} />
                    <Typography
                        variant="h4"
                        fontWeight="bold"
                        sx={{
                            fontSize: { xs: '1.5rem', md: '2.125rem' },
                            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                        }}
                    >
                        Meetings
                    </Typography>
                </Box>
                {isAdminOrPM && (
                    <Button
                        id="schedule-meeting-btn"
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={handleOpenDialog}
                        sx={{
                            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                            fontWeight: 600,
                            borderRadius: 2,
                            textTransform: 'none',
                            px: 3,
                            boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
                            '&:hover': {
                                background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                                boxShadow: '0 6px 20px rgba(59, 130, 246, 0.45)',
                            },
                        }}
                    >
                        Schedule Meeting
                    </Button>
                )}
            </Box>

            {/* Tabs */}
            <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                sx={{
                    mb: 3,
                    '& .MuiTab-root': {
                        fontWeight: 600,
                        textTransform: 'none',
                        fontSize: '0.95rem',
                    },
                    '& .Mui-selected': { color: '#3b82f6 !important' },
                    '& .MuiTabs-indicator': {
                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                        height: 3,
                        borderRadius: 1.5,
                    },
                }}
            >
                <Tab label={`Upcoming (${upcomingMeetings.length})`} />
                <Tab label={`Past (${pastMeetings.length})`} />
            </Tabs>

            {/* Content */}
            {loading ? (
                <Box display="flex" justifyContent="center" py={8}>
                    <CircularProgress sx={{ color: '#3b82f6' }} />
                </Box>
            ) : displayedMeetings.length === 0 ? (
                <Paper
                    sx={{
                        p: 6,
                        textAlign: 'center',
                        bgcolor: isDark ? 'rgba(15, 33, 55, 0.6)' : '#ffffff',
                        border: isDark ? '1px solid rgba(59, 130, 246, 0.12)' : '1px solid #e2e8f0',
                        borderRadius: 3,
                    }}
                >
                    <EventIcon sx={{ fontSize: 56, color: isDark ? 'rgba(148, 163, 184, 0.4)' : '#cbd5e1', mb: 2 }} />
                    <Typography color="text.secondary" fontSize="1.1rem">
                        {tab === 0 ? 'No upcoming meetings.' : 'No past meetings.'}
                    </Typography>
                    {tab === 0 && isAdminOrPM && (
                        <Typography variant="caption" color="text.disabled" display="block" mt={1}>
                            Click "Schedule Meeting" to create one.
                        </Typography>
                    )}
                </Paper>
            ) : (
                <Box display="flex" flexDirection="column" gap={2}>
                    {displayedMeetings.map((meeting) => {
                        const meta = platformMeta[meeting.platform];
                        const live = isLive(meeting);
                        const isPast = tab === 1;
                        const canDelete = user?.id === meeting.scheduledBy.id || isAdmin(user?.globalRole);

                        return (
                            <Paper
                                key={meeting.id}
                                id={`meeting-card-${meeting.id}`}
                                sx={{
                                    p: 0,
                                    overflow: 'hidden',
                                    borderRadius: 3,
                                    opacity: isPast ? 0.65 : 1,
                                    bgcolor: isDark ? 'rgba(15, 33, 55, 0.6)' : '#ffffff',
                                    border: live
                                        ? `2px solid ${meta.color}`
                                        : isDark
                                            ? '1px solid rgba(59, 130, 246, 0.12)'
                                            : '1px solid #e2e8f0',
                                    boxShadow: live
                                        ? `0 0 24px ${meta.color}33`
                                        : isDark
                                            ? 'none'
                                            : '0 2px 8px rgba(0,0,0,0.06)',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        transform: isPast ? 'none' : 'translateY(-2px)',
                                        boxShadow: isPast
                                            ? 'none'
                                            : isDark
                                                ? `0 8px 32px rgba(59, 130, 246, 0.15)`
                                                : '0 8px 24px rgba(0,0,0,0.1)',
                                    },
                                }}
                            >
                                {/* Platform accent bar */}
                                <Box sx={{ height: 4, background: meta.gradient }} />

                                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={1}>
                                        <Box flex={1} minWidth={200}>
                                            <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                                                {live && (
                                                    <Chip
                                                        label="● LIVE"
                                                        size="small"
                                                        sx={{
                                                            bgcolor: '#ef4444',
                                                            color: 'white',
                                                            fontWeight: 700,
                                                            fontSize: '0.65rem',
                                                            height: 22,
                                                            animation: 'pulse 2s infinite',
                                                            '@keyframes pulse': {
                                                                '0%, 100%': { opacity: 1 },
                                                                '50%': { opacity: 0.7 },
                                                            },
                                                        }}
                                                    />
                                                )}
                                                <Chip
                                                    label={meta.label}
                                                    size="small"
                                                    sx={{
                                                        background: meta.gradient,
                                                        color: 'white',
                                                        fontWeight: 600,
                                                        fontSize: '0.7rem',
                                                        height: 24,
                                                    }}
                                                />
                                                <Chip
                                                    label={meeting.project.name}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{
                                                        borderColor: isDark ? 'rgba(59, 130, 246, 0.3)' : '#cbd5e1',
                                                        color: isDark ? '#94a3b8' : '#64748b',
                                                        fontSize: '0.7rem',
                                                        height: 24,
                                                    }}
                                                />
                                            </Box>

                                            <Typography
                                                variant="h6"
                                                fontWeight={700}
                                                sx={{
                                                    color: isDark ? '#e2e8f0' : '#1e293b',
                                                    fontSize: { xs: '1rem', sm: '1.15rem' },
                                                    mt: 1,
                                                }}
                                            >
                                                {meeting.title}
                                            </Typography>

                                            {meeting.description && (
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        color: isDark ? '#94a3b8' : '#64748b',
                                                        mt: 0.5,
                                                        fontSize: '0.85rem',
                                                    }}
                                                >
                                                    {meeting.description}
                                                </Typography>
                                            )}

                                            {/* Date / Time / Duration */}
                                            <Box display="flex" alignItems="center" gap={2} mt={1.5} flexWrap="wrap">
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <CalendarMonthIcon sx={{ fontSize: 16, color: isDark ? '#64748b' : '#94a3b8' }} />
                                                    <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                                        {formatMeetingDate(meeting.scheduledAt)}
                                                    </Typography>
                                                </Box>
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <AccessTimeIcon sx={{ fontSize: 16, color: isDark ? '#64748b' : '#94a3b8' }} />
                                                    <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                                        {formatMeetingTime(meeting.scheduledAt)} • {meeting.durationMinutes} min
                                                    </Typography>
                                                </Box>
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <GroupsIcon sx={{ fontSize: 16, color: isDark ? '#64748b' : '#94a3b8' }} />
                                                    <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                                        {meeting.participants.length} members
                                                    </Typography>
                                                </Box>
                                            </Box>

                                            {/* Participants */}
                                            <Box display="flex" alignItems="center" gap={1} mt={1.5}>
                                                <AvatarGroup
                                                    max={6}
                                                    sx={{
                                                        '& .MuiAvatar-root': {
                                                            width: 30,
                                                            height: 30,
                                                            fontSize: '0.75rem',
                                                            borderColor: isDark ? '#0f2137' : '#fff',
                                                        },
                                                    }}
                                                >
                                                    {meeting.participants.map((p) => (
                                                        <Tooltip key={p.id} title={`${p.user.firstName} ${p.user.lastName}`}>
                                                            <Avatar
                                                                src={p.user.avatarUrl || undefined}
                                                                sx={{
                                                                    bgcolor: isDark ? '#1e40af' : '#3b82f6',
                                                                }}
                                                            >
                                                                {getInitials(p.user.firstName, p.user.lastName)}
                                                            </Avatar>
                                                        </Tooltip>
                                                    ))}
                                                </AvatarGroup>
                                                <Typography variant="caption" color="text.disabled">
                                                    Scheduled by {meeting.scheduledBy.firstName} {meeting.scheduledBy.lastName}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        {/* Right actions */}
                                        <Box display="flex" flexDirection="column" alignItems="flex-end" gap={1}>
                                            <Button
                                                id={`join-meeting-${meeting.id}`}
                                                variant="contained"
                                                size="small"
                                                startIcon={<OpenInNewIcon />}
                                                href={meeting.meetingLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                sx={{
                                                    background: live ? meta.gradient : isDark ? 'rgba(59, 130, 246, 0.15)' : '#f1f5f9',
                                                    color: live ? 'white' : isDark ? '#60a5fa' : '#3b82f6',
                                                    fontWeight: 600,
                                                    textTransform: 'none',
                                                    borderRadius: 2,
                                                    boxShadow: live ? `0 4px 14px ${meta.color}44` : 'none',
                                                    '&:hover': {
                                                        background: live ? meta.gradient : isDark ? 'rgba(59, 130, 246, 0.25)' : '#e2e8f0',
                                                    },
                                                }}
                                            >
                                                {live ? 'Join Now' : 'Open Link'}
                                            </Button>

                                            <Tooltip title="Copy meeting link">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => {
                                                        navigator.clipboard.writeText(meeting.meetingLink);
                                                        setSnackbar({ open: true, message: 'Link copied!', severity: 'success' });
                                                    }}
                                                    sx={{ color: isDark ? '#64748b' : '#94a3b8' }}
                                                >
                                                    <LinkIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>

                                            {canDelete && !isPast && (
                                                <Tooltip title="Delete meeting">
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleDelete(meeting.id)}
                                                        sx={{ color: '#ef4444', '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.1)' } }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                        </Box>
                                    </Box>
                                </Box>
                            </Paper>
                        );
                    })}
                </Box>
            )}

            {/* ─── Schedule Meeting Dialog ─── */}
            <Dialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: isDark ? '#0f2137' : '#ffffff',
                        borderRadius: 3,
                        border: isDark ? '1px solid rgba(59, 130, 246, 0.15)' : 'none',
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                        color: 'white',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                    }}
                >
                    <VideocamIcon /> Schedule Meeting
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Box display="flex" flexDirection="column" gap={2.5} mt={1}>
                        {/* Title */}
                        <TextField
                            id="meeting-title"
                            label="Meeting Title *"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            fullWidth
                            variant="outlined"
                            size="small"
                        />

                        {/* Description */}
                        <TextField
                            id="meeting-description"
                            label="Description (optional)"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            fullWidth
                            multiline
                            rows={2}
                            variant="outlined"
                            size="small"
                        />

                        {/* Project Selector */}
                        <FormControl fullWidth size="small">
                            <InputLabel>Project *</InputLabel>
                            <Select
                                id="meeting-project"
                                value={projectId}
                                onChange={handleProjectChange}
                                label="Project *"
                            >
                                {projects.map((p) => (
                                    <MenuItem key={p.id} value={p.id}>
                                        {p.name} ({p.projectCode})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        {/* Platform */}
                        <FormControl fullWidth size="small">
                            <InputLabel>Platform *</InputLabel>
                            <Select
                                id="meeting-platform"
                                value={platform}
                                onChange={(e) => setPlatform(e.target.value as 'GOOGLE_MEET' | 'ZOOM')}
                                label="Platform *"
                            >
                                <MenuItem value="GOOGLE_MEET">
                                    <Box display="flex" alignItems="center" gap={1}>
                                        <Box
                                            sx={{
                                                width: 20, height: 20, borderRadius: '50%',
                                                background: platformMeta.GOOGLE_MEET.gradient,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: '0.65rem', color: 'white',
                                            }}
                                        >
                                            G
                                        </Box>
                                        Google Meet
                                    </Box>
                                </MenuItem>
                                <MenuItem value="ZOOM">
                                    <Box display="flex" alignItems="center" gap={1}>
                                        <Box
                                            sx={{
                                                width: 20, height: 20, borderRadius: '50%',
                                                background: platformMeta.ZOOM.gradient,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: '0.65rem', color: 'white',
                                            }}
                                        >
                                            Z
                                        </Box>
                                        Zoom
                                    </Box>
                                </MenuItem>
                            </Select>
                        </FormControl>

                        {/* Meeting Link */}
                        <TextField
                            id="meeting-link"
                            label="Meeting Link *"
                            placeholder={platform === 'GOOGLE_MEET' ? 'https://meet.google.com/...' : 'https://zoom.us/j/...'}
                            value={meetingLink}
                            onChange={(e) => setMeetingLink(e.target.value)}
                            fullWidth
                            variant="outlined"
                            size="small"
                            InputProps={{
                                startAdornment: <LinkIcon sx={{ mr: 1, color: 'text.disabled' }} />,
                            }}
                        />

                        {/* Date/Time using MUI X Date Pickers */}
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <DateTimePicker
                                label="Date & Time *"
                                value={scheduledAt}
                                onChange={(newValue) => setScheduledAt(newValue)}
                                slotProps={{
                                    textField: {
                                        id: 'meeting-datetime',
                                        fullWidth: true,
                                        variant: 'outlined',
                                        size: 'small',
                                    },
                                }}
                            />
                        </LocalizationProvider>

                        {/* Duration */}
                        <FormControl fullWidth size="small">
                            <InputLabel>Duration</InputLabel>
                            <Select
                                id="meeting-duration"
                                value={durationMinutes}
                                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                                label="Duration"
                            >
                                {DURATION_OPTIONS.map((d) => (
                                    <MenuItem key={d} value={d}>
                                        {d >= 60 ? `${d / 60}h${d % 60 ? ` ${d % 60}m` : ''}` : `${d} min`}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <Divider sx={{ borderColor: isDark ? 'rgba(59, 130, 246, 0.12)' : '#e2e8f0' }} />

                        {/* Members Selection */}
                        {projectId && (
                            <Box>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                    <Typography variant="subtitle2" fontWeight={600}>
                                        <GroupsIcon sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'text-bottom' }} />
                                        Invite Members
                                    </Typography>
                                    <FormControlLabel
                                        control={
                                            <Switch
                                                checked={selectAll}
                                                onChange={handleSelectAllToggle}
                                                size="small"
                                                sx={{
                                                    '& .MuiSwitch-switchBase.Mui-checked': { color: '#3b82f6' },
                                                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: '#3b82f6' },
                                                }}
                                            />
                                        }
                                        label={<Typography variant="caption" fontWeight={600}>Select All</Typography>}
                                    />
                                </Box>

                                {loadingMembers ? (
                                    <Box display="flex" justifyContent="center" py={2}>
                                        <CircularProgress size={24} />
                                    </Box>
                                ) : projectMembers.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">
                                        No members found for this project.
                                    </Typography>
                                ) : (
                                    <FormControl fullWidth size="small">
                                        <InputLabel>Members</InputLabel>
                                        <Select
                                            id="meeting-members"
                                            multiple
                                            value={selectedMemberIds}
                                            onChange={(e) => {
                                                const val = e.target.value as string[];
                                                setSelectedMemberIds(val);
                                                setSelectAll(val.length === projectMembers.length);
                                            }}
                                            input={<OutlinedInput label="Members" />}
                                            renderValue={(selected) =>
                                                `${selected.length} member${selected.length === 1 ? '' : 's'} selected`
                                            }
                                        >
                                            {projectMembers.map((m) => (
                                                <MenuItem key={m.id} value={m.id}>
                                                    <Checkbox checked={selectedMemberIds.includes(m.id)} size="small" />
                                                    <Avatar
                                                        src={m.avatarUrl || undefined}
                                                        sx={{ width: 24, height: 24, mr: 1, fontSize: '0.7rem', bgcolor: '#3b82f6' }}
                                                    >
                                                        {getInitials(m.firstName, m.lastName)}
                                                    </Avatar>
                                                    <MuiListItemText
                                                        primary={`${m.firstName} ${m.lastName}`}
                                                        secondary={m.projectRole.replace('_', ' ')}
                                                        primaryTypographyProps={{ fontSize: '0.85rem' }}
                                                        secondaryTypographyProps={{ fontSize: '0.7rem' }}
                                                    />
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}

                                {/* Selected members preview */}
                                {selectedMemberIds.length > 0 && (
                                    <Box display="flex" flexWrap="wrap" gap={0.5} mt={1}>
                                        {selectedMemberIds.map((id) => {
                                            const member = projectMembers.find((m) => m.id === id);
                                            if (!member) return null;
                                            return (
                                                <Chip
                                                    key={id}
                                                    label={`${member.firstName} ${member.lastName}`}
                                                    size="small"
                                                    onDelete={() => handleMemberToggle(id)}
                                                    avatar={
                                                        <Avatar src={member.avatarUrl || undefined} sx={{ width: 20, height: 20 }}>
                                                            {getInitials(member.firstName, member.lastName)}
                                                        </Avatar>
                                                    }
                                                    sx={{
                                                        bgcolor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                                                        color: isDark ? '#93c5fd' : '#1e40af',
                                                        fontSize: '0.75rem',
                                                        '& .MuiChip-deleteIcon': {
                                                            color: isDark ? '#94a3b8' : '#64748b',
                                                            '&:hover': { color: '#ef4444' },
                                                        },
                                                    }}
                                                />
                                            );
                                        })}
                                    </Box>
                                )}
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => setDialogOpen(false)}
                        sx={{ textTransform: 'none', color: 'text.secondary' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        id="submit-meeting-btn"
                        variant="contained"
                        onClick={handleSubmit}
                        disabled={saving}
                        sx={{
                            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                            fontWeight: 600,
                            textTransform: 'none',
                            borderRadius: 2,
                            px: 3,
                            '&:hover': {
                                background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                            },
                        }}
                    >
                        {saving ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Schedule Meeting'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Snackbar */}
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
                    sx={{ borderRadius: 2 }}
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default Meetings;
