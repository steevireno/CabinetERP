interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info' | 'neutral';
}

const variants: Record<string, string> = {
  default: 'bg-blue-100 text-blue-800',
  success: 'bg-emerald-100 text-emerald-800',
  warning: 'bg-amber-100 text-amber-800',
  error: 'bg-red-100 text-red-800',
  info: 'bg-sky-100 text-sky-800',
  neutral: 'bg-gray-100 text-gray-700',
};

export function Badge({ label, variant = 'default' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      {label}
    </span>
  );
}

export function projectStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    estimating: { label: 'Estimating', variant: 'info' },
    approved: { label: 'Approved', variant: 'success' },
    in_production: { label: 'In Production', variant: 'warning' },
    quality_check: { label: 'QC', variant: 'warning' },
    delivered: { label: 'Delivered', variant: 'success' },
    invoiced: { label: 'Invoiced', variant: 'default' },
    completed: { label: 'Completed', variant: 'success' },
    cancelled: { label: 'Cancelled', variant: 'error' },
  };
  const v = map[status] ?? { label: status, variant: 'neutral' as BadgeProps['variant'] };
  return <Badge label={v.label} variant={v.variant} />;
}

export function poStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    draft: { label: 'Draft', variant: 'neutral' },
    sent: { label: 'Sent', variant: 'info' },
    acknowledged: { label: 'Acknowledged', variant: 'success' },
    partial: { label: 'Partial', variant: 'warning' },
    received: { label: 'Received', variant: 'success' },
    cancelled: { label: 'Cancelled', variant: 'error' },
  };
  const v = map[status] ?? { label: status, variant: 'neutral' as BadgeProps['variant'] };
  return <Badge label={v.label} variant={v.variant} />;
}

export function invoiceStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    draft: { label: 'Draft', variant: 'neutral' },
    sent: { label: 'Sent', variant: 'info' },
    partial: { label: 'Partial', variant: 'warning' },
    paid: { label: 'Paid', variant: 'success' },
    overdue: { label: 'Overdue', variant: 'error' },
    cancelled: { label: 'Cancelled', variant: 'error' },
    void: { label: 'Void', variant: 'neutral' },
  };
  const v = map[status] ?? { label: status, variant: 'neutral' as BadgeProps['variant'] };
  return <Badge label={v.label} variant={v.variant} />;
}
