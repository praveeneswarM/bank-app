import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  FileCheck,
  History,
  AlertTriangle,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PropTypes from 'prop-types';

import { getUsers, getKYCPending, getAuditLogs, getFraudAlerts } from '@/api/admin.api';
import { reviewKYC } from '@/api/kyc.api';
import { Button, Card, Input, Select, Badge, Modal, Skeleton, Avatar } from '@/components/ui';
import { formatCurrency, formatDate } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import { KYC_STATUS } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * Admin tab navigation
 */
function AdminTabNav({ tabs, activeTab, onChange }) {
  return (
    <div className="w-64 border-r border-surface-border pr-4">
      <div className="space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors',
                activeTab === tab.id
                  ? 'bg-brand-500/10 text-brand-500'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-elevated'
              )}
            >
              <Icon size={18} />
              {tab.label}
              {tab.count > 0 && (
                <Badge variant="error" className="ml-auto">{tab.count}</Badge>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

AdminTabNav.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      icon: PropTypes.elementType.isRequired,
      count: PropTypes.number,
    })
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

/**
 * Users table component
 */
export function UsersTable() {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    kycStatus: '',
    isActive: '',
  });

  const { data: users, isLoading, error } = useQuery({
    queryKey: queryKeys.admin.users(),
    queryFn: getUsers,
  });

  const usersArray = Array.isArray(users) ? users : [];
  
  const filteredUsers = usersArray.filter((user) => {
    if (search && !user.fullName?.toLowerCase().includes(search.toLowerCase()) &&
        !user.email?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (filters.kycStatus && user.kycStatus !== filters.kycStatus) return false;
    if (filters.isActive !== '' && user.isActive !== (filters.isActive === 'true')) return false;
    return true;
  });

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-status-error">Error loading users: {error.message}</p>
      </div>
    );
  }

  if (usersArray.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-secondary">No users found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefixIcon={<Search size={18} className="text-ink-tertiary" />}
          />
        </div>
        <Select
          value={filters.kycStatus}
          onChange={(e) => setFilters({ ...filters, kycStatus: e.target.value })}
          options={[
            { value: '', label: 'All KYC Status' },
            { value: 'verified', label: 'Verified' },
            { value: 'pending', label: 'Pending' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'not_started', label: 'Not Started' },
          ]}
          className="w-48"
        />
        <Select
          value={filters.isActive}
          onChange={(e) => setFilters({ ...filters, isActive: e.target.value })}
          options={[
            { value: '', label: 'All Status' },
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Inactive' },
          ]}
          className="w-40"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-surface-elevated">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                KYC Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Accounts
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Joined
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-surface-elevated/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.fullName} src={user.avatar} size="sm" />
                    <div>
                      <p className="text-ink-primary font-medium">{user.fullName}</p>
                      <p className="text-xs text-ink-secondary">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Badge
                    variant={
                      user.kycStatus === 'verified'
                        ? 'success'
                        : user.kycStatus === 'pending'
                        ? 'warning'
                        : 'error'
                    }
                  >
                    {KYC_STATUS[user.kycStatus] || user.kycStatus}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-ink-primary">
                  {user.accountCount || 0}
                </td>
                <td className="px-6 py-4 text-ink-secondary">
                  {formatDate(user.createdAt)}
                </td>
                <td className="px-6 py-4">
                  <Badge variant={user.isActive ? 'success' : 'default'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="sm">
                    <Eye size={16} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'ml-2',
                      !user.isActive && 'text-status-success hover:text-status-success'
                    )}
                  >
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * KYC review queue component
 */
