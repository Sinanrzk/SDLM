import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Paper, Table, TableHead, TableBody, TableRow, TableCell,
    TableContainer, Chip, Select, MenuItem, FormControl,
    Alert, Snackbar
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { formatDate } from '../utils/formatDate';

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    isActive: boolean;
    lastLogin: string | null;
}

const roleColors: Record<string, string> = {
    ADMIN: '#c13326ff',
    PROJECT_MANAGER: '#9d274bff',
    DEVELOPER: '#667eea',
    TESTER: '#f59e0b',
    USER: '#9e9e9e',
};

const UserManagement: React.FC = () => {
    const { user: currentUser } = useSelector((state: RootState) => state.auth);
    const isPMorAdmin = currentUser?.globalRole === 'ADMIN' || currentUser?.globalRole === 'PROJECT_MANAGER';
    const [users, setUsers] = useState<User[]>([]);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            // setLoading(true);
            const response = await api.get('/users');
            setUsers(response.data);
            setError('');
        } catch (err: any) {
            console.error('Error fetching users:', err);
            setError('Failed to load users. You may not have permission.');
        } finally {
            // setLoading(false);
        }
    };

    const handleRoleChange = async (userId: string, newRole: string) => {
        try {
            await api.put(`/users/${userId}/role`, { role: newRole });
            setUsers(users.map(u => u.id === userId ? { ...u, globalRole: newRole } : u));
            setSuccessMessage('User role updated successfully');
        } catch (err: any) {
            console.error('Error updating role:', err);
            setError(err.response?.data?.message || 'Failed to update role');
        }
    };



    return (
        <Box>
            <Box display="flex" alignItems="center" gap={1} mb={3}>
                <PersonIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="primary" />
                <Typography
                    variant="h4"
                    fontWeight="bold"
                    color="primary"
                    sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                >
                    User Management
                </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                <Table sx={{ minWidth: 650 }}>
                    <TableHead sx={{ bgcolor: 'primary.main' }}>
                        <TableRow>
                            <TableCell sx={{ color: 'white', fontWeight: 600 }}>User</TableCell>
                            <TableCell sx={{ color: 'white', fontWeight: 600 }}>Email</TableCell>
                            <TableCell sx={{ color: 'white', fontWeight: 600 }}>Current Role</TableCell>
                            <TableCell sx={{ color: 'white', fontWeight: 600 }}>Last Login</TableCell>
                            {isPMorAdmin && <TableCell sx={{ color: 'white', fontWeight: 600 }}>Actions</TableCell>}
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
                                <TableCell>
                                    <Chip
                                        label={user.globalRole.replace('_', ' ')}
                                        size="small"
                                        sx={{
                                            bgcolor: roleColors[user.globalRole] || 'grey.500',
                                            color: 'white'
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                                </TableCell>
                                {isPMorAdmin && (
                                    <TableCell>
                                        <FormControl size="small">
                                            <Select
                                                value={user.globalRole}
                                                onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                                sx={{ minWidth: 150 }}
                                                disabled={user.id === currentUser?.id}
                                            >
                                                {['ADMIN', 'PROJECT_MANAGER', 'DEVELOPER', 'TESTER', 'USER'].map((role) => (
                                                    <MenuItem key={role} value={role}>
                                                        {role.replace('_', ' ')}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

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
