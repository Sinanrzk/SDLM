import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Paper, TextField, Button, CircularProgress,
    IconButton, Tooltip, InputAdornment, Alert
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import GitHubIcon from '@mui/icons-material/GitHub';
import api from '../../services/api';

interface GitHubSettingsProps {
    projectId: string;
}

const generateSecret = () => {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)))
        .map((b) => b.toString(16).padStart(2, '0')).join('');
};

const GitHubSettings: React.FC<GitHubSettingsProps> = ({ projectId }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [githubRepo, setGithubRepo] = useState('');
    const [githubWebhookSecret, setGithubWebhookSecret] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [error, setError] = useState('');

    const webhookUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/github/webhook/${projectId}`;

    useEffect(() => {
        if (projectId) {
            fetchProject();
        }
    }, [projectId]);

    const fetchProject = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/projects`);
            // Find the specific project because the API might not have a GET /projects/:id depending on setup
            // Wait, standard setup usually has GET by ID, but let's be safe:
            const project = res.data.find((p: any) => p.id === projectId);
            if (project) {
                setGithubRepo(project.githubRepo || '');
                setGithubWebhookSecret(project.githubWebhookSecret || '');
            }
        } catch (err: any) {
            setError('Failed to load project details');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError('');
            setSuccessMessage('');
            await api.put(`/projects/${projectId}`, {
                githubRepo,
                githubWebhookSecret
            });
            setSuccessMessage('GitHub settings updated successfully');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update GitHub settings');
        } finally {
            setSaving(false);
        }
    };

    const handleGenerateSecret = () => {
        setGithubWebhookSecret(generateSecret());
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setSuccessMessage('Copied to clipboard');
        setTimeout(() => setSuccessMessage(''), 3000);
    };

    if (loading) return <CircularProgress size={24} />;

    return (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
                <GitHubIcon />
                <Typography variant="h6" fontWeight={600}>
                    GitHub Integration
                </Typography>
            </Box>

            <Typography variant="body2" color="text.secondary" mb={3}>
                Configure automatic task resolution from GitHub commits. Type "Fixes [Task ID]" in your commit message to automatically complete a task.
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {successMessage && <Alert severity="success" sx={{ mb: 2 }}>{successMessage}</Alert>}

            <Box display="flex" flexDirection="column" gap={3}>
                <TextField
                    label="GitHub Repository"
                    placeholder="e.g., username/repository"
                    value={githubRepo}
                    onChange={(e) => setGithubRepo(e.target.value)}
                    fullWidth
                    size="small"
                />

                <Box>
                    <Typography variant="subtitle2" mb={1}>Webhook URL</Typography>
                    <TextField
                        value={webhookUrl}
                        fullWidth
                        size="small"
                        InputProps={{
                            readOnly: true,
                            endAdornment: (
                                <InputAdornment position="end">
                                    <Tooltip title="Copy Webhook URL">
                                        <IconButton onClick={() => copyToClipboard(webhookUrl)}>
                                            <ContentCopyIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </InputAdornment>
                            ),
                        }}
                    />
                </Box>

                <Box>
                    <Typography variant="subtitle2" mb={1}>Webhook Secret</Typography>
                    <Box display="flex" gap={1}>
                        <TextField
                            value={githubWebhookSecret}
                            onChange={(e) => setGithubWebhookSecret(e.target.value)}
                            fullWidth
                            size="small"
                            type="password"
                            placeholder="Generate or enter a secret"
                        />
                        <Tooltip title="Generate Secret">
                            <Button
                                variant="outlined"
                                color="secondary"
                                onClick={handleGenerateSecret}
                                sx={{ minWidth: '40px', px: 0 }}
                            >
                                <RefreshIcon />
                            </Button>
                        </Tooltip>
                        <Tooltip title="Copy Secret">
                            <Button
                                variant="outlined"
                                color="secondary"
                                onClick={() => copyToClipboard(githubWebhookSecret)}
                                sx={{ minWidth: '40px', px: 0 }}
                            >
                                <ContentCopyIcon />
                            </Button>
                        </Tooltip>
                    </Box>
                </Box>

                <Box display="flex" justifyContent="flex-end">
                    <Button
                        variant="contained"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        {saving ? <CircularProgress size={24} /> : 'Save Settings'}
                    </Button>
                </Box>
            </Box>
        </Paper>
    );
};

export default GitHubSettings;
