import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
    Box, Typography, Paper, TextField, IconButton, List, ListItemButton,
    ListItemText, Divider, Avatar, CircularProgress, useTheme, Button,
    Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Select,
    InputLabel, FormControl,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AddIcon from '@mui/icons-material/Add';
import TagIcon from '@mui/icons-material/Tag';
import { io as ioClient, Socket } from 'socket.io-client';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import api from '../services/api';
import { format } from 'date-fns';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

interface Channel {
    id: string;
    name: string;
    projectId: string;
    project: { name: string; projectCode: string };
    _count: { messages: number };
}

interface Message {
    id: string;
    channelId: string;
    content: string;
    createdAt: string;
    sender: { id: string; firstName: string; lastName: string; avatarUrl: string | null };
}

interface ProjectOption {
    id: string;
    name: string;
}

const Chat: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const user = useSelector((state: RootState) => state.auth.user);

    const [channels, setChannels] = useState<Channel[]>([]);
    const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageInput, setMessageInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);

    // Create channel dialog
    const [dialogOpen, setDialogOpen] = useState(false);
    const [newChannelName, setNewChannelName] = useState('');
    const [selectedProject, setSelectedProject] = useState('');
    const [projects, setProjects] = useState<ProjectOption[]>([]);

    const socketRef = useRef<Socket | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const prevChannelRef = useRef<string | null>(null);

    // Scroll to bottom
    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    // Initialize socket
    useEffect(() => {
        if (!user?.id) return;

        const socket = ioClient(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            withCredentials: true,
        });
        socketRef.current = socket;

        socket.emit('user:online', user.id);

        socket.on('chat:message', (msg: Message) => {
            setMessages((prev) => [...prev, msg]);
            setTimeout(scrollToBottom, 100);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [user?.id, scrollToBottom]);

    // Fetch channels
    useEffect(() => {
        const fetchChannels = async () => {
            try {
                const res = await api.get('/chat/channels');
                setChannels(res.data);
                if (res.data.length > 0 && !selectedChannel) {
                    setSelectedChannel(res.data[0].id);
                }
            } catch (err) {
                console.error('Fetch channels error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchChannels();
    }, []);

    // Fetch messages when channel changes
    useEffect(() => {
        if (!selectedChannel) return;

        // Leave previous channel room
        if (prevChannelRef.current && socketRef.current) {
            socketRef.current.emit('chat:leave', prevChannelRef.current);
        }

        // Join new channel room
        if (socketRef.current) {
            socketRef.current.emit('chat:join', selectedChannel);
        }
        prevChannelRef.current = selectedChannel;

        const fetchMessages = async () => {
            setMessagesLoading(true);
            try {
                const res = await api.get(`/chat/channels/${selectedChannel}/messages`);
                setMessages(res.data.messages);
                setTimeout(scrollToBottom, 200);
            } catch (err) {
                console.error('Fetch messages error:', err);
            } finally {
                setMessagesLoading(false);
            }
        };
        fetchMessages();
    }, [selectedChannel, scrollToBottom]);

    // Send message
    const handleSend = () => {
        if (!messageInput.trim() || !selectedChannel || !user?.id || !socketRef.current) return;

        socketRef.current.emit('chat:send', {
            channelId: selectedChannel,
            senderId: user.id,
            content: messageInput.trim(),
        });

        setMessageInput('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Create channel
    const handleCreateChannel = async () => {
        if (!newChannelName.trim() || !selectedProject) return;
        try {
            const res = await api.post('/chat/channels', {
                projectId: selectedProject,
                name: newChannelName.trim(),
            });
            setChannels((prev) => [res.data, ...prev]);
            setSelectedChannel(res.data.id);
            setDialogOpen(false);
            setNewChannelName('');
            setSelectedProject('');
        } catch (err) {
            console.error('Create channel error:', err);
        }
    };

    const openCreateDialog = async () => {
        try {
            const res = await api.get('/projects');
            setProjects(res.data.map((p: any) => ({ id: p.id, name: p.name })));
        } catch { /* ignore */ }
        setDialogOpen(true);
    };

    // Group channels by project
    const groupedChannels = channels.reduce<Record<string, { projectName: string; channels: Channel[] }>>(
        (acc, ch) => {
            const key = ch.projectId;
            if (!acc[key]) {
                acc[key] = { projectName: ch.project.name, channels: [] };
            }
            acc[key].channels.push(ch);
            return acc;
        },
        {}
    );

    const selectedChannelData = channels.find((c) => c.id === selectedChannel);

    const panelBg = isDark
        ? 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)'
        : '#ffffff';

    const panelBorder = isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0';

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress size={48} />
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', height: 'calc(100vh - 130px)', gap: 2 }}>
            {/* Left Panel — Channel List */}
            <Paper
                sx={{
                    width: 280,
                    minWidth: 280,
                    display: 'flex',
                    flexDirection: 'column',
                    background: panelBg,
                    border: panelBorder,
                    borderRadius: 3,
                    overflow: 'hidden',
                }}
            >
                <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Channels
                    </Typography>
                    <IconButton size="small" onClick={openCreateDialog} color="primary">
                        <AddIcon />
                    </IconButton>
                </Box>
                <Divider />
                <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
                    {Object.entries(groupedChannels).map(([projectId, group]) => (
                        <Box key={projectId}>
                            <Typography
                                variant="caption"
                                sx={{
                                    px: 2, pt: 1.5, pb: 0.5, display: 'block',
                                    fontWeight: 700, opacity: 0.5, textTransform: 'uppercase',
                                    letterSpacing: 1, fontSize: '0.65rem',
                                }}
                            >
                                {group.projectName}
                            </Typography>
                            <List disablePadding>
                                {group.channels.map((ch) => (
                                    <ListItemButton
                                        key={ch.id}
                                        selected={ch.id === selectedChannel}
                                        onClick={() => setSelectedChannel(ch.id)}
                                        sx={{
                                            py: 0.75, px: 2,
                                            '&.Mui-selected': {
                                                bgcolor: isDark ? 'rgba(59,130,246,0.2)' : 'rgba(37,99,235,0.1)',
                                                borderLeft: '3px solid #3b82f6',
                                            },
                                        }}
                                    >
                                        <TagIcon sx={{ mr: 1, fontSize: 18, opacity: 0.5 }} />
                                        <ListItemText
                                            primary={ch.name}
                                            primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: ch.id === selectedChannel ? 600 : 400 }}
                                        />
                                    </ListItemButton>
                                ))}
                            </List>
                        </Box>
                    ))}
                    {channels.length === 0 && (
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.5 }}>
                            <Typography variant="body2">No channels yet</Typography>
                            <Typography variant="caption">Create one to start chatting</Typography>
                        </Box>
                    )}
                </Box>
            </Paper>

            {/* Right Panel — Messages */}
            <Paper
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    background: panelBg,
                    border: panelBorder,
                    borderRadius: 3,
                    overflow: 'hidden',
                }}
            >
                {/* Channel Header */}
                <Box
                    sx={{
                        p: 2,
                        borderBottom: panelBorder,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                    }}
                >
                    <TagIcon sx={{ opacity: 0.5 }} />
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {selectedChannelData ? selectedChannelData.name : 'Select a channel'}
                    </Typography>
                    {selectedChannelData && (
                        <Typography variant="caption" sx={{ opacity: 0.5, ml: 1 }}>
                            {selectedChannelData.project.name}
                        </Typography>
                    )}
                </Box>

                {/* Messages Area */}
                <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2 }}>
                    {messagesLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
                            <CircularProgress size={32} />
                        </Box>
                    ) : messages.length === 0 ? (
                        <Box sx={{ textAlign: 'center', pt: 8, opacity: 0.4 }}>
                            <Typography variant="body1">No messages yet</Typography>
                            <Typography variant="body2">Be the first to say something!</Typography>
                        </Box>
                    ) : (
                        messages.map((msg, idx) => {
                            const isOwn = msg.sender.id === user?.id;
                            const showAvatar = idx === 0 || messages[idx - 1]?.sender.id !== msg.sender.id;

                            return (
                                <Box
                                    key={msg.id}
                                    sx={{
                                        display: 'flex',
                                        mb: showAvatar ? 1.5 : 0.3,
                                        mt: showAvatar && idx > 0 ? 1 : 0,
                                    }}
                                >
                                    {showAvatar ? (
                                        <Avatar
                                            sx={{
                                                width: 36, height: 36, mr: 1.5, mt: 0.5,
                                                bgcolor: isOwn ? '#3b82f6' : '#8b5cf6',
                                                fontSize: '0.85rem', fontWeight: 700,
                                            }}
                                            src={msg.sender.avatarUrl || undefined}
                                        >
                                            {msg.sender.firstName[0]}
                                            {msg.sender.lastName[0]}
                                        </Avatar>
                                    ) : (
                                        <Box sx={{ width: 36 + 12, flexShrink: 0 }} />
                                    )}
                                    <Box sx={{ flexGrow: 1 }}>
                                        {showAvatar && (
                                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.3 }}>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        fontWeight: 700,
                                                        color: isOwn ? '#3b82f6' : '#8b5cf6',
                                                    }}
                                                >
                                                    {msg.sender.firstName} {msg.sender.lastName}
                                                </Typography>
                                                <Typography variant="caption" sx={{ opacity: 0.4 }}>
                                                    {format(new Date(msg.createdAt), 'HH:mm')}
                                                </Typography>
                                            </Box>
                                        )}
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                lineHeight: 1.5,
                                                color: isDark ? '#cbd5e1' : '#334155',
                                            }}
                                        >
                                            {msg.content}
                                        </Typography>
                                    </Box>
                                </Box>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </Box>

                {/* Message Input */}
                {selectedChannel && (
                    <Box
                        sx={{
                            p: 2,
                            borderTop: panelBorder,
                            display: 'flex',
                            gap: 1,
                            alignItems: 'flex-end',
                        }}
                    >
                        <TextField
                            fullWidth
                            multiline
                            maxRows={4}
                            placeholder={`Message #${selectedChannelData?.name || 'channel'}...`}
                            value={messageInput}
                            onChange={(e) => setMessageInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            variant="outlined"
                            size="small"
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                    bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc',
                                },
                            }}
                        />
                        <IconButton
                            color="primary"
                            onClick={handleSend}
                            disabled={!messageInput.trim()}
                            sx={{
                                bgcolor: '#3b82f6',
                                color: '#fff',
                                '&:hover': { bgcolor: '#2563eb' },
                                '&.Mui-disabled': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0' },
                                borderRadius: 2,
                                width: 40,
                                height: 40,
                            }}
                        >
                            <SendIcon fontSize="small" />
                        </IconButton>
                    </Box>
                )}
            </Paper>

            {/* Create Channel Dialog */}
            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ fontWeight: 700 }}>Create Channel</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
                    <FormControl fullWidth>
                        <InputLabel>Project</InputLabel>
                        <Select
                            value={selectedProject}
                            label="Project"
                            onChange={(e) => setSelectedProject(e.target.value)}
                        >
                            {projects.map((p) => (
                                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <TextField
                        label="Channel Name"
                        fullWidth
                        value={newChannelName}
                        onChange={(e) => setNewChannelName(e.target.value)}
                        placeholder="e.g. general, bugs-discussion"
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleCreateChannel}
                        disabled={!newChannelName.trim() || !selectedProject}
                    >
                        Create
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Chat;
