import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Select, MenuItem, FormControl, InputLabel, Table, TableHead,
    TableBody, TableRow, TableCell, IconButton, Paper, TableContainer,
    Avatar, Stack, Card, CardContent, InputAdornment, Alert, Chip,
    Checkbox, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
    useTheme
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import GroupIcon from '@mui/icons-material/Group';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import Skeleton from '@mui/material/Skeleton';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import api from '../services/api';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import usePresence from '../hooks/usePresence';

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    isActive: boolean;
    createdAt: string;
}

interface Project {
    id: string;
    name: string;
    projectCode: string;
}

interface ProjectMember {
    id: string;
    userId: string;
    projectId: string;
    role: string;
    user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        avatarUrl: string | null;
    };
}

const roleColors: Record<string, string> = {
    PROJECT_MANAGER: '#667eea',
    DEVELOPER: '#11998e',
    TESTER: '#f59e0b',
};

const statusColor: Record<string, string> = { online: 'success.main', away: 'warning.main', offline: 'text.disabled' };
const statusLabel: Record<string, string> = { online: 'Online', away: 'Away', offline: 'Offline' };

const Team: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedProject, setSelectedProject] = useState<string>('');
    const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [memberSearchQuery, setMemberSearchQuery] = useState('');
    const [removeDialog, setRemoveDialog] = useState<{ open: boolean; member: ProjectMember | null }>({
        open: false, member: null,
    });
    const [reassignToId, setReassignToId] = useState('');
    const [accessDenied, setAccessDenied] = useState(false);
    const navigate = useNavigate();
    const { projectId: routeProjectId } = useParams<{ projectId: string }>();
    const { isOnline } = usePresence();
    const { user: currentUser } = useSelector((state: RootState) => state.auth);
    const isPMorAdmin = currentUser?.globalRole === 'ADMIN' || currentUser?.globalRole === 'PROJECT_MANAGER';
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const [timeLogMember, setTimeLogMember] = useState<ProjectMember | null>(null);
    const [memberWorkLogs, setMemberWorkLogs] = useState<{ taskWorkLogs: { id: string; durationMinutes?: number; task?: { id: string; title: string }; createdAt: string }[]; bugWorkLogs: { id: string; durationMinutes?: number; bug?: { id: string; title: string }; createdAt: string }[] }>({ taskWorkLogs: [], bugWorkLogs: [] });
    const [loadingWorkLogs, setLoadingWorkLogs] = useState(false);

    const fetchUsers = useCallback(async () => {
        try {
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    }, []);

    const fetchProjects = useCallback(async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
            if (routeProjectId) {
                setSelectedProject(routeProjectId);
            } else if (response.data.length > 0 && !selectedProject) {
                setSelectedProject(response.data[0].id);
            }
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }, [routeProjectId, selectedProject]);

    const fetchProjectMembers = useCallback(async (projectId: string) => {
        try {
            const response = await api.get(`/users/project/${projectId}/members`);
            setProjectMembers(response.data);
            setAccessDenied(false);
        } catch (error: unknown) {
            const axiosErr = error as import('axios').AxiosError<{message?: string}>;
            if (axiosErr.response?.status === 403) {
                setAccessDenied(true);
                setProjectMembers([]);
            } else {
                console.error('Error fetching members:', error);
            }
        }
    }, []);

    useEffect(() => {
        fetchUsers();
        fetchProjects();
    }, [fetchUsers, fetchProjects]);

    useEffect(() => {
        if (selectedProject) {
            fetchProjectMembers(selectedProject);
        }
    }, [selectedProject, fetchProjectMembers]);

    const handleAddMembers = async () => {
        if (selectedUserIds.length === 0 || !selectedProject) return;

        try {
            await api.post(`/users/project/${selectedProject}/members/bulk`, { userIds: selectedUserIds });
            fetchProjectMembers(selectedProject);
            setOpenDialog(false);
            setSelectedUserIds([]);
            setMemberSearchQuery('');
        } catch (error: unknown) {
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error adding members';
            alert(msg);
        }
    };

    const handleToggleUser = (userId: string) => {
        setSelectedUserIds(prev =>
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };



    const openRemoveDialog = (member: ProjectMember) => {
        setRemoveDialog({ open: true, member });
        setReassignToId('');
    };

    const closeRemoveDialog = () => {
        setRemoveDialog({ open: false, member: null });
        setReassignToId('');
    };

    const handleRemoveMember = async () => {
        if (!removeDialog.member) return;
        try {
            await api.delete(`/users/project-member/${removeDialog.member.id}`, {
                data: { reassignToId: reassignToId || null },
            });
            fetchProjectMembers(selectedProject);
            closeRemoveDialog();
        } catch (error: unknown) {
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error removing member';
            alert(msg);
        }
    };

    const availableUsers = users.filter(
        u => !projectMembers.some(m => m.userId === u.id)
    );

    const filteredMembers = projectMembers.filter(m =>
        m.user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.user.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.user.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleOpenTimeLog = async (member: ProjectMember) => {
        setTimeLogMember(member);
        setLoadingWorkLogs(true);
        try {
            const res = await api.get(`/users/${member.user.id}/worklogs?projectId=${selectedProject}`);
            setMemberWorkLogs(res.data);
        } catch (error) {
            console.error('Error fetching member work logs:', error);
        } finally {
            setLoadingWorkLogs(false);
        }
    };

    const formatDuration = (minutes: number) => {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        return `${h > 0 ? `${h}h ` : ''}${m}m`;
    };

    const formatDate = (isoString: string) => {
        return new Date(isoString).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} flexDirection={{ xs: 'column', sm: 'row' }} gap={1} mb={3}>
                <Box display="flex" alignItems="center" gap={1}>
                    <GroupIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="primary" />
                    <Typography variant="h4" fontWeight="bold" color="primary" sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
                        Team Members
                    </Typography>
                </Box>
            </Box>

            {/* Access Denied Message */}
            {accessDenied && (
                <Alert
                    severity="warning"
                    sx={{ mb: 3 }}
                    action={
                        <Button color="inherit" size="small" onClick={() => navigate('/')}>
                            Go to Dashboard
                        </Button>
                    }
                >
                    You don't have permission to view team members for this project.
                </Alert>
            )}

            {/* Project Selector and Search */}
            <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }}>
                <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
                    {!routeProjectId && (
                        <FormControl sx={{ minWidth: { xs: '100%', sm: 250 } }}>
                            <InputLabel>Select Project</InputLabel>
                            <Select
                                value={selectedProject}
                                onChange={(e) => setSelectedProject(e.target.value)}
                                label="Select Project"
                            >
                                {projects.map(p => (
                                    <MenuItem key={p.id} value={p.id}>
                                        {p.name} ({p.projectCode})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}
                    <TextField
                        placeholder="Search members..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        size="small"
                        sx={{ minWidth: { xs: '100%', sm: 200 }, flex: { sm: 1 } }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <Box flex={{ xs: 'none', sm: 1 }} />
                    {isPMorAdmin && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setOpenDialog(true)}
                            disabled={!selectedProject || availableUsers.length === 0}
                            sx={{ whiteSpace: 'nowrap', width: { xs: '100%', sm: 'auto' } }}
                        >
                            Add Member
                        </Button>
                    )}
                </Box>
            </Paper>

            {/* Team Stats */}
            <Box display="flex" gap={2} mb={3} flexWrap="wrap">
                {['PROJECT_MANAGER', 'DEVELOPER', 'TESTER'].map(role => {
                    const count = projectMembers.filter(m => m.role === role).length;
                    return (
                        <Card key={role} sx={{ flex: { xs: '1 1 calc(50% - 8px)', sm: '1 1 150px' }, minWidth: { xs: 120, sm: 150 } }}>
                            <CardContent sx={{ py: 2, px: { xs: 1.5, sm: 2 } }}>
                                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                                    {role.replace('_', ' ')}
                                </Typography>
                                <Typography variant="h4" fontWeight="bold" color={roleColors[role]} sx={{ fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
                                    {count}
                                </Typography>
                            </CardContent>
                        </Card>
                    );
                })}
            </Box>

            {/* Members Table */}
            {selectedProject ? (
                <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                    <Table sx={{ minWidth: 600 }}>
                        <TableHead sx={{ bgcolor: 'primary.main' }}>
                            <TableRow>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Member</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Email</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Project Role</TableCell>
                                {isPMorAdmin && (
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }} align="right">Actions</TableCell>
                                )}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredMembers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center">
                                        <Typography color="text.secondary" py={4}>
                                            No team members assigned to this project
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredMembers.map((member) => (
                                    <TableRow key={member.id} hover>
                                        <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                                <Avatar sx={{ bgcolor: roleColors[member.role], width: 32, height: 32 }}>
                                                    {member.user.firstName[0]}{member.user.lastName[0]}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" fontWeight="500">
                                                        {member.user.firstName} {member.user.lastName}
                                                    </Typography>
                                                    <Box display="flex" alignItems="center" gap={0.5}>
                                                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: statusColor[isOnline(member.user.id) ? 'online' : 'offline'] }} />
                                                        <Typography variant="caption" color="text.secondary">
                                                            {statusLabel[isOnline(member.user.id) ? 'online' : 'offline']}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                                {isPMorAdmin && (
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        onClick={() => handleOpenTimeLog(member)}
                                                        sx={{ ml: 1, textTransform: 'none', fontSize: '0.7rem', py: 0.25, px: 1, minWidth: 0 }}
                                                        startIcon={<AssessmentIcon sx={{ fontSize: '14px !important' }} />}
                                                    >
                                                        Time Log
                                                    </Button>
                                                )}
                                                <Button
                                                    size="small"
                                                    variant="text"
                                                    onClick={() => navigate(`/performance/member/${member.userId}`)}
                                                    sx={{ ml: 1, textTransform: 'none', fontSize: '0.7rem', py: 0.25, px: 1, minWidth: 0 }}
                                                    startIcon={<TrendingUpIcon />}
                                                >
                                                    View Performance
                                                </Button>
                                            </Box>
                                        </TableCell>
                                        <TableCell>{member.user.email}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={member.role.replace('_', ' ')}
                                                size="small"
                                                sx={{
                                                    bgcolor: roleColors[member.role] || 'grey.500',
                                                    color: 'white',
                                                    fontWeight: 500,
                                                }}
                                            />
                                        </TableCell>
                                        {isPMorAdmin && (
                                            <TableCell align="right">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => openRemoveDialog(member)}
                                                    color="error"
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <Typography color="text.secondary">
                        Select a project to view team members
                    </Typography>
                </Paper>
            )}

            {/* Add Members Dialog */}
            <Dialog open={openDialog} onClose={() => { setOpenDialog(false); setSelectedUserIds([]); setMemberSearchQuery(''); }} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Add Team Members
                </DialogTitle>
                <DialogContent sx={{ mt: 2, p: 0 }}>
                    <Box sx={{ px: 3, pt: 2 }}>
                        <TextField
                            placeholder="Search users..."
                            value={memberSearchQuery}
                            onChange={(e) => setMemberSearchQuery(e.target.value)}
                            size="small"
                            fullWidth
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon />
                                    </InputAdornment>
                                ),
                            }}
                        />
                        {selectedUserIds.length > 0 && (
                            <Typography variant="caption" color="primary" sx={{ mt: 1, display: 'block' }}>
                                {selectedUserIds.length} user{selectedUserIds.length > 1 ? 's' : ''} selected
                            </Typography>
                        )}
                    </Box>
                    <List sx={{ maxHeight: 350, overflow: 'auto', px: 1 }}>
                        {availableUsers
                            .filter(u =>
                                `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(memberSearchQuery.toLowerCase())
                            )
                            .map(u => (
                                <ListItem key={u.id} disablePadding>
                                    <ListItemButton onClick={() => handleToggleUser(u.id)} dense>
                                        <ListItemIcon sx={{ minWidth: 36 }}>
                                            <Checkbox
                                                edge="start"
                                                checked={selectedUserIds.includes(u.id)}
                                                tabIndex={-1}
                                                disableRipple
                                                color="primary"
                                            />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={`${u.firstName} ${u.lastName}`}
                                            secondary={`${u.globalRole.replace('_', ' ')} — ${u.email}`}
                                        />
                                    </ListItemButton>
                                </ListItem>
                            ))}
                        {availableUsers.filter(u =>
                            `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(memberSearchQuery.toLowerCase())
                        ).length === 0 && (
                                <Typography color="text.secondary" textAlign="center" py={3}>
                                    No available users found
                                </Typography>
                            )}
                    </List>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => { setOpenDialog(false); setSelectedUserIds([]); setMemberSearchQuery(''); }}>Cancel</Button>
                    <Button onClick={handleAddMembers} variant="contained" disabled={selectedUserIds.length === 0}>
                        Add {selectedUserIds.length > 0 ? `${selectedUserIds.length} Member${selectedUserIds.length > 1 ? 's' : ''}` : 'Members'}
                    </Button>
                </DialogActions>
            </Dialog>

            <ConfirmDialog
                open={removeDialog.open}
                title="Remove Team Member"
                content={
                    <Stack spacing={2}>
                        <Alert severity="error" variant="filled">
                            <strong>Warning:</strong> This action will permanently remove this member from the project.
                            All tasks and bugs assigned to them will be reassigned.
                        </Alert>

                        {removeDialog.member && (
                            <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                                <Typography variant="subtitle2" color="text.secondary">Member being removed:</Typography>
                                <Typography variant="h6" fontWeight="bold">
                                    {removeDialog.member.user.firstName} {removeDialog.member.user.lastName}
                                </Typography>
                                <Chip
                                    label={removeDialog.member.role.replace('_', ' ')}
                                    size="small"
                                    sx={{ mt: 0.5, bgcolor: roleColors[removeDialog.member.role], color: 'white' }}
                                />
                            </Box>
                        )}

                        <FormControl fullWidth>
                            <InputLabel>Reassign tasks & bugs to</InputLabel>
                            <Select
                                value={reassignToId}
                                onChange={(e) => setReassignToId(e.target.value)}
                                label="Reassign tasks & bugs to"
                            >
                                <MenuItem value="">
                                    <em>Leave unassigned</em>
                                </MenuItem>
                                {projectMembers
                                    .filter(m => m.id !== removeDialog.member?.id)
                                    .map(m => (
                                        <MenuItem key={m.userId} value={m.userId}>
                                            {m.user.firstName} {m.user.lastName} ({m.role.replace('_', ' ')})
                                        </MenuItem>
                                    ))}
                            </Select>
                        </FormControl>
                    </Stack>
                }
                confirmText="Confirm Remove"
                isDangerous
                requireInput={`${removeDialog.member?.user.firstName} ${removeDialog.member?.user.lastName}`}
                onConfirm={handleRemoveMember}
                onClose={closeRemoveDialog}
            />

            {/* Member Time Log Dialog */}
            <Dialog
                open={!!timeLogMember}
                onClose={() => setTimeLogMember(null)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle sx={{ bgcolor: isDark ? '#152a46' : '#1e293b', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AssessmentIcon />
                    Time Log Report — {timeLogMember?.user.firstName} {timeLogMember?.user.lastName}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    {loadingWorkLogs ? (
                        <Box>
                            <Skeleton variant="rectangular" height={60} sx={{ mb: 2, borderRadius: 1 }} />
                            <Skeleton variant="rectangular" height={120} sx={{ mb: 2, borderRadius: 1 }} />
                            <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
                        </Box>
                    ) : (() => {
                        const totalTaskMinutes = memberWorkLogs.taskWorkLogs.reduce((sum: number, l: { durationMinutes?: number }) => sum + (l.durationMinutes || 0), 0);
                        const totalBugMinutes = memberWorkLogs.bugWorkLogs.reduce((sum: number, l: { durationMinutes?: number }) => sum + (l.durationMinutes || 0), 0);
                        const totalMinutes = totalTaskMinutes + totalBugMinutes;
                        const hasAnyLogs = memberWorkLogs.taskWorkLogs.length > 0 || memberWorkLogs.bugWorkLogs.length > 0;

                        // Group task logs by task title
                        const taskGrouped: Record<string, { title: string; totalMinutes: number; entries: { id: string; durationMinutes?: number; task?: { id: string; title: string }; createdAt: string }[] }> = {};
                        memberWorkLogs.taskWorkLogs.forEach((log: { id: string; durationMinutes?: number; task?: { id: string; title: string }; createdAt: string }) => {
                            const key = log.task?.id || log.id;
                            if (!taskGrouped[key]) {
                                taskGrouped[key] = { title: log.task?.title || 'Unknown Task', totalMinutes: 0, entries: [] };
                            }
                            taskGrouped[key].totalMinutes += log.durationMinutes || 0;
                            taskGrouped[key].entries.push(log);
                        });

                        // Group bug logs by bug title
                        const bugGrouped: Record<string, { title: string; totalMinutes: number; entries: { id: string; durationMinutes?: number; bug?: { id: string; title: string }; createdAt: string }[] }> = {};
                        memberWorkLogs.bugWorkLogs.forEach((log: { id: string; durationMinutes?: number; bug?: { id: string; title: string }; createdAt: string }) => {
                            const key = log.bug?.id || log.id;
                            if (!bugGrouped[key]) {
                                bugGrouped[key] = { title: log.bug?.title || 'Unknown Bug', totalMinutes: 0, entries: [] };
                            }
                            bugGrouped[key].totalMinutes += log.durationMinutes || 0;
                            bugGrouped[key].entries.push(log);
                        });

                        if (!hasAnyLogs) {
                            return (
                                <Box textAlign="center" py={6}>
                                    <AssessmentIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
                                    <Typography variant="h6" color="text.secondary">No Report</Typography>
                                    <Typography variant="body2" color="text.disabled">
                                        No time has been logged by this member on this project yet.
                                    </Typography>
                                </Box>
                            );
                        }

                        return (
                            <Box>
                                {/* Total Project Hours Summary */}
                                <Paper sx={{
                                    p: 2.5, mb: 3, borderRadius: 2,
                                    bgcolor: isDark ? 'rgba(59, 130, 246, 0.08)' : '#f0f4ff',
                                    border: isDark ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid #c7d2fe',
                                }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="center">
                                        <Box>
                                            <Typography variant="body2" color="text.secondary" gutterBottom>Total Time on Project</Typography>
                                            <Typography variant="h4" fontWeight="bold" color={isDark ? '#60a5fa' : 'primary.main'}>
                                                {formatDuration(totalMinutes)}
                                            </Typography>
                                        </Box>
                                        <Box display="flex" gap={3}>
                                            <Box textAlign="center">
                                                <Typography variant="caption" color="text.secondary">Tasks</Typography>
                                                <Typography variant="h6" fontWeight="600" color="#11998e">
                                                    {formatDuration(totalTaskMinutes)}
                                                </Typography>
                                            </Box>
                                            <Box textAlign="center">
                                                <Typography variant="caption" color="text.secondary">Bugs</Typography>
                                                <Typography variant="h6" fontWeight="600" color="#e53e3e">
                                                    {formatDuration(totalBugMinutes)}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Box>
                                </Paper>

                                {/* Per-Task Breakdown */}
                                <Typography variant="subtitle1" fontWeight="700" mb={1.5} display="flex" alignItems="center" gap={1}>
                                    📋 Tasks ({Object.keys(taskGrouped).length})
                                </Typography>
                                {Object.keys(taskGrouped).length === 0 ? (
                                    <Typography variant="body2" color="text.secondary" mb={3} fontStyle="italic">No Report</Typography>
                                ) : (
                                    <Box mb={3}>
                                        {Object.values(taskGrouped).map((group, idx) => (
                                            <Paper key={idx} variant="outlined" sx={{ mb: 1.5, overflow: 'hidden', borderColor: isDark ? 'rgba(59, 130, 246, 0.15)' : undefined }}>
                                                <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5, bgcolor: isDark ? 'rgba(17, 153, 142, 0.08)' : '#f8fafc' }}>
                                                    <Typography variant="body2" fontWeight="600">{group.title}</Typography>
                                                    <Chip label={formatDuration(group.totalMinutes)} size="small" color="success" variant="outlined" sx={{ fontWeight: 700 }} />
                                                </Box>
                                                <Table size="small">
                                                    <TableBody>
                                                        {group.entries.map((log: { id: string; durationMinutes?: number; createdAt: string }) => (
                                                            <TableRow key={log.id}>
                                                                <TableCell sx={{ pl: 3 }}>{formatDate(log.createdAt)}</TableCell>
                                                                <TableCell align="right" sx={{ fontWeight: 500 }}>
                                                                    {log.durationMinutes ? formatDuration(log.durationMinutes) : 'In Progress...'}
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </Paper>
                                        ))}
                                    </Box>
                                )}

                                {/* Per-Bug Breakdown */}
                                <Typography variant="subtitle1" fontWeight="700" mb={1.5} display="flex" alignItems="center" gap={1}>
                                    🐛 Bugs ({Object.keys(bugGrouped).length})
                                </Typography>
                                {Object.keys(bugGrouped).length === 0 ? (
                                    <Typography variant="body2" color="text.secondary" fontStyle="italic">No Report</Typography>
                                ) : (
                                    <Box>
                                        {Object.values(bugGrouped).map((group, idx) => (
                                            <Paper key={idx} variant="outlined" sx={{ mb: 1.5, overflow: 'hidden', borderColor: isDark ? 'rgba(59, 130, 246, 0.15)' : undefined }}>
                                                <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.5, bgcolor: isDark ? 'rgba(229, 62, 62, 0.08)' : '#fff5f5' }}>
                                                    <Typography variant="body2" fontWeight="600">{group.title}</Typography>
                                                    <Chip label={formatDuration(group.totalMinutes)} size="small" color="error" variant="outlined" sx={{ fontWeight: 700 }} />
                                                </Box>
                                                <Table size="small">
                                                    <TableBody>
                                                        {group.entries.map((log: { id: string; durationMinutes?: number; createdAt: string }) => (
                                                            <TableRow key={log.id}>
                                                                <TableCell sx={{ pl: 3 }}>{formatDate(log.createdAt)}</TableCell>
                                                                <TableCell align="right" sx={{ fontWeight: 500 }}>
                                                                    {log.durationMinutes ? formatDuration(log.durationMinutes) : 'In Progress...'}
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </Paper>
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        );
                    })()}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setTimeLogMember(null)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Team;
