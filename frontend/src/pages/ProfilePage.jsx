import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  User,
  Shield,
  FileText,
  Bell,
  Camera,
  CheckCircle,
  LogOut,
  Smartphone,
  Laptop,
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { useDropzone } from 'react-dropzone';
import PropTypes from 'prop-types';

import { getMe, updateProfile, uploadAvatar } from '@/api/users.api';
import { initiateKYC, uploadDocument, getKycStatus } from '@/api/kyc.api';
import { changePassword } from '@/api/auth.api';
import useAuthStore from '@/store/auth.store'; 
import { Button, Card, Input, Badge, Avatar, Skeleton } from '@/components/ui';
import { DocumentUpload } from '@/components/features/kyc/DocumentUpload';
import { formatDate } from '@/utils/format';
import { queryKeys } from '@/utils/queryKeys';
import { profileSchema, passwordSchema } from '@/utils/validators';
import { KYC_STATUS } from '@/utils/constants';
import cn from '@/utils/cn';

/**
 * Tab navigation component
 */
function TabNav({ tabs, activeTab, onChange }) {
  return (
    <div className="border-b border-surface-border">
      <div className="flex space-x-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'flex items-center gap-2 px-1 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-brand-500 text-brand-500'
                  : 'border-transparent text-ink-secondary hover:text-ink-primary'
              )}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

TabNav.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      icon: PropTypes.elementType.isRequired,
    })
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
};

/**
 * Avatar upload component
 */
function AvatarUpload({ currentAvatar, onUpload }) {
  const [preview, setPreview] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setPreview(previewUrl);
      onUpload(file);
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        'relative w-24 h-24 rounded-full cursor-pointer overflow-hidden group',
        isDragActive && 'ring-2 ring-brand-500'
      )}
    >
      <input {...getInputProps()} />
      <Avatar
        src={preview || currentAvatar}
        name="User avatar"
        size="lg"
        className="w-full h-full"
      />
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <Camera size={20} className="text-white" />
      </div>
    </div>
  );
}

AvatarUpload.propTypes = {
  currentAvatar: PropTypes.string,
  onUpload: PropTypes.func.isRequired,
};

/**
 * Session item component
 */
function SessionItem({ device, location, lastActive, current }) {
  return (
    <div className="flex items-center justify-between p-4 bg-surface-elevated rounded-lg">
      <div className="flex items-center gap-3">
        {device.includes('Mobile') ? (
          <Smartphone size={20} className="text-ink-secondary" />
        ) : (
          <Laptop size={20} className="text-ink-secondary" />
        )}
        <div>
          <p className="text-ink-primary font-medium">
            {device}
            {current && (
              <Badge variant="success" className="ml-2">Current</Badge>
            )}
          </p>
          <p className="text-xs text-ink-secondary">
            {location} • Last active {formatDate(lastActive)}
          </p>
        </div>
      </div>
      {!current && (
        <Button variant="ghost" size="sm" className="text-status-error">
          Revoke
        </Button>
      )}
    </div>
  );
}

SessionItem.propTypes = {
  device: PropTypes.string.isRequired,
  location: PropTypes.string.isRequired,
  lastActive: PropTypes.string.isRequired,
  current: PropTypes.bool,
};

/**
 * Main Profile page
 */
