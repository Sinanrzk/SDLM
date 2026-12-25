import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { loginSuccess } from '../store/slices/authSlice';
import api from '../services/api';
import {
    Box,
    Typography,
    Paper,
    TextField,
    Button,
    CircularProgress,
    Alert,
    Stack,
    Link,
} from '@mui/material';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import type { AxiosError } from 'axios';
import type { RootState } from '../store/store';

const Onboarding: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useSelector((state: RootState) => state.auth);

    const [employeeId, setEmployeeId] = useState('');
    const [roleId, setRoleId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (user?.isOnboarded) {
        navigate('/', { replace: true });
        return null;
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await api.post('/users/onboarding', {
                employeeId: employeeId.trim().toUpperCase(),
                roleId: roleId.trim().toUpperCase(),
            });
            dispatch(loginSuccess({
                user: response.data.user,
                accessToken: response.data.accessToken,
            }));
            navigate('/', { replace: true });
        } catch (err: unknown) {
            const msg =
                (err as AxiosError<{ message?: string }>)?.response?.data?.message ||
                'Invalid Employee ID or Role ID';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            color: '#e2e8f0',
            '& fieldset': { borderColor: 'rgba(148, 163, 184, 0.25)' },
            '&:hover fieldset': { borderColor: 'rgba(59, 130, 246, 0.5)' },
            '&.Mui-focused fieldset': { borderColor: '#3b82f6' },
        },
        '& .MuiInputLabel-root': { color: '#94a3b8' },
        '& .MuiInputLabel-root.Mui-focused': { color: '#3b82f6' },
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                background: 'linear-gradient(135deg, #0a1628 0%, #0f2137 50%, #152a46 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 3,
            }}
        >
            <Paper
                sx={{
                    width: '100%',
                    maxWidth: 440,
                    p: { xs: 3.5, sm: 5 },
                    background: 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)',
                    border: '1px solid rgba(59, 130, 246, 0.2)',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(59, 130, 246, 0.15)',
                }}
            >
                <Box display="flex" justifyContent="center" mb={2}>
                    <Box
                        sx={{
                            width: 64,
                            height: 64,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                            color: '#fff',
                        }}
                    >
                        <BadgeOutlinedIcon sx={{ fontSize: 32 }} />
                    </Box>
                </Box>

                <Typography variant="h4" fontWeight="bold" sx={{ color: '#f1f5f9', mb: 1, textAlign: 'center' }}>
                    Verify Your Identity
                </Typography>
                <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3, textAlign: 'center' }}>
                    Enter the Employee ID and Role ID issued by your administrator for{' '}
                    <Box component="span" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                        {user?.email}
                    </Box>
                    .
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2.5 }}>
                        {error}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                    <Stack spacing={2}>
                        <TextField
                            label="Employee ID"
                            placeholder="e.g. EMP-0001"
                            value={employeeId}
                            onChange={(e) => setEmployeeId(e.target.value)}
                            fullWidth
                            required
                            sx={inputSx}
                            autoComplete="off"
                        />
                        <TextField
                            label="Role ID"
                            placeholder="e.g. DEV-0001"
                            value={roleId}
                            onChange={(e) => setRoleId(e.target.value)}
                            fullWidth
                            required
                            sx={inputSx}
                            autoComplete="off"
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={loading || !employeeId.trim() || !roleId.trim()}
                            sx={{
                                py: 1.4,
                                borderRadius: 2,
                                fontWeight: 'bold',
                                textTransform: 'none',
                                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                },
                            }}
                        >
                            {loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Complete Onboarding'}
                        </Button>
                    </Stack>
                </Box>

                <Box mt={3} textAlign="center">
                    <Link
                        component={RouterLink}
                        to="/profile"
                        underline="hover"
                        sx={{ color: '#60a5fa', display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: '0.875rem' }}
                    >
                        <PersonOutlineIcon fontSize="small" />
                        Go to Profile
                    </Link>
                </Box>
            </Paper>
        </Box>
    );
};

export default Onboarding;
