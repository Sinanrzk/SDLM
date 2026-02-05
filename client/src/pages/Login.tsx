import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../store/slices/authSlice';
import api from '../services/api';
import { Container, Box, Typography, TextField, Button, Alert, Paper } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import type { RootState } from '../store/store';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [isOtpLogin, setIsOtpLogin] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { loading, error } = useSelector((state: RootState) => state.auth);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        dispatch(loginStart());
        try {
            if (isOtpLogin) {
                if (!otpSent) {
                    await api.post('/auth/otp/request', { email });
                    setOtpSent(true);
                    // Reset loading state as we are waiting for user input
                    dispatch(loginFailure(null)); // Clear any previous errors
                } else {
                    const response = await api.post('/auth/otp/verify', { email, otp });
                    dispatch(loginSuccess(response.data));
                    navigate('/');
                }
            } else {
                const response = await api.post('/auth/login', { email, password });
                dispatch(loginSuccess(response.data));
                navigate('/');
            }
        } catch (err: any) {
            dispatch(loginFailure(err.response?.data?.message || 'Login failed'));
        }
    };

    const handleGoogleSuccess = async (credentialResponse: any) => {
        dispatch(loginStart());
        try {
            const response = await api.post('/auth/google', { token: credentialResponse.credential });
            dispatch(loginSuccess(response.data));
            navigate('/');
        } catch (err: any) {
            dispatch(loginFailure(err.response?.data?.message || 'Google Login failed'));
        }
    };

    // Import GoogleLogin lazily or at top if possible, but implementing here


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
                        {isOtpLogin ? (otpSent ? 'Enter the OTP sent to your email' : 'Sign in with OTP') : 'Sign in to your account'}
                    </Typography>
                    {error && <Alert severity="error" sx={{ mt: 1, mb: 2, width: '100%' }}>{error}</Alert>}

                    <Box sx={{ width: '100%', mb: 2, display: 'flex', justifyContent: 'center' }}>
                        <GoogleLogin
                            onSuccess={handleGoogleSuccess}
                            onError={() => {
                                console.log('Login Failed');
                            }}
                            theme="filled_blue"
                            shape="pill"
                        />
                    </Box>

                    <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(148, 163, 184, 0.2)' }} />
                        <Typography variant="caption" sx={{ px: 2, color: '#94a3b8' }}>OR</Typography>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(148, 163, 184, 0.2)' }} />
                    </Box>

                    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
                        <TextField
                            margin="normal"
                            required
                            fullWidth
                            id="email"
                            label="Email Address"
                            name="email"
                            autoComplete="email"
                            autoFocus
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    background: 'rgba(15, 33, 55, 0.5)',
                                    '& fieldset': { borderColor: 'rgba(59, 130, 246, 0.3)' },
                                    '&:hover fieldset': { borderColor: '#3b82f6' },
                                },
                                '& .MuiInputLabel-root': { color: '#94a3b8' },
                                '& .MuiOutlinedInput-input': { color: '#f1f5f9' },
                            }}
                        />

                        {!isOtpLogin && (
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="password"
                                label="Password"
                                type="password"
                                id="password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        background: 'rgba(15, 33, 55, 0.5)',
                                        '& fieldset': { borderColor: 'rgba(59, 130, 246, 0.3)' },
                                        '&:hover fieldset': { borderColor: '#3b82f6' },
                                    },
                                    '& .MuiInputLabel-root': { color: '#94a3b8' },
                                    '& .MuiOutlinedInput-input': { color: '#f1f5f9' },
                                }}
                            />
                        )}

                        {isOtpLogin && otpSent && (
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="otp"
                                label="OTP Code"
                                id="otp"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        background: 'rgba(15, 33, 55, 0.5)',
                                        '& fieldset': { borderColor: 'rgba(59, 130, 246, 0.3)' },
                                        '&:hover fieldset': { borderColor: '#3b82f6' },
                                    },
                                    '& .MuiInputLabel-root': { color: '#94a3b8' },
                                    '& .MuiOutlinedInput-input': { color: '#f1f5f9' },
                                }}
                            />
                        )}

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            sx={{
                                mt: 3,
                                mb: 2,
                                py: 1.5,
                                background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                                color: '#ffffff',
                                fontWeight: 600,
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
                                    boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
                                },
                            }}
                            disabled={loading}
                        >
                            {loading ? (isOtpLogin && !otpSent ? 'Sending OTP...' : 'Signing in...') : (isOtpLogin ? (otpSent ? 'Verify & Login' : 'Send OTP') : 'Sign In')}
                        </Button>

                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                            <Link to="#" onClick={(e) => { e.preventDefault(); setIsOtpLogin(!isOtpLogin); setOtpSent(false); dispatch(loginFailure(null)); }} style={{ textDecoration: 'none' }}>
                                <Typography variant="body2" sx={{ color: '#60a5fa', cursor: 'pointer' }}>
                                    {isOtpLogin ? 'Login with Password' : 'Login with OTP'}
                                </Typography>
                            </Link>

                            <Link to="/register" style={{ textDecoration: 'none' }}>
                                <Typography variant="body2" align="center" sx={{ color: '#94a3b8' }}>
                                    Don't have an account? <span style={{ color: '#60a5fa', fontWeight: 600 }}>Sign Up</span>
                                </Typography>
                            </Link>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default Login;
