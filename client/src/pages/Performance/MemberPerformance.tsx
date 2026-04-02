import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Avatar, Chip, Button, Divider, useTheme, alpha, CircularProgress, Fade, Alert } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FolderIcon from '@mui/icons-material/Folder';
import PersonalPerformance from './PersonalPerformance';
import api from '../../services/api';
import axios from 'axios';

interface MemberProfile {
    name: string;
    role: string;
    projects: string[];
}

const MemberPerformance: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const userId = id || '';
    const [profile, setProfile] = useState<MemberProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const res = await api.get(`/performance/member/${userId}`, { signal: controller.signal });
                setProfile(res.data.profile);
            } catch (err) {
                if (!axios.isCancel(err)) {
                    setError('Failed to load member profile. Please try again.');
                    console.error('Failed to fetch member profile:', err);
                }
            } finally {
                setLoading(false);
            }
        };
        if (userId) fetchProfile();
        return () => controller.abort();
    }, [userId]);

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400} sx={{ px: 3 }}>
                <Alert severity="error">{error}</Alert>
            </Box>
        );
    }

    if (!profile) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <Typography color="text.secondary">Member not found.</Typography>
            </Box>
        );
    }

    return (
        <Fade in timeout={500}>
            <Box sx={{ maxWidth: 1400, mx: 'auto', pb: 6 }}>
                {/* Header / Navigation */}
                <Box mb={4} display="flex" alignItems="center">
                <Button
                    variant="outlined"
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate('/performance')}
                    sx={{ mr: 2, color: 'text.secondary', borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)', '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' } }}
                >
                    Back to Team
                </Button>
                </Box>

                {/* Profile Summary Card */}
                <Fade in timeout={600}>
                    <Box
                        sx={{
                            background: isDark 
                                ? `linear-gradient(135deg, ${alpha(theme.palette.background.paper, 0.8)} 0%, ${alpha(theme.palette.primary.dark, 0.3)} 100%)`
                                : `linear-gradient(135deg, #ffffff 0%, ${alpha(theme.palette.primary.light, 0.15)} 100%)`,
                            backdropFilter: 'blur(20px)',
                            border: '1px solid',
                            borderColor: isDark ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.primary.main, 0.1),
                            boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.4)' : '0 12px 40px rgba(0,0,0,0.05)',
                            borderRadius: 4,
                            p: 4,
                            mb: 5,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            position: 'relative',
                            overflow: 'hidden',
                            '&::before': {
                                content: '""',
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '4px',
                                height: '100%',
                                background: `linear-gradient(180deg, ${theme.palette.primary.main}, ${theme.palette.info.main})`,
                            }
                        }}
                    >
                        <Avatar
                            sx={{
                                width: 90, height: 90,
                                bgcolor: theme.palette.primary.main,
                                fontSize: '2.5rem',
                                fontWeight: '900',
                                boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.4)}`
                            }}
                        >
                            {profile.name.charAt(0)}
                        </Avatar>

                        <Box flex={1}>
                            <Box display="flex" alignItems="center" gap={2} mb={1}>
                                <Typography variant="h4" fontWeight="800" sx={{ letterSpacing: '-0.5px' }}>
                                    {profile.name}
                                </Typography>
                                <Chip label={profile.role} color="primary" size="medium" variant="filled" sx={{ fontWeight: 'bold', borderRadius: 2 }} />
                            </Box>
                            <Box display="flex" alignItems="center" gap={1} color="text.secondary">
                                <FolderIcon fontSize="small" />
                                <Typography variant="body1" fontWeight={500}>
                                    Active Projects: {profile.projects.length > 0 ? profile.projects.join(', ') : 'None'}
                                </Typography>
                            </Box>
                        </Box>
                    </Box>
                </Fade>

                <Divider sx={{ mb: 6, mx: -2, opacity: 0.5 }} />

                {/* Reuse PersonalPerformance view with the member's userId */}
                <Typography 
                    variant="h5" 
                    fontWeight="800" 
                    mb={3} 
                    sx={{
                        background: `linear-gradient(135deg, ${theme.palette.text.primary} 0%, ${theme.palette.text.secondary} 100%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        display: 'inline-block'
                    }}
                >
                    Performance Breakdown
                </Typography>
                <PersonalPerformance userId={userId} />
            </Box>
        </Fade>
    );
};

export default MemberPerformance;
