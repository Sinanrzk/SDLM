import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import PersonalPerformance from './PersonalPerformance.tsx';
import TeamPerformance from './TeamPerformance.tsx';
import { isManagementRole } from '../../constants/roles';
import { Fade } from '@mui/material';

const PerformanceIndex: React.FC = () => {
    const { user } = useSelector((state: RootState) => state.auth);
    const isAdminOrPM = isManagementRole(user?.globalRole);

    if (isAdminOrPM) {
        return (
            <Fade in timeout={400}>
                <div>
                    <TeamPerformance />
                </div>
            </Fade>
        );
    }

    return (
        <Fade in timeout={400}>
            <div>
                <PersonalPerformance />
            </div>
        </Fade>
    );
};

export default PerformanceIndex;