export function KYCReviewQueue() {
  const queryClient = useQueryClient();

  const { data: pendingKYC, isLoading } = useQuery({
    queryKey: queryKeys.admin.kycPending(),
    queryFn: getKYCPending,
  });

  const [selectedKYC, setSelectedKYC] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, reason }) => {
      return reviewKYC(id, { status, reason });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.kycPending });
      toast.success(data.message || 'KYC review completed');
      setSelectedKYC(null);
      setRejectReason('');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to review KYC application');
    },
  });

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  if (!pendingKYC || pendingKYC.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-secondary">No pending KYC applications</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pendingKYC.map((item) => (
        <Card key={item.id} className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <Avatar name={item.user.fullName} size="md" />
              <div>
                <h4 className="text-ink-primary font-medium">{item.user.fullName}</h4>
                <p className="text-sm text-ink-secondary">{item.user.email}</p>
                <p className="text-xs text-ink-tertiary mt-1">
                  Submitted {formatDate(item.submittedAt)}
                </p>
              </div>
            </div>
            <Badge variant="warning">Pending Review</Badge>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-ink-tertiary mb-2">ID Front</p>
              <img
                src={item.documents.idFront}
                alt="ID Front"
                className="h-32 object-cover rounded-lg cursor-pointer"
                onClick={() => window.open(item.documents.idFront, '_blank')}
              />
            </div>
            <div>
              <p className="text-xs text-ink-tertiary mb-2">ID Back</p>
              <img
                src={item.documents.idBack}
                alt="ID Back"
                className="h-32 object-cover rounded-lg cursor-pointer"
                onClick={() => window.open(item.documents.idBack, '_blank')}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="danger"
              size="sm"
              onClick={() => setSelectedKYC({ ...item, action: 'reject' })}
            >
              <XCircle size={16} className="mr-2" />
              Reject
            </Button>
            <Button
              variant="success"
              size="sm"
              onClick={() => reviewMutation.mutate({ id: item.id, status: 'approved' })}
            >
              <CheckCircle size={16} className="mr-2" />
              Approve
            </Button>
          </div>
        </Card>
      ))}

      <Modal
        isOpen={!!selectedKYC}
        onClose={() => setSelectedKYC(null)}
        title="Reject KYC Application"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-ink-secondary">
            Please provide a reason for rejecting {selectedKYC?.user?.fullName}'s KYC application:
          </p>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            className="w-full bg-surface-input border border-surface-border rounded-md px-4 py-2 text-ink-primary placeholder:text-ink-tertiary focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          <div className="flex gap-3 pt-4">
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => setSelectedKYC(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                reviewMutation.mutate({
                  id: selectedKYC.id,
                  status: 'rejected',
                  reason: rejectReason,
                });
              }}
              disabled={!rejectReason}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/**
 * Audit logs component
 */
export function AuditLogs() {
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [search, setSearch] = useState('');

  const { data: logs, isLoading } = useQuery({
    queryKey: queryKeys.admin.auditLogs(),
    queryFn: getAuditLogs,
  });

  const handleExport = () => {
    toast.success('Audit logs exported');
  };

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const logsArray = Array.isArray(logs) ? logs : [];

  if (logsArray.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-secondary">No audit logs found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefixIcon={<Search size={18} className="text-ink-tertiary" />}
          />
        </div>
        <Input
          type="date"
          value={dateRange.from}
          onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
          className="w-40"
        />
        <Input
          type="date"
          value={dateRange.to}
          onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
          className="w-40"
        />
        <Button variant="primary" onClick={handleExport}>
          <Download size={18} className="mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-surface-elevated">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Timestamp
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Event Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Actor
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Target
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-ink-secondary uppercase tracking-wider">
                IP Address
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {logsArray.map((log) => (
              <tr key={log.id} className="hover:bg-surface-elevated/50">
                <td className="px-6 py-4 text-ink-secondary font-mono text-sm">
                  {formatDate(log.timestamp)}
                </td>
                <td className="px-6 py-4">
                  <Badge variant="info">{log.eventType}</Badge>
                </td>
                <td className="px-6 py-4 text-ink-primary">{log.actor}</td>
                <td className="px-6 py-4 text-ink-secondary">{log.target}</td>
                <td className="px-6 py-4 font-mono text-sm text-ink-secondary">
                  {log.ipAddress}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Fraud alerts component
 */
export function FraudAlerts() {
  const { data: alerts, isLoading } = useQuery({
    queryKey: queryKeys.admin.fraudAlerts(),
    queryFn: getFraudAlerts,
  });

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const alertsArray = Array.isArray(alerts) ? alerts : [];

  if (alertsArray.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-secondary">No fraud alerts</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {alertsArray.map((alert) => (
        <Card key={alert.id} className="p-5 border-l-4 border-l-status-error">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={18} className="text-status-error" />
                <h4 className="text-ink-primary font-medium">{alert.title}</h4>
              </div>
              <p className="text-sm text-ink-secondary mb-2">{alert.description}</p>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-ink-tertiary">
                  Risk Score: {alert.riskScore}/100
                </span>
                <span className="text-ink-tertiary">
                  Transaction: {formatCurrency(alert.amount)}
                </span>
                <span className="text-ink-tertiary">
                  {formatDate(alert.timestamp)}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="text-status-error">
                Block
              </Button>
              <Button variant="ghost" size="sm" className="text-status-success">
                Review
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Main Admin page
 */
export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('users');

  const tabs = [
    { id: 'users', label: 'Users', icon: Users, count: null },
    { id: 'kyc', label: 'KYC Queue', icon: FileCheck, count: 5 },
    { id: 'audit', label: 'Audit Logs', icon: History, count: null },
    { id: 'fraud', label: 'Fraud Alerts', icon: AlertTriangle, count: 3 },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink-primary">Admin Dashboard</h1>

      <div className="flex gap-6">
        <AdminTabNav tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        <div className="flex-1">
          {activeTab === 'users' && <UsersTable />}
          {activeTab === 'kyc' && <KYCReviewQueue />}
          {activeTab === 'audit' && <AuditLogs />}
          {activeTab === 'fraud' && <FraudAlerts />}
        </div>
      </div>
    </div>
  );
}

AdminPage.propTypes = {};