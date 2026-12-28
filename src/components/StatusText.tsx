export function StatusText({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  let colorClass = 'text-[#475569]';
  let label = value;

  switch (normalized) {
    case 'active':
    case 'present':
    case 'paid':
    case 'published':
    case 'graduated':
      colorClass = 'text-[#15803D]';
      label = value.charAt(0).toUpperCase() + value.slice(1);
      break;
    case 'late':
    case 'pending':
    case 'draft':
    case 'probation':
    case 'on_leave':
    case 'excused':
      colorClass = 'text-[#B45309]';
      label = normalized === 'on_leave' ? 'On leave' : value.charAt(0).toUpperCase() + value.slice(1);
      break;
    case 'absent':
    case 'overdue':
    case 'withdrawn':
    case 'inactive':
      colorClass = 'text-[#B91C1C]';
      label = value.charAt(0).toUpperCase() + value.slice(1);
      break;
    case 'waived':
      colorClass = 'text-[#64748B]';
      label = 'Waived';
      break;
    default:
      label = value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
  }

  return <span className={`text-xs font-medium whitespace-nowrap ${colorClass}`}>{label}</span>;
}
