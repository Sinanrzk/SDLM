import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    TextField,
    Box,
    useTheme,
    useMediaQuery,
    alpha
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    content: string | React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    isDangerous?: boolean;
    requireInput?: string;
    onConfirm: () => void;
    onClose: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    open,
    title,
    content,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isDangerous = false,
    requireInput,
    onConfirm,
    onClose
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const [inputValue, setInputValue] = useState('');

    const isConfirmDisabled = requireInput ? inputValue !== requireInput : false;

    const handleConfirm = () => {
        if (!isConfirmDisabled) {
            onConfirm();
            setInputValue(''); // Reset on success
        }
    };

    const handleClose = () => {
        setInputValue(''); // Reset on close
        onClose();
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth fullScreen={isMobile}>
            <DialogTitle sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                backgroundColor: isDangerous ? alpha(theme.palette.error.main, 0.1) : theme.palette.background.default,
                color: isDangerous ? theme.palette.error.main : theme.palette.text.primary,
                borderBottom: `1px solid ${theme.palette.divider}`
            }}>
                {isDangerous && <WarningAmberIcon color="error" />}
                {title}
            </DialogTitle>
            <DialogContent sx={{ mt: 3 }}>
                {typeof content === 'string' ? (
                    <Typography variant="body1" sx={{ mb: requireInput ? 3 : 0 }}>
                        {content}
                    </Typography>
                ) : (
                    <Box sx={{ mb: requireInput ? 3 : 0 }}>
                        {content}
                    </Box>
                )}

                {requireInput && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            Please type <strong>{requireInput}</strong> to confirm.
                        </Typography>
                        <TextField
                            fullWidth
                            size="small"
                            variant="outlined"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={requireInput}
                            autoFocus
                        />
                    </Box>
                )}
            </DialogContent>
            <DialogActions sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
                <Button onClick={handleClose} variant="outlined" color="inherit">
                    {cancelText}
                </Button>
                <Button
                    onClick={handleConfirm}
                    variant="contained"
                    color={isDangerous ? 'error' : 'primary'}
                    disabled={isConfirmDisabled}
                >
                    {confirmText}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmDialog;
