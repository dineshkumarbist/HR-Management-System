import { Component, computed, input } from '@angular/core';

const COLORS: Record<string, string> = {
  Pending: 'bg-warning text-dark',
  Approved: 'bg-success',
  Rejected: 'bg-danger',
  Cancelled: 'bg-secondary',
  Active: 'bg-success',
  Inactive: 'bg-secondary',
  Present: 'bg-success',
  Absent: 'bg-danger',
  Late: 'bg-warning text-dark',
  'Half Day': 'bg-info text-dark',
  'On Leave': 'bg-primary'
};

@Component({
  selector: 'app-status-badge',
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.css'
})
export class StatusBadge {
  status = input.required<string>();
  cssClass = computed(() => COLORS[this.status()] ?? 'bg-dark');
}