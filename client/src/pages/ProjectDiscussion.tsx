import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
    Box, Typography, Paper, TextField, IconButton, List, ListItemButton,
    ListItemText, Divider, Avatar, CircularProgress, useTheme, Button,
    Dialog, DialogTitle, DialogContent, DialogActions, Fade, Tooltip, Autocomplete, Chip, ListItem, ListItemAvatar
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AddIcon from '@mui/icons-material/Add';
import TagIcon from '@mui/icons-material/Tag';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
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
    members?: { id: string; firstName: string; lastName: string; avatarUrl: string | null; email: string; role?: string }[];
}

interface Message {
    id: string;
    channelId: string;
    content: string;
    createdAt: string;
    sender: { id: string; firstName: string; lastName: string; avatarUrl: string | null };
}


const ProjectDiscussion: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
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
    const [projectMembers, setProjectMembers] = useState<{ id: string; firstName: string; lastName: string; email: string }[]>([]);
    const [selectedMembers, setSelectedMembers] = useState<{ id: string; firstName: string; lastName: string; email: string }[]>([]);

    // View members dialog
    const [membersDialogOpen, setMembersDialogOpen] = useState(false);

    const [deleteChannelConfirmOpen, setDeleteChannelConfirmOpen] = useState(false);
    const [channelToDelete, setChannelToDelete] = useState<string | null>(null);

    // Remove member/leave channel dialog
    const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
    const [memberToRemove, setMemberToRemove] = useState<{ id: string; firstName: string; lastName: string } | null>(null);

    const socketRef = useRef<Socket | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const prevChannelRef = useRef<string | null>(null);
    const selectedChannelRef = useRef<string | null>(null);

    useEffect(() => {
        selectedChannelRef.current = selectedChannel;
    }, [selectedChannel]);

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
            if (msg.channelId !== selectedChannelRef.current) return;
            setMessages((prev) => [...prev, msg]);
            setTimeout(scrollToBottom, 100);
        });

        socket.on('chat:removed', ({ channelId }: { channelId: string }) => {
            setChannels((prev) => {
                const remaining = prev.filter((c) => c.id !== channelId);
                if (selectedChannelRef.current === channelId) {
                    setMessages([]);
                    setMembersDialogOpen(false);
                    setSelectedChannel(remaining.length > 0 ? remaining[0].id : null);
                }
                return remaining;
            });
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [user?.id, scrollToBottom]);

    // Fetch channels scoped to projectId
    useEffect(() => {
        if (!projectId) return;

        const fetchChannels = async () => {
            try {
                const res = await api.get(`/chat/channels?projectId=${projectId}`);
                setChannels(res.data);
                if (res.data.length > 0 && !selectedChannel) {
                    setSelectedChannel(res.data[0].id);
                }

                // Fetch members for the project so we can pick them when creating
                const membersRes = await api.get(`/users/project/${projectId}/members`);
                setProjectMembers(membersRes.data.map((m: any) => ({
                    id: m.userId,
                    firstName: m.user.firstName,
                    lastName: m.user.lastName,
                    email: m.user.email,
                })));
            } catch (err) {
                console.error('Fetch channels error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchChannels();
    }, [projectId, selectedChannel]);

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
                setMessages([]);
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
        if (!newChannelName.trim() || !projectId) return;
        try {
            const res = await api.post('/chat/channels', {
                projectId,
                name: newChannelName.trim(),
                memberIds: selectedMembers.map(m => m.id),
            });
            setChannels((prev) => [res.data, ...prev]);
            setSelectedChannel(res.data.id);
            setDialogOpen(false);
            setNewChannelName('');
            setSelectedMembers([]);
        } catch (err) {
            console.error('Create channel error:', err);
        }
    };

    const handleDeleteChannel = async () => {
        if (!channelToDelete) return;
        try {
            await api.delete(`/chat/channels/${channelToDelete}`);
            setChannels((prev) => prev.filter(c => c.id !== channelToDelete));
            if (selectedChannel === channelToDelete) {
                const remaining = channels.filter(c => c.id !== channelToDelete);
                setSelectedChannel(remaining.length > 0 ? remaining[0].id : null);
            }
        } catch (err) {
            console.error('Delete channel error:', err);
        } finally {
            setDeleteChannelConfirmOpen(false);
            setChannelToDelete(null);
        }
    };

    const handleRemoveMemberClick = (member: any) => {
        setMemberToRemove(member);
        setRemoveConfirmOpen(true);
    };

    const confirmRemoveMember = async () => {
        if (!selectedChannel || !memberToRemove) return;
        try {
            await api.delete(`/chat/channels/${selectedChannel}/members/${memberToRemove.id}`);
            if (memberToRemove.id === user?.id) {
                // User left the channel
                setChannels(prev => prev.filter(ch => ch.id !== selectedChannel));
                setMembersDialogOpen(false);
                setSelectedChannel((prevSelected) => {
                    const remaining = channels.filter(c => c.id !== prevSelected);
                    return remaining.length > 0 ? remaining[0].id : null;
                });
            } else {
                // Removed another member
                setChannels(prev => prev.map(ch => {
                    if (ch.id === selectedChannel) {
                        return {
                            ...ch,
                            members: ch.members?.filter(m => m.id !== memberToRemove.id)
                        };
                    }
                    return ch;
                }));
            }
        } catch (err) {
            console.error('Remove member error:', err);
        } finally {
            setRemoveConfirmOpen(false);
            setMemberToRemove(null);
        }
    };

    const openCreateDialog = () => {
        setDialogOpen(true);
    };

    const selectedChannelData = channels.find((c) => c.id === selectedChannel);
    const isChannelOwner = selectedChannelData?.members?.some((m) => m.id === user?.id && m.role === 'OWNER') || false;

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
        <Fade in timeout={450}>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, height: { xs: 'calc(100vh - 110px)', md: 'calc(100vh - 130px)' }, gap: 2 }}>
                {/* Left Panel — Channel List */}
                <Paper
                    sx={{
                        width: { xs: '100%', md: 280 },
                        minWidth: { xs: '100%', md: 280 },
                        height: { xs: 160, md: 'auto' },
                        flexShrink: 0,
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
                        <List disablePadding>
                            {channels.map((ch) => (
                                <ListItemButton
                                    key={ch.id}
                                    selected={ch.id === selectedChannel}
                                    onClick={() => setSelectedChannel(ch.id)}
                                    sx={{
                                        py: 1, px: 2,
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
                                    {ch.members?.some(m => m.id === user?.id && m.role === 'OWNER') && (
                                        <IconButton
                                            size="small"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setChannelToDelete(ch.id);
                                                setDeleteChannelConfirmOpen(true);
                                            }}
                                            sx={{ ml: 1 }}
                                        >
                                            <DeleteOutlineIcon fontSize="small" color="error" sx={{ opacity: 0.7 }} />
                                        </IconButton>
                                    )}
                                </ListItemButton>
                            ))}
                        </List>
                        {channels.length === 0 && (
                            <Box sx={{ p: 3, textAlign: 'center', opacity: 0.5 }}>
                                <Typography variant="body2">No channels yet</Typography>
                                <Typography variant="caption">Create one to start discussion</Typography>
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
                            justifyContent: 'space-between',
                        }}
                    >
                        <Box display="flex" alignItems="center" gap={1}>
                            <TagIcon sx={{ opacity: 0.5 }} />
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {selectedChannelData ? selectedChannelData.name : 'Select a channel'}
                            </Typography>
                        </Box>
                        {selectedChannelData && (
                            <Tooltip title="Channel Members">
                                <IconButton size="small" onClick={() => setMembersDialogOpen(true)} color="primary">
                                    <InfoOutlinedIcon />
                                </IconButton>
                            </Tooltip>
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
                        <TextField
                            autoFocus
                            label="Channel Name"
                            fullWidth
                            value={newChannelName}
                            onChange={(e) => setNewChannelName(e.target.value)}
                            placeholder="e.g. general, bugs-discussion"
                        />
                        <Autocomplete
                            multiple
                            options={projectMembers.filter(m => m.id !== user?.id)}
                            getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.email})`}
                            value={selectedMembers}
                            onChange={(_, newValue) => setSelectedMembers(newValue)}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    variant="outlined"
                                    label="Add Members (Optional)"
                                    placeholder="Select team members"
                                />
                            )}
                            renderTags={(value, getTagProps) =>
                                value.map((option, index) => (
                                    <Chip 
                                        {...getTagProps({ index })} 
                                        key={option.id} 
                                        label={`${option.firstName} ${option.lastName}`} 
                                        size="small" 
                                    />
                                ))
                            }
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button
                            variant="contained"
                            onClick={handleCreateChannel}
                            disabled={!newChannelName.trim()}
                        >
                            Create
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* View Channel Members Dialog */}
                <Dialog open={membersDialogOpen} onClose={() => setMembersDialogOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle sx={{ fontWeight: 700 }}>
                        #{selectedChannelData?.name} Members
                    </DialogTitle>
                    <Divider />
                    <DialogContent sx={{ p: 0 }}>
                        <List>
                            {selectedChannelData?.members?.map(m => (
                                <ListItem 
                                    key={m.id}
                                    secondaryAction={
                                        ((m.id !== user?.id && isChannelOwner) || (m.id === user?.id && !isChannelOwner)) ? (
                                            <Button 
                                                variant="outlined" 
                                                color="error" 
                                                size="small" 
                                                startIcon={m.id === user?.id ? <ExitToAppIcon /> : <PersonRemoveIcon />}
                                                onClick={() => handleRemoveMemberClick(m)}
                                                sx={{ textTransform: 'none', borderRadius: 2 }}
                                            >
                                                {m.id === user?.id ? "Leave" : "Remove"}
                                            </Button>
                                        ) : null
                                    }
                                >
                                    <ListItemAvatar>
                                        <Avatar src={m.avatarUrl || undefined} sx={{ bgcolor: theme.palette.primary.main, width: 36, height: 36, fontSize: '0.9rem' }}>
                                            {m.firstName[0]}{m.lastName[0]}
                                        </Avatar>
                                    </ListItemAvatar>
                                    <ListItemText 
                                        primary={`${m.firstName} ${m.lastName} ${m.id === user?.id ? '(You)' : ''}`} 
                                        primaryTypographyProps={{ fontWeight: 500 }}
                                        secondary={m.email}
                                    />
                                </ListItem>
                            ))}
                            {(!selectedChannelData?.members || selectedChannelData.members.length === 0) && (
                                <Box sx={{ p: 4, textAlign: 'center', opacity: 0.6 }}>
                                    <Typography variant="body2">No members mapped.</Typography>
                                </Box>
                            )}
                        </List>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setMembersDialogOpen(false)}>Close</Button>
                    </DialogActions>
                </Dialog>

                {/* Delete Channel Confirm Dialog */}
                <Dialog open={deleteChannelConfirmOpen} onClose={() => setDeleteChannelConfirmOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle sx={{ fontWeight: 700, color: theme.palette.error.main }}>Delete Channel?</DialogTitle>
                    <DialogContent>
                        <Typography>Are you sure you want to delete this channel? All messages within it will be permanently lost. This action cannot be undone.</Typography>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setDeleteChannelConfirmOpen(false)}>Cancel</Button>
                        <Button variant="contained" color="error" onClick={handleDeleteChannel}>Delete</Button>
                    </DialogActions>
                </Dialog>

                {/* Remove Member / Leave Channel Confirm Dialog */}
                <Dialog open={removeConfirmOpen} onClose={() => setRemoveConfirmOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle sx={{ fontWeight: 700, color: theme.palette.error.main }}>
                        {memberToRemove?.id === user?.id ? 'Leave Channel?' : 'Remove Member?'}
                    </DialogTitle>
                    <DialogContent>
                        <Typography>
                            {memberToRemove?.id === user?.id 
                                ? `Are you sure you want to leave the channel? You will no longer be able to see or send messages here.` 
                                : `Are you sure you want to remove ${memberToRemove?.firstName} ${memberToRemove?.lastName} from this channel?`}
                        </Typography>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setRemoveConfirmOpen(false)}>Cancel</Button>
                        <Button variant="contained" color="error" onClick={confirmRemoveMember}>
                            {memberToRemove?.id === user?.id ? 'Leave' : 'Remove'}
                        </Button>
                    </DialogActions>
                </Dialog>
            </Box>
        </Fade>
    );
};

export default ProjectDiscussion;
