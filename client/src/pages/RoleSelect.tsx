import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginSuccess } from '../store/slices/authSlice';
import api from '../services/api';
import {
    Box,
    Typography,
    Paper,
    Button,
    CircularProgress,
    Alert,
} from '@mui/material';
import CodeIcon from '@mui/icons-material/Code';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import BugReportIcon from '@mui/icons-material/BugReport';

const roles = [
    {
        value: 'PROJECT_MANAGER',
        label: 'Project Manager',
        icon: <ManageAccountsIcon sx={{ fontSize: 48 }} />,
        gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    },
    {
        value: 'DEVELOPER',
        label: 'Developer',
        icon: <CodeIcon sx={{ fontSize: 48 }} />,
        gradient: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
    },
    {
        value: 'TESTER',
        label: 'Tester',
        icon: <BugReportIcon sx={{ fontSize: 48 }} />,
        gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
    },
];

const RoleSelect: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [selectedRole, setSelectedRole] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleConfirm = async () => {
        if (!selectedRole) return;
        setLoading(true);
        setError(null);
        try {
            const response = await api.put('/users/profile/role', { role: selectedRole });
            dispatch(loginSuccess({ user: response.data.user, accessToken: response.data.accessToken }));
            navigate('/');
        } catch (err: unknown) {
            const msg = (err as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Failed to set role';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                background: 'linear-gradient(135deg, #0a1628 0%, #0f2137 50%, #152a46 100%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                p: 3,
            }}
        >
            <Typography
                variant="h4"
                fontWeight="bold"
                sx={{ color: '#f1f5f9', mb: 1, textAlign: 'center' }}
            >
                Select Your Role
            </Typography>
            <Typography
                variant="body1"
                sx={{ color: '#94a3b8', mb: 5, textAlign: 'center', maxWidth: 480 }}
            >
                Pick your role in the project to set up your access and workspace.
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 3, maxWidth: 600, width: '100%' }}>
                    {error}
                </Alert>
            )}

            <Box
                sx={{
                    display: 'flex',
                    gap: 3,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    maxWidth: 900,
                    mb: 5,
                }}
            >
                {roles.map((role) => {
                    const isSelected = selectedRole === role.value;
                    return (
                        <Paper
                            key={role.value}
                            onClick={() => setSelectedRole(role.value)}
                            sx={{
                                width: { xs: '100%', sm: 260 },
                                p: { xs: 3, sm: 4 },
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                textAlign: 'center',
                                gap: 2,
                                background: isSelected
                                    ? 'rgba(59, 130, 246, 0.12)'
                                    : 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)',
                                border: isSelected
                                    ? '2px solid #3b82f6'
                                    : '1px solid rgba(59, 130, 246, 0.15)',
                                boxShadow: isSelected
                                    ? '0 0 30px rgba(59, 130, 246, 0.25)'
                                    : '0 4px 20px rgba(0, 0, 0, 0.3)',
                                transition: 'all 0.25s ease',
                                transform: isSelected ? 'scale(1.04)' : 'scale(1)',
                                '&:hover': {
                                    border: '2px solid rgba(59, 130, 246, 0.5)',
                                    transform: 'scale(1.04)',
                                    boxShadow: '0 8px 30px rgba(59, 130, 246, 0.2)',
                                },
                            }}
                        >
                            <Box
                                sx={{
                                    width: 80,
                                    height: 80,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: role.gradient,
                                    color: '#fff',
                                    boxShadow: `0 4px 15px ${isSelected ? 'rgba(59,130,246,0.4)' : 'rgba(0,0,0,0.3)'}`,
                                }}
                            >
                                {role.icon}
                            </Box>
                            <Typography variant="h6" fontWeight="bold" sx={{ color: '#f1f5f9' }}>
                                {role.label}
                            </Typography>
                        </Paper>
                    );
                })}
            </Box>

            <Button
                variant="contained"
                size="large"
                disabled={!selectedRole || loading}
                onClick={handleConfirm}
                sx={{
                    px: 6,
                    py: 1.5,
                    borderRadius: 3,
                    fontWeight: 'bold',
                    fontSize: '1rem',
                    background: selectedRole
                        ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                        : undefined,
                    boxShadow: selectedRole
                        ? '0 4px 20px rgba(59,130,246,0.4)'
                        : undefined,
                    '&:hover': {
                        background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    },
                }}
            >
                {loading ? <CircularProgress size={24} sx={{ color: '#fff' }} /> : 'Continue'}
            </Button>
        </Box>
    );
};

export default RoleSelect;
