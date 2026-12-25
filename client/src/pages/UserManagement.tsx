import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Paper, Table, TableHead, TableBody, TableRow, TableCell,
    TableContainer, Chip, Alert, Snackbar, Button, Dialog, DialogTitle,
    DialogContent, DialogActions, TextField, FormControl, InputLabel, Select,
    MenuItem, Stack, CircularProgress, IconButton, Tooltip, InputAdornment
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import DeleteIcon from '@mui/icons-material/Delete';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SearchIcon from '@mui/icons-material/Search';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useSelector } from 'react-redux';
import type { AxiosError } from 'axios';
import api from '../services/api';
import { formatDate, formatDateTime } from '../utils/formatDate';
import type { RootState } from '../store/store';
import {
    ALL_ROLE_OPTIONS,
    ROLES,
    getRoleColor,
    getRoleLabel,
    isAdmin,
} from '../constants/roles';

interface UserRow {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    roleLabel?: string;
    isActive: boolean;
    isOnboarded?: boolean;
    employeeId?: string | null;
    roleCode?: string | null;
    lastLogin: string | null;
}

interface EmployeeRow {
    id: string;
    employeeId: string;
    email: string;
    userId: string | null;
    isClaimed: boolean;
    activeRole: string | null;
    roleLabel: string;
    activeRoleCode: string | null;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        globalRole: string;
        roleLabel: string;
        isActive: boolean;
        lastLogin: string | null;
        totalAppMinutes?: number;
    } | null;
}

const formatAppHours = (minutes: number = 0): string => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
};

