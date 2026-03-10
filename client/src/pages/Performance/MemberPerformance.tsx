import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Avatar, Chip, Button, Divider, useTheme, alpha } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FolderIcon from '@mui/icons-material/Folder';
import PersonalPerformance from './PersonalPerformance';

// --- MOCK USER DATA ---
const userProfiles: Record<string, { name: string, role: string, projects: string[] }> = {
    '1': { name: 'John Doe', role: 'Developer', projects: ['Backend API v2', 'E-commerce Redesign'] },
    '2': { name: 'Jane Smith', role: 'Developer', projects: ['Mobile App MVP', 'E-commerce Redesign'] },
    '3': { name: 'Alice Cooper', role: 'Tester', projects: ['Platform QA', 'Mobile App MVP'] },
    '4': { name: 'Bob Brown', role: 'Developer', projects: ['Backend API v2', 'Legacy Migration'] },
};

const MemberPerformance: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const userId = id || '1';
    const profile = userProfiles[userId] || userProfiles['1'];

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', pb: 6 }}>
            {/* Header / Navigation */}
            <Box mb={4} display="flex" alignItems="center">
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate('/performance')}
                    sx={{ mr: 2, color: 'text.secondary', '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' } }}
                >
                    Back to Team
                </Button>
            </Box>

            {/* Profile Summary Card */}
            <Box
                sx={{
                    bgcolor: isDark ? alpha(theme.palette.background.paper, 0.6) : '#ffffff',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid',
                    borderColor: isDark ? alpha(theme.palette.divider, 0.1) : '#e2e8f0',
                    boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.03)',
                    borderRadius: 3,
                    p: 4,
                    mb: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3
                }}
            >
                <Avatar
                    sx={{
                        width: 80, height: 80,
                        bgcolor: theme.palette.primary.main,
                        fontSize: '2rem',
                        fontWeight: 'bold'
                    }}
                >
                    {profile.name.charAt(0)}
                </Avatar>

                <Box flex={1}>
                    <Box display="flex" alignItems="center" gap={2} mb={1}>
                        <Typography variant="h4" fontWeight="800">
                            {profile.name}
                        </Typography>
                        <Chip label={profile.role} color="primary" size="small" variant="outlined" sx={{ fontWeight: 'bold' }} />
                    </Box>
                    <Box display="flex" alignItems="center" gap={1} color="text.secondary">
                        <FolderIcon fontSize="small" />
                        <Typography variant="body2">
                            Active Projects: {profile.projects.join(', ')}
                        </Typography>
                    </Box>
                </Box>
            </Box>

            <Divider sx={{ mb: 5, mx: -2 }} />

            {/* Reuse PersonalPerformance view underneath to simulate member data */}
            <Box sx={{ '.MuiTypography-h4': { display: 'none' }, '.MuiTypography-body1': { display: 'none' } }}>
                <Typography variant="h5" fontWeight="bold" mb={3} color="text.primary">
                    Performance Breakdown
                </Typography>
                <PersonalPerformance />
            </Box>
        </Box>
    );
};

export default MemberPerformance;
