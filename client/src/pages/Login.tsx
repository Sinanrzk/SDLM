import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../store/slices/authSlice';
import api from '../services/api';
import {
    Container, Box, Typography, Alert, Paper,
    TextField, Button, Divider, Collapse, IconButton, CircularProgress
} from '@mui/material';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import type { RootState } from '../store/store';

const Login: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { error } = useSelector((state: RootState) => state.auth);

    const [showRegister, setShowRegister] = useState(false);
    const [loading, setLoading] = useState(false);

    // Login form state
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // Register form state
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regFirstName, setRegFirstName] = useState('');
    const [regLastName, setRegLastName] = useState('');

    const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
        dispatch(loginStart());
        try {
            const response = await api.post('/auth/google', { token: credentialResponse.credential });
            dispatch(loginSuccess(response.data));

            const isNew = response.data.isNewUser;
            navigate(isNew ? '/select-role' : '/');
        } catch (err: unknown) {
            const msg = (err as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Google Login failed';
            dispatch(loginFailure(msg));
        }
    };

    const handleTestLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        dispatch(loginStart());
        setLoading(true);
        try {
            const response = await api.post('/auth/test-login', {
                email: loginEmail,
                password: loginPassword,
            });
            dispatch(loginSuccess(response.data));

            const isNew = response.data.isNewUser;
            navigate(isNew ? '/select-role' : '/');
        } catch (err: unknown) {
            const msg = (err as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Login failed';
            dispatch(loginFailure(msg));
        } finally {
            setLoading(false);
        }
    };

    const handleTestRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        dispatch(loginStart());
        setLoading(true);
        try {
            const response = await api.post('/auth/test-register', {
                email: regEmail,
                password: regPassword,
                firstName: regFirstName,
                lastName: regLastName,
            });
            dispatch(loginSuccess(response.data));
            navigate('/select-role');
        } catch (err: unknown) {
            const msg = (err as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Registration failed';
            dispatch(loginFailure(msg));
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
            }}
        >
            <Container component="main" maxWidth="xs">
                <Paper
                    sx={{
                        p: 5,
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)',
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(59, 130, 246, 0.15)',
                    }}
                >
                    <Typography
                        component="h1"
                        variant="h4"
                        fontWeight="bold"
                        sx={{ color: '#f1f5f9', mb: 1 }}
                    >
                        Welcome
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
                        Sign in to your account
                    </Typography>

                    {error && <Alert severity="error" sx={{ mt: 1, mb: 2, width: '100%' }}>{error}</Alert>}

                    {/* Google Login */}
                    <Box sx={{ width: '100%', mb: 2, display: 'flex', justifyContent: 'center' }}>
                        <Box sx={{
                            borderRadius: '40px',
                            overflow: 'hidden',
                            display: 'inline-flex',
                            bgcolor: 'transparent',
                            // Add a subtle border to match the design instead of Google's shadow if clipped
                            border: '1px solid rgba(59, 130, 246, 0.2)'
                        }}>
                            <GoogleLogin
                                onSuccess={handleGoogleSuccess}
                                onError={() => {
                                    console.log('Login Failed');
                                }}
                                theme="filled_black" // looks better on dark theme
                                shape="pill"
                            />
                        </Box>
                    </Box>

                    {/* Divider */}
                    <Divider sx={{ width: '100%', my: 2, '&::before, &::after': { borderColor: 'rgba(148, 163, 184, 0.2)' } }}>
                        <Typography variant="caption" sx={{ color: '#64748b', px: 1 }}>
                            OR
                        </Typography>
                    </Divider>

                    {/* Test Login / Register toggle */}
                    <Collapse in={!showRegister} sx={{ width: '100%' }}>
                        <Box component="form" onSubmit={handleTestLogin} sx={{ width: '100%' }}>
                            <TextField
                                fullWidth size="small" label="Email" type="email"
                                value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
                                required sx={{ ...inputSx, mb: 1.5 }}
                            />
                            <TextField
                                fullWidth size="small" label="Password" type="password"
                                value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                                required sx={{ ...inputSx, mb: 2 }}
                            />
                            <Button
                                type="submit" fullWidth variant="contained" disabled={loading}
                                sx={{
                                    py: 1.2,
                                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    '&:hover': { background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)' },
                                }}
                            >
                                {loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Sign In'}
                            </Button>

                            <Button
                                fullWidth
                                startIcon={<PersonAddAltRoundedIcon />}
                                onClick={() => setShowRegister(true)}
                                sx={{
                                    mt: 1.5, color: '#94a3b8', textTransform: 'none', fontSize: '0.8rem',
                                    '&:hover': { color: '#3b82f6', bgcolor: 'rgba(59, 130, 246, 0.08)' }
                                }}
                            >
                                Create test account
                            </Button>
                        </Box>
                    </Collapse>

                    <Collapse in={showRegister} sx={{ width: '100%' }}>
                        <Box component="form" onSubmit={handleTestRegister} sx={{ width: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <IconButton size="small" onClick={() => setShowRegister(false)} sx={{ color: '#94a3b8', mr: 1 }}>
                                    <ArrowBackRoundedIcon fontSize="small" />
                                </IconButton>
                                <Typography variant="subtitle2" sx={{ color: '#e2e8f0' }}>
                                    Create Test Account
                                </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 1.5, mb: 1.5 }}>
                                <TextField
                                    fullWidth size="small" label="First Name"
                                    value={regFirstName} onChange={(e) => setRegFirstName(e.target.value)}
                                    required sx={inputSx}
                                />
                                <TextField
                                    fullWidth size="small" label="Last Name"
                                    value={regLastName} onChange={(e) => setRegLastName(e.target.value)}
                                    required sx={inputSx}
                                />
                            </Box>
                            <TextField
                                fullWidth size="small" label="Email" type="email"
                                value={regEmail} onChange={(e) => setRegEmail(e.target.value)}
                                required sx={{ ...inputSx, mb: 1.5 }}
                            />
                            <TextField
                                fullWidth size="small" label="Password" type="password"
                                value={regPassword} onChange={(e) => setRegPassword(e.target.value)}
                                required sx={{ ...inputSx, mb: 2 }}
                            />
                            <Button
                                type="submit" fullWidth variant="contained" disabled={loading}
                                sx={{
                                    py: 1.2,
                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    '&:hover': { background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' },
                                }}
                            >
                                {loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Create Account'}
                            </Button>
                        </Box>
                    </Collapse>

                    <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', mt: 2 }}>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(148, 163, 184, 0.2)' }} />
                    </Box>

                    <Typography variant="body2" align="center" sx={{ color: '#94a3b8', mt: 1.5 }}>
                        Access is restricted to authorized users.
                    </Typography>
                </Paper>
            </Container>
        </Box>
    );
};

export default Login;
