import React from 'react';
import TeamManager from '../../team/TeamManager';

/**
 * Staff tab inside a business. Employee logins are now managed for the whole account
 * (business, farm and livestock), so this opens the same team screen with this business selected.
 */
const StaffTab = ({ businessId }) => <TeamManager businessId={businessId} />;

export default StaffTab;
