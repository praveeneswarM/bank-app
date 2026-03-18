import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '@/store/auth.store';
import { getMe, updateProfile, uploadAvatar } from '@/api/users.api';
import { changePassword } from '@/api/auth.api';
import { queryKeys } from '@/utils/queryKeys';
import toast from 'react-hot-toast';

/**
 * Custom hook for authentication and user profile
 * @returns {Object} Auth state and methods
 */
const useAuth = () => {
  const queryClient = useQueryClient();
  const { user: storeUser, accessToken, updateUser } = useAuthStore();

  // Get user profile
  const {
    data: user,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.users.profile(),
    queryFn: getMe,
    enabled: !!accessToken,
    initialData: storeUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      updateUser(data);
      queryClient.setQueryData(queryKeys.users.profile(), data);
      toast.success('Profile updated successfully');
    },
  });

  // Upload avatar mutation
  const uploadAvatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (data) => {
      updateUser(data);
      queryClient.setQueryData(queryKeys.users.profile(), data);
      toast.success('Avatar updated successfully');
    },
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      toast.success('Password changed successfully');
    },
  });

  // Memoized values
  const isAuthenticated = useMemo(() => !!accessToken, [accessToken]);
  const fullName = useMemo(() => {
    if (!user) return '';
    return `${user.firstName} ${user.lastName}`;
  }, [user]);

  return {
    user,
    isLoading,
    error,
    isAuthenticated,
    fullName,
    refetch,
    updateProfile: updateProfileMutation.mutateAsync,
    isUpdatingProfile: updateProfileMutation.isPending,
    uploadAvatar: uploadAvatarMutation.mutateAsync,
    isUploadingAvatar: uploadAvatarMutation.isPending,
    changePassword: changePasswordMutation.mutateAsync,
    isChangingPassword: changePasswordMutation.isPending,
  };
};

export default useAuth;