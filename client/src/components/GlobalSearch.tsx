import React, { useState, useRef, useEffect } from 'react';
import {
    Box, TextField, Paper, Typography, List, ListItemButton, ListItemIcon,
    ListItemText, Chip, InputAdornment, ClickAwayListener, CircularProgress, Avatar
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LayersIcon from '@mui/icons-material/Layers';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

interface SearchResults {
    projects: Array<{ id: string; name: string; projectCode: string; status: string }>;
    tasks: Array<{ id: string; title: string; status: string; priority: string; project: { name: string } }>;
    bugs: Array<{ id: string; title: string; status: string; severity: string; project: { name: string } }>;
    users: Array<{ id: string; firstName: string; lastName: string; email: string; globalRole: string; avatarUrl: string | null }>;
}

const GlobalSearch: React.FC = () => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResults | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (query.trim().length < 2) {
            setResults(null);
            setIsOpen(false);
            return;
        }

        if (debounceRef.current) clearTimeout(debounceRef.current);

        debounceRef.current = setTimeout(async () => {
            setLoading(true);
            try {
                const response = await api.get(`/search?q=${encodeURIComponent(query)}`);
                setResults(response.data);
                setIsOpen(true);
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [query]);

    const handleClose = () => {
        setIsOpen(false);
    };

    const handleNavigate = (path: string) => {
        navigate(path);
        setIsOpen(false);
        setQuery('');
        setResults(null);
    };

    const hasResults = results && (
        results.projects.length > 0 ||
        results.tasks.length > 0 ||
        results.bugs.length > 0 ||
        results.users.length > 0
    );

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            setIsOpen(false);
            setQuery('');
        }
    };

    return (
        <ClickAwayListener onClickAway={handleClose}>
            <Box sx={{ position: 'relative', mx: { xs: 0, sm: 2 }, flexGrow: 1, maxWidth: { xs: '100%', md: 400 } }}>
                <TextField
                    size="small"
                    placeholder="Search projects, tasks, bugs..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => { if (results) setIsOpen(true); }}
                    fullWidth
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    {loading ? (
                                        <CircularProgress size={18} sx={{ color: 'rgba(255,255,255,0.7)' }} />
                                    ) : (
                                        <SearchIcon sx={{ color: 'rgba(255,255,255,0.7)' }} />
                                    )}
                                </InputAdornment>
                            ),
                        },
                    }}
                    sx={{
                        '& .MuiOutlinedInput-root': {
                            bgcolor: 'rgba(255, 255, 255, 0.08)',
                            borderRadius: 2,
                            color: 'white',
                            fontSize: '0.875rem',
                            '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                            '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                            '&.Mui-focused fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        },
                        '& .MuiInputBase-input::placeholder': {
                            color: 'rgba(255,255,255,0.5)',
                            opacity: 1,
                        },
                    }}
                />

                {isOpen && (
                    <Paper
                        sx={{
                            position: { xs: 'fixed', sm: 'absolute' },
                            top: { xs: 56, sm: '100%' },
                            left: { xs: 0, sm: 0 },
                            right: { xs: 0, sm: 0 },
                            mt: { xs: 0, sm: 1 },
                            zIndex: 9999,
                            maxHeight: { xs: 'calc(100vh - 56px)', sm: 400 },
                            overflow: 'auto',
                            boxShadow: 8,
                            borderRadius: { xs: 0, sm: 2 },
                        }}
                    >
                        {!hasResults ? (
                            <Box p={2}>
                                <Typography variant="body2" color="text.secondary" textAlign="center">
                                    No results found for "{query}"
                                </Typography>
                            </Box>
                        ) : (
                            <List dense disablePadding>
                                {results!.projects.length > 0 && (
                                    <>
                                        <Typography variant="overline" sx={{ px: 2, pt: 1, display: 'block', color: 'text.secondary' }}>
                                            Projects
                                        </Typography>
                                        {results!.projects.map((p) => (
                                            <ListItemButton key={p.id} onClick={() => handleNavigate('/projects')}>
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    <LayersIcon fontSize="small" color="primary" />
                                                </ListItemIcon>
                                                <ListItemText primary={p.name} secondary={p.projectCode} />
                                                <Chip label={p.status} size="small" sx={{ fontSize: '0.65rem', height: 20 }} />
                                            </ListItemButton>
                                        ))}
                                    </>
                                )}

                                {results!.tasks.length > 0 && (
                                    <>
                                        <Typography variant="overline" sx={{ px: 2, pt: 1, display: 'block', color: 'text.secondary' }}>
                                            Tasks
                                        </Typography>
                                        {results!.tasks.map((t) => (
                                            <ListItemButton key={t.id} onClick={() => handleNavigate('/tasks')}>
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    <AssignmentIcon fontSize="small" sx={{ color: '#3b82f6' }} />
                                                </ListItemIcon>
                                                <ListItemText primary={t.title} secondary={t.project?.name} />
                                                <Chip label={t.status} size="small" sx={{ fontSize: '0.65rem', height: 20 }} />
                                            </ListItemButton>
                                        ))}
                                    </>
                                )}

                                {results!.bugs.length > 0 && (
                                    <>
                                        <Typography variant="overline" sx={{ px: 2, pt: 1, display: 'block', color: 'text.secondary' }}>
                                            Bugs
                                        </Typography>
                                        {results!.bugs.map((b) => (
                                            <ListItemButton key={b.id} onClick={() => handleNavigate('/bugs')}>
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    <BugReportIcon fontSize="small" color="error" />
                                                </ListItemIcon>
                                                <ListItemText primary={b.title} secondary={b.project?.name} />
                                                <Chip label={b.severity} size="small" sx={{ fontSize: '0.65rem', height: 20 }} />
                                            </ListItemButton>
                                        ))}
                                    </>
                                )}

                                {results!.users.length > 0 && (
                                    <>
                                        <Typography variant="overline" sx={{ px: 2, pt: 1, display: 'block', color: 'text.secondary' }}>
                                            People
                                        </Typography>
                                        {results!.users.map((u) => (
                                            <ListItemButton key={u.id} onClick={() => handleNavigate('/team')}>
                                                <ListItemIcon sx={{ minWidth: 36 }}>
                                                    <Avatar src={u.avatarUrl || undefined} sx={{ width: 24, height: 24, fontSize: '0.7rem' }}>
                                                        {u.firstName[0]}
                                                    </Avatar>
                                                </ListItemIcon>
                                                <ListItemText primary={`${u.firstName} ${u.lastName}`} secondary={u.email} />
                                                <Chip label={u.globalRole.replace('_', ' ')} size="small" sx={{ fontSize: '0.6rem', height: 20 }} />
                                            </ListItemButton>
                                        ))}
                                    </>
                                )}
                            </List>
                        )}
                    </Paper>
                )}
            </Box>
        </ClickAwayListener>
    );
};

export default GlobalSearch;