const UserManagement: React.FC = () => {
    const currentUser = useSelector((state: RootState) => state.auth.user);
    const userIsAdmin = isAdmin(currentUser?.globalRole);

    const [users, setUsers] = useState<UserRow[]>([]);
    const [employees, setEmployees] = useState<EmployeeRow[]>([]);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Add Employee Dialog
    const [addOpen, setAddOpen] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newRole, setNewRole] = useState<string>(ROLES.DEVELOPER);
    const [saving, setSaving] = useState(false);
    const [createdIds, setCreatedIds] = useState<{ email: string; employeeId: string; roleCode: string; roleLabel: string } | null>(null);

    // Change Role Dialog
    const [roleDialogEmployee, setRoleDialogEmployee] = useState<EmployeeRow | null>(null);
    const [selectedRole, setSelectedRole] = useState<string>(ROLES.DEVELOPER);
    const [roleError, setRoleError] = useState('');

    // Delete Employee/User Dialog
    const [employeeToDelete, setEmployeeToDelete] = useState<EmployeeRow | null>(null);

    // App Logged Hours Dialog
    const [hoursDialogEmployee, setHoursDialogEmployee] = useState<EmployeeRow | null>(null);

    // Admin Search & Role Filter
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('ALL');

    const fetchData = useCallback(async () => {
        try {
            if (userIsAdmin) {
                const [empRes, userRes] = await Promise.all([
                    api.get('/users/employees'),
                    api.get('/users'),
                ]);
                setEmployees(empRes.data);
                setUsers(userRes.data);
            } else {
                const userRes = await api.get('/users');
                setUsers(userRes.data);
            }
            setError('');
        } catch (err) {
            console.error('Error fetching users:', err);
            setError('Failed to load users. You may not have permission.');
        }
    }, [userIsAdmin]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleCreateEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
            const res = await api.post('/users/employees', {
                email: newEmail.trim(),
                role: newRole,
            });
            setCreatedIds({
                email: res.data.email,
                employeeId: res.data.employeeId,
                roleCode: res.data.activeRoleCode,
                roleLabel: res.data.roleLabel,
            });
            setNewEmail('');
            setNewRole(ROLES.DEVELOPER);
            setSuccessMessage(`Issued ${res.data.employeeId} / ${res.data.activeRoleCode} for ${res.data.email}`);
            await fetchData();
        } catch (err: unknown) {
            const msg = (err as AxiosError<{ message?: string }>)?.response?.data?.message || 'Failed to create employee';
            setError(msg);
        } finally {
            setSaving(false);
        }
    };

    const openRoleDialog = (emp: EmployeeRow) => {
        setRoleDialogEmployee(emp);
        setSelectedRole(emp.activeRole || ROLES.DEVELOPER);
        setRoleError('');
    };

    const handleChangeRole = async () => {
        if (!roleDialogEmployee) return;
        setSaving(true);
        setRoleError('');
        try {
            const res = await api.put(`/users/employees/${roleDialogEmployee.id}/role`, {
                role: selectedRole,
            });
            setSuccessMessage(
                `Updated ${res.data.employeeId} to ${res.data.roleLabel} (${res.data.activeRoleCode})`
            );
            setRoleDialogEmployee(null);
            await fetchData();
        } catch (err: unknown) {
            const msg = (err as AxiosError<{ message?: string }>)?.response?.data?.message || 'Failed to change role';
            setRoleError(msg);
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!employeeToDelete) return;
        setError('');
        try {
            await api.delete(`/users/employees/${employeeToDelete.id}`);
            const displayName = employeeToDelete.user
                ? `${employeeToDelete.user.firstName} ${employeeToDelete.user.lastName}`
                : employeeToDelete.email;
            setSuccessMessage(`Deleted ${displayName} (${employeeToDelete.employeeId})`);
            await fetchData();
        } catch (err: unknown) {
            const msg = (err as AxiosError<{ message?: string }>)?.response?.data?.message || 'Failed to delete user';
            setError(msg);
        } finally {
            setEmployeeToDelete(null);
        }
    };

    const filteredEmployees = employees.filter((emp) => {
        const matchesRole = roleFilter === 'ALL' || emp.activeRole === roleFilter;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return matchesRole;
        const fullName = emp.user ? `${emp.user.firstName} ${emp.user.lastName}`.toLowerCase() : '';
        return (
            matchesRole &&
            (fullName.includes(q) ||
                emp.email.toLowerCase().includes(q) ||
                emp.employeeId.toLowerCase().includes(q) ||
                (emp.activeRoleCode || '').toLowerCase().includes(q))
        );
    });

    return (
        <Box>
            <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} mb={3}>
                <Box display="flex" alignItems="center" gap={1}>
                    <PersonIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="primary" />
                    <Typography
                        variant="h4"
                        fontWeight="bold"
                        color="primary"
                        sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                    >
                        {userIsAdmin ? 'Employees & Users' : 'All Users'}
                    </Typography>
                </Box>
                {userIsAdmin && (
                    <Button
                        variant="contained"
                        startIcon={<PersonAddIcon />}
                        onClick={() => { setCreatedIds(null); setAddOpen(true); }}
                    >
                        Add Employee
                    </Button>
                )}
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {userIsAdmin && (
                <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField
                        size="small"
                        placeholder="Search by name, email, Employee ID, or Role ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ flex: '1 1 280px' }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon fontSize="small" color="action" />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel>Filter by Role</InputLabel>
                        <Select
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            label="Filter by Role"
                        >
                            <MenuItem value="ALL">All Roles</MenuItem>
                            {ALL_ROLE_OPTIONS.map((opt) => (
                                <MenuItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto', whiteSpace: 'nowrap' }}>
                        {filteredEmployees.length} of {employees.length} users
                    </Typography>
                </Paper>
            )}

            {userIsAdmin ? (
                <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                    <Table sx={{ minWidth: 780 }}>
                        <TableHead sx={{ bgcolor: 'primary.main' }}>
                            <TableRow>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Employee</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Email</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Employee ID</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Role ID</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Role</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Status</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Last Login</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredEmployees.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} align="center">
                                        <Typography color="text.secondary" py={3}>
                                            {employees.length === 0
                                                ? 'No employees provisioned yet. Click “Add Employee” to generate IDs.'
                                                : 'No users match your search or role filter.'}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredEmployees.map((emp) => (
                                    <TableRow key={emp.id} hover>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>
                                                {emp.user ? `${emp.user.firstName} ${emp.user.lastName}` : 'Pending signup'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>{emp.email}</TableCell>
                                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{emp.employeeId}</TableCell>
                                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{emp.activeRoleCode || '—'}</TableCell>
                                        <TableCell>
                                            {emp.activeRole && (
                                                <Chip
                                                    label={getRoleLabel(emp.activeRole)}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: getRoleColor(emp.activeRole),
                                                        color: 'white',
                                                        fontWeight: 600,
                                                    }}
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={emp.isClaimed ? (emp.user?.isActive === false ? 'Deactivated' : 'Active') : 'Pending Onboarding'}
                                                size="small"
                                                color={emp.isClaimed ? (emp.user?.isActive === false ? 'error' : 'success') : 'warning'}
                                                variant="outlined"
                                            />
                                        </TableCell>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            <Box display="inline-flex" alignItems="center" gap={1}>
                                                <Typography variant="body2">
                                                    {emp.user?.lastLogin ? formatDateTime(emp.user.lastLogin) : 'Never'}
                                                </Typography>
                                                {emp.user && (
                                                    <Tooltip title={`Logged hours on app: ${formatAppHours(emp.user.totalAppMinutes)} (click for details)`}>
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            onClick={() => setHoursDialogEmployee(emp)}
                                                            aria-label="View logged hours"
                                                        >
                                                            <AccessTimeIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </Box>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Box display="inline-flex" alignItems="center" gap={1}>
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    startIcon={<SwapHorizIcon />}
                                                    onClick={() => openRoleDialog(emp)}
                                                >
                                                    Change Role
                                                </Button>
                                                <Tooltip title={emp.userId === currentUser?.id ? 'Cannot delete yourself' : 'Delete User'}>
                                                    <span>
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            disabled={emp.userId === currentUser?.id}
                                                            onClick={() => setEmployeeToDelete(emp)}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </span>
                                                </Tooltip>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                    <Table sx={{ minWidth: 650 }}>
                        <TableHead sx={{ bgcolor: 'primary.main' }}>
                            <TableRow>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>User</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Email</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Employee ID</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Role ID</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Current Role</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Last Login</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {users.map((user) => (
                                <TableRow key={user.id} hover>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight="600">
                                            {user.firstName} {user.lastName}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell sx={{ fontFamily: 'monospace' }}>{user.employeeId || '—'}</TableCell>
                                    <TableCell sx={{ fontFamily: 'monospace' }}>{user.roleCode || '—'}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={user.roleLabel || getRoleLabel(user.globalRole)}
                                            size="small"
                                            sx={{
                                                bgcolor: getRoleColor(user.globalRole),
                                                color: 'white',
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Add Employee Dialog */}
            <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Add Employee
                </DialogTitle>
                <Box component="form" onSubmit={handleCreateEmployee}>
                    <DialogContent sx={{ mt: 1 }}>
                        <Stack spacing={2}>
                            {createdIds && (
                                <Alert severity="success">
                                    <Typography variant="body2" fontWeight={600} gutterBottom>
                                        Share these IDs with {createdIds.email}:
                                    </Typography>
                                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                        Employee ID: <strong>{createdIds.employeeId}</strong>
                                    </Typography>
                                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                        Role ID ({createdIds.roleLabel}): <strong>{createdIds.roleCode}</strong>
                                    </Typography>
                                </Alert>
                            )}
                            <TextField
                                label="Employee Email"
                                type="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                fullWidth
                                required
                            />
                            <FormControl fullWidth>
                                <InputLabel>Role</InputLabel>
                                <Select
                                    value={newRole}
                                    onChange={(e) => setNewRole(e.target.value)}
                                    label="Role"
                                >
                                    {ALL_ROLE_OPTIONS.map((opt) => (
                                        <MenuItem key={opt.value} value={opt.value}>
                                            {opt.label} ({opt.prefix})
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 2 }}>
                        <Button onClick={() => setAddOpen(false)}>Close</Button>
                        <Button type="submit" variant="contained" disabled={saving || !newEmail.trim()}>
                            {saving ? <CircularProgress size={20} color="inherit" /> : 'Generate IDs'}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* Change Role Dialog */}
            <Dialog open={!!roleDialogEmployee} onClose={() => setRoleDialogEmployee(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Change Role — {roleDialogEmployee?.employeeId}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={2}>
                        <Typography variant="body2" color="text.secondary">
                            {roleDialogEmployee?.email} (Current: {roleDialogEmployee?.roleLabel} — {roleDialogEmployee?.activeRoleCode})
                        </Typography>
                        {roleError && <Alert severity="error">{roleError}</Alert>}
                        <FormControl fullWidth>
                            <InputLabel>New Role</InputLabel>
                            <Select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                label="New Role"
                            >
                                {ALL_ROLE_OPTIONS.map((opt) => (
                                    <MenuItem key={opt.value} value={opt.value}>
                                        {opt.label} ({opt.prefix})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <Typography variant="caption" color="text.secondary">
                            Updates global role, active Role ID (restoring a previous Role ID if returning to an earlier role), and memberships on unfinished projects.
                        </Typography>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setRoleDialogEmployee(null)}>Cancel</Button>
                    <Button onClick={handleChangeRole} variant="contained" disabled={saving}>
                        {saving ? <CircularProgress size={20} color="inherit" /> : 'Save Role'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* App Logged Hours Dialog */}
            <Dialog open={!!hoursDialogEmployee} onClose={() => setHoursDialogEmployee(null)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    App Activity — {hoursDialogEmployee?.user
                        ? `${hoursDialogEmployee.user.firstName} ${hoursDialogEmployee.user.lastName}`
                        : hoursDialogEmployee?.email}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="caption" color="text.secondary">
                                Last Login
                            </Typography>
                            <Typography variant="body1" fontWeight={600}>
                                {hoursDialogEmployee?.user?.lastLogin
                                    ? formatDateTime(hoursDialogEmployee.user.lastLogin)
                                    : 'Never'}
                            </Typography>
                        </Box>
                        <Box>
                            <Typography variant="caption" color="text.secondary">
                                Total Time Spent on App
                            </Typography>
                            <Typography variant="h5" fontWeight={700} color="primary" sx={{ fontFamily: 'monospace' }}>
                                {formatAppHours(hoursDialogEmployee?.user?.totalAppMinutes)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Tracks active time spent logged in to the application (separate from task work logs).
                            </Typography>
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setHoursDialogEmployee(null)}>Close</Button>
                </DialogActions>
            </Dialog>

            <ConfirmDialog
                open={!!employeeToDelete}
                title="Delete User"
                content={
                    <>
                        <Typography variant="body1" paragraph>
                            Are you sure you want to permanently delete{' '}
                            <strong>
                                {employeeToDelete?.user
                                    ? `${employeeToDelete.user.firstName} ${employeeToDelete.user.lastName}`
                                    : employeeToDelete?.email}
                            </strong>{' '}
                            ({employeeToDelete?.employeeId})?
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Their Employee ID, Role ID, and account access will be removed. Projects, tasks, bugs, and meetings they created will be reassigned to you.
                        </Typography>
                    </>
                }
                confirmText="Delete User"
                isDangerous
                onConfirm={handleConfirmDelete}
                onClose={() => setEmployeeToDelete(null)}
            />

            <Snackbar
                open={!!successMessage}
                autoHideDuration={6000}
                onClose={() => setSuccessMessage('')}
            >
                <Alert onClose={() => setSuccessMessage('')} severity="success">
                    {successMessage}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default UserManagement;
