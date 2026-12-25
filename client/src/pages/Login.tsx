import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure, clearError } from '../store/slices/authSlice';
import api from '../services/api';
import {
    Container, Box, Typography, Alert, Paper,
    TextField, Button, CircularProgress,
    InputAdornment, IconButton
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import type { AxiosError } from 'axios';
import type { RootState } from '../store/store';

type AuthMode = 'signin' | 'signup';

const Login: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { error } = useSelector((state: RootState) => state.auth);

    const [mode, setMode] = useState<AuthMode>('signin');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);

    // Sign in form state
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // Sign up form state
    const [regFirstName, setRegFirstName] = useState('');
    const [regLastName, setRegLastName] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regConfirmPassword, setRegConfirmPassword] = useState('');

    const switchMode = (newMode: AuthMode) => {
        setMode(newMode);
        setLocalError(null);
        setShowPassword(false);
        dispatch(clearError());
    };

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);
        dispatch(loginStart());
        setLoading(true);
        try {
            const response = await api.post('/auth/login', {
                email: loginEmail.trim(),
                password: loginPassword,
            });
            dispatch(loginSuccess(response.data));

            const isOnboarded = response.data.user?.isOnboarded;
            navigate(isOnboarded === false ? '/onboarding' : '/');
        } catch (err: unknown) {
            const msg = (err as AxiosError<{ message?: string }>)?.response?.data?.message || 'Sign in failed';
            dispatch(loginFailure(msg));
        } finally {
            setLoading(false);
        }
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);
        dispatch(clearError());

        if (regPassword.length < 6) {
            setLocalError('Password must be at least 6 characters long.');
            return;
        }

        if (regPassword !== regConfirmPassword) {
            setLocalError('Passwords do not match.');
            return;
        }

        dispatch(loginStart());
        setLoading(true);
        try {
            const response = await api.post('/auth/register', {
                firstName: regFirstName.trim(),
                lastName: regLastName.trim(),
                email: regEmail.trim(),
                password: regPassword,
            });
            dispatch(loginSuccess(response.data));
            navigate('/onboarding');
        } catch (err: unknown) {
            const msg = (err as AxiosError<{ message?: string }>)?.response?.data?.message || 'Sign up failed';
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

    const passwordAdornment = (
        <InputAdornment position="end">
            <IconButton
                onClick={() => setShowPassword((prev) => !prev)}
                edge="end"
                size="small"
                sx={{ color: '#94a3b8' }}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
                {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
            </IconButton>
        </InputAdornment>
    );

    const displayedError = localError || error;

    return (
        <Box
            sx={{
                minHeight: '100vh',
                background: 'linear-gradient(135deg, #0a1628 0%, #0f2137 50%, #152a46 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
            }}
        >
            <Container component="main" maxWidth="xs">
                <Paper
                    sx={{
                        p: { xs: 3.5, sm: 5 },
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
                        {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3, textAlign: 'center' }}>
                        {mode === 'signin'
                            ? 'Sign in to continue to your workspace'
                            : 'Sign up to get started with SDLM'}
                    </Typography>

                    {displayedError && (
                        <Alert severity="error" sx={{ mb: 2, width: '100%' }}>
                            {displayedError}
                        </Alert>
                    )}

                    {mode === 'signin' ? (
                        <Box component="form" onSubmit={handleSignIn} sx={{ width: '100%' }}>
                            <TextField
                                fullWidth size="small" label="Email" type="email"
                                value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
                                required autoComplete="email"
                                sx={{ ...inputSx, mb: 1.5 }}
                            />
                            <TextField
                                fullWidth size="small" label="Password"
                                type={showPassword ? 'text' : 'password'}
                                value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                                required autoComplete="current-password"
                                InputProps={{ endAdornment: passwordAdornment }}
                                sx={{ ...inputSx, mb: 2.5 }}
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

                            <Typography variant="body2" align="center" sx={{ color: '#94a3b8', mt: 2.5 }}>
                                Don&apos;t have an account?{' '}
                                <Button
                                    onClick={() => switchMode('signup')}
                                    sx={{
                                        p: 0,
                                        minWidth: 0,
                                        textTransform: 'none',
                                        color: '#60a5fa',
                                        fontWeight: 600,
                                        verticalAlign: 'baseline',
                                        '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                                    }}
                                >
                                    Sign up
                                </Button>
                            </Typography>
                        </Box>
                    ) : (
                        <Box component="form" onSubmit={handleSignUp} sx={{ width: '100%' }}>
                            <Box sx={{ display: 'flex', gap: 1.5, mb: 1.5 }}>
                                <TextField
                                    fullWidth size="small" label="First Name"
                                    value={regFirstName} onChange={(e) => setRegFirstName(e.target.value)}
                                    required autoComplete="given-name" sx={inputSx}
                                />
                                <TextField
                                    fullWidth size="small" label="Last Name"
                                    value={regLastName} onChange={(e) => setRegLastName(e.target.value)}
                                    required autoComplete="family-name" sx={inputSx}
                                />
                            </Box>
                            <TextField
                                fullWidth size="small" label="Email" type="email"
                                value={regEmail} onChange={(e) => setRegEmail(e.target.value)}
                                required autoComplete="email"
                                sx={{ ...inputSx, mb: 1.5 }}
                            />
                            <TextField
                                fullWidth size="small" label="Password"
                                type={showPassword ? 'text' : 'password'}
                                value={regPassword} onChange={(e) => setRegPassword(e.target.value)}
                                required autoComplete="new-password"
                                InputProps={{ endAdornment: passwordAdornment }}
                                sx={{ ...inputSx, mb: 1.5 }}
                            />
                            <TextField
                                fullWidth size="small" label="Confirm Password"
                                type={showPassword ? 'text' : 'password'}
                                value={regConfirmPassword} onChange={(e) => setRegConfirmPassword(e.target.value)}
                                required autoComplete="new-password"
                                sx={{ ...inputSx, mb: 2.5 }}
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

                            <Typography variant="body2" align="center" sx={{ color: '#94a3b8', mt: 2.5 }}>
                                Already have an account?{' '}
                                <Button
                                    onClick={() => switchMode('signin')}
                                    sx={{
                                        p: 0,
                                        minWidth: 0,
                                        textTransform: 'none',
                                        color: '#60a5fa',
                                        fontWeight: 600,
                                        verticalAlign: 'baseline',
                                        '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                                    }}
                                >
                                    Sign in
                                </Button>
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </Container>
        </Box>
    );
};

export default Login;
