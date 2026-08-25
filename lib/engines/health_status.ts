export interface HealthStatusDescription {
  label: string;
  detail: string;
  className: string;
}

export function describeHealthStatus(score: number): HealthStatusDescription {
  if (score <= 0) {
    return {
      label: 'No Data',
      detail: 'Waiting for ledger history',
      className: 'text-[#6B7280] bg-[#F3F3ED] border border-[#DCD8CD]',
    };
  }
  if (score >= 75) {
    return {
      label: 'Healthy',
      detail: 'Status: Healthy (≥75)',
      className: 'text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0]',
    };
  }
  if (score >= 50) {
    return {
      label: 'Watch',
      detail: 'Status: Watch (50–74)',
      className: 'text-[#C9922E] bg-[#FEF9EE] border border-[#F7E5B5]',
    };
  }
  return {
    label: 'Stressed',
    detail: 'Status: Stressed (<50)',
    className: 'text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA]',
  };
}
