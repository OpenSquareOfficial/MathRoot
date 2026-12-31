import React from 'react';
import type { MasteryStatus } from '../types';
import { getMasteryStatusLabel } from '../engine/mastery-engine';

export const StatusBadge: React.FC<{ status: MasteryStatus; label?: string }> = ({
  status,
  label,
}) => (
  <span className={`badge status-${status}`}>
    <span className="badge-dot" aria-hidden="true" />
    {label ?? getMasteryStatusLabel(status)}
  </span>
);