export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState('info');
  const [avatarFile, setAvatarFile] = useState(null);
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);

  const { data: user, isLoading } = useQuery({
    queryKey: queryKeys.admin.users(),
    queryFn: getMe,
  });

  const { data: kycStatus } = useQuery({
    queryKey: queryKeys.kyc.status(),
    queryFn: getKycStatus,
  });

  const infoForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: user,
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
  });

  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(queryKeys.users.me, updatedUser);
      toast.success('Profile updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Update failed');
    },
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      toast.success('Avatar updated');
      setAvatarFile(null);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      toast.success('Password changed successfully');
      passwordForm.reset();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Password change failed');
    },
  });

  const handleInfoSubmit = (data) => {
    updateProfileMutation.mutate(data);
  };

  const handlePasswordSubmit = (data) => {
    changePasswordMutation.mutate(data);
  };

  const handleAvatarUpload = (file) => {
    setAvatarFile(file);
    const formData = new FormData();
    formData.append('avatar', file);
    uploadAvatarMutation.mutate(formData);
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const tabs = [
    { id: 'info', label: 'Personal Info', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'kyc', label: 'KYC Verification', icon: FileText },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  const sessions = [
    {
      device: 'Chrome on MacBook Pro',
      location: 'San Francisco, CA',
      lastActive: new Date().toISOString(),
      current: true,
    },
    {
      device: 'Safari on iPhone 14',
      location: 'San Francisco, CA',
      lastActive: '2024-02-01T10:30:00Z',
    },
    {
      device: 'Firefox on Windows PC',
      location: 'New York, NY',
      lastActive: '2024-01-28T15:45:00Z',
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const currentKycStatus = user?.kycStatus || kycStatus?.status || 'not_started';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-ink-primary">Profile</h1>

      <Card className="p-6">
        <div className="flex items-center gap-6">
          <AvatarUpload
            currentAvatar={user?.avatar}
            onUpload={handleAvatarUpload}
          />
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-ink-primary">
              {user?.fullName}
            </h2>
            <p className="text-ink-secondary">{user?.email}</p>
            <p className="text-sm text-ink-secondary mt-1">
              Member since {format(new Date(user?.createdAt || Date.now()), 'MMMM yyyy')}
            </p>
          </div>
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut size={18} className="mr-2" />
            Sign Out
          </Button>
        </div>
      </Card>

      <TabNav tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <div className="space-y-6">
        {activeTab === 'info' && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-ink-primary mb-4">
              Personal Information
            </h3>
            <form onSubmit={infoForm.handleSubmit(handleInfoSubmit)} className="space-y-5 max-w-md">
              <Input
                label="Full Name"
                {...infoForm.register('fullName')}
                error={infoForm.formState.errors.fullName?.message}
              />
              <Input
                label="Email"
                type="email"
                {...infoForm.register('email')}
                error={infoForm.formState.errors.email?.message}
              />
              <Input
                label="Phone"
                type="tel"
                {...infoForm.register('phone')}
                error={infoForm.formState.errors.phone?.message}
              />
              <Input
                label="Address"
                {...infoForm.register('address')}
                error={infoForm.formState.errors.address?.message}
              />
              <Button
                type="submit"
                variant="primary"
                loading={updateProfileMutation.isPending}
              >
                Save Changes
              </Button>
            </form>
          </Card>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-ink-primary mb-4">
                Change Password
              </h3>
              <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="space-y-5 max-w-md">
                <Input
                  label="Current Password"
                  type="password"
                  {...passwordForm.register('currentPassword')}
                  error={passwordForm.formState.errors.currentPassword?.message}
                />
                <Input
                  label="New Password"
                  type="password"
                  {...passwordForm.register('newPassword')}
                  error={passwordForm.formState.errors.newPassword?.message}
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  {...passwordForm.register('confirmPassword')}
                  error={passwordForm.formState.errors.confirmPassword?.message}
                />
                <Button
                  type="submit"
                  variant="primary"
                  loading={changePasswordMutation.isPending}
                >
                  Update Password
                </Button>
              </form>
            </Card>

            <Card className="p-6">
              <h3 className="text-lg font-semibold text-ink-primary mb-4">
                Active Sessions
              </h3>
              <div className="space-y-3">
                {sessions.map((session, index) => (
                  <SessionItem key={index} {...session} />
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'kyc' && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-ink-primary mb-4">
              KYC Verification
            </h3>
            
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Badge
                  variant={
                    currentKycStatus === 'verified'
                      ? 'success'
                      : currentKycStatus === 'pending'
                      ? 'warning'
                      : 'error'
                  }
                >
                  {KYC_STATUS[currentKycStatus] || 'Not Started'}
                </Badge>
                {currentKycStatus === 'verified' && (
                  <span className="text-sm text-ink-secondary flex items-center gap-1">
                    <CheckCircle size={16} className="text-status-success" />
                    Your identity has been verified
                  </span>
                )}
              </div>

              {currentKycStatus !== 'verified' && (
                <>
                  <DocumentUpload
                    type="id_front"
                    label="ID Front"
                    accept="image/*,application/pdf"
                    maxSize={5}
                    onUpload={(file) => uploadDocument('id_front', file)}
                  />
                  <DocumentUpload
                    type="id_back"
                    label="ID Back"
                    accept="image/*,application/pdf"
                    maxSize={5}
                    onUpload={(file) => uploadDocument('id_back', file)}
                  />
                  
                  <Button
                    variant="primary"
                    className="mt-4"
                    disabled={currentKycStatus === 'pending'}
                    onClick={() => initiateKYC()}
                  >
                    Submit for Verification
                  </Button>
                </>
              )}
            </div>
          </Card>
        )}

        {activeTab === 'notifications' && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-ink-primary mb-4">
              Notification Preferences
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-elevated rounded-lg">
                <div>
                  <p className="text-ink-primary font-medium">Email Notifications</p>
                  <p className="text-sm text-ink-secondary">Receive updates via email</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-surface-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-surface-elevated rounded-lg">
                <div>
                  <p className="text-ink-primary font-medium">Push Notifications</p>
                  <p className="text-sm text-ink-secondary">Real-time alerts on your device</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-surface-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-surface-elevated rounded-lg">
                <div>
                  <p className="text-ink-primary font-medium">SMS Alerts</p>
                  <p className="text-sm text-ink-secondary">Transaction notifications via SMS</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-surface-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500"></div>
                </label>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

ProfilePage.propTypes = {};