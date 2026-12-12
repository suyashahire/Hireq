'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Search,
  Filter,
  UserCheck,
  UserX,
  MoreVertical,
  Mail,
  Calendar,
  Shield,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  Power,
  AlertTriangle,
  X
} from 'lucide-react';
import * as api from '@/lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  account_status: string;
  is_active: boolean;
  created_at: string;
  approved_at?: string;
  approved_by?: string;
  rejection_reason?: string;
}

export default function AdminUsersPage() {
  const searchParams = useSearchParams();
  const filterParam = searchParams.get('filter');
  
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>(filterParam === 'pending' ? 'pending' : 'all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [actionsMenuUser, setActionsMenuUser] = useState<string | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchQuery, roleFilter, statusFilter]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const data = await api.getAllUsers();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch users');
    } finally {
      setIsLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
      );
    }
    
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user => user.account_status === statusFilter);
    }
    
    setFilteredUsers(filtered);
  };

  const handleApprove = async (userId: string) => {
    try {
      await api.approveUser(userId);
      setSuccess('User approved successfully');
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve user');
    }
  };

  const handleReject = async () => {
    if (!selectedUser) return;
    
    try {
      await api.rejectUser(selectedUser.id, rejectReason || 'Account rejected by administrator');
      setSuccess('User rejected');
      setShowRejectModal(false);
      setSelectedUser(null);
      setRejectReason('');
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject user');
    }
  };

  const openRejectModal = (user: User) => {
    setSelectedUser(user);
    setShowRejectModal(true);
  };

  const handleToggleActive = async (userId: string) => {
    try {
      setActionsMenuUser(null);
      const result = await api.toggleUserActive(userId);
      setSuccess(result.message || 'User status updated');
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle user status');
    }
  };

  const openDeleteModal = (user: User) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
    setActionsMenuUser(null);
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      await api.deleteUser(selectedUser.id);
      setSuccess('User deleted successfully');
      setShowDeleteModal(false);
      setSelectedUser(null);
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const handleViewDetail = async (user: User) => {
    setActionsMenuUser(null);
    try {
      const detail = await api.getUserDetail(user.id);
      setDetailUser({ ...user, ...detail } as User);
      setShowDetailModal(true);
    } catch {
      setDetailUser(user);
      setShowDetailModal(true);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-lg bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] shadow-2xs">
            Administrator
          </span>
        );
      case 'hr_manager':
        return (
          <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white">
            Recruiter
          </span>
        );
      case 'candidate':
        return (
          <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
            Candidate
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA]">
            {role}
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-[10px] font-mono font-semibold rounded-lg">
            <CheckCircle2 className="h-3 w-3" />
            Approved
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 text-[10px] font-mono font-semibold rounded-lg">
            <Clock className="h-3 w-3" />
            Pending
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40 text-[10px] font-mono font-semibold rounded-lg">
            <XCircle className="h-3 w-3" />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#E5E7EB] dark:border-[#27272A] border-t-[#18181B] dark:border-t-white rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]">Loading directory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white mb-1">
          User Directory
        </h1>
        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
          Audit account credentials, role permissions, and access status
        </p>
      </div>

      {/* Alerts */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>
          <button onClick={() => setError('')} className="ml-auto text-rose-500 hover:text-rose-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-start gap-2.5"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 dark:text-emerald-300">{success}</p>
        </motion.div>
      )}

      {/* Filters Bar */}
      <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] p-3.5 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
            />
          </div>
          
          {/* Role Filter */}
          <div className="sm:w-44">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-[#18181B] dark:text-white focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all cursor-pointer"
            >
              <option value="all">All Roles</option>
              <option value="hr_manager">Recruiter (HR)</option>
              <option value="candidate">Candidate</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          
          {/* Status Filter */}
          <div className="sm:w-44">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-[#18181B] dark:text-white focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-[#12131A] rounded-2xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F8F9FD]/60 dark:bg-[#18181B]/40 border-b border-[#E5E7EB] dark:border-[#27272A]">
              <tr>
                <th className="px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Identity
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Role
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Status
                </th>
                <th className="px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Registered
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-[#71717A] dark:text-[#A1A1AA]">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-semibold text-[#18181B] dark:text-white">No users match criteria</p>
                    <p className="text-[11px] mt-0.5">Adjust filter terms or search query</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-[#F8F9FD]/60 dark:hover:bg-[#18181B]/40 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center font-bold text-xs text-[#18181B] dark:text-white flex-shrink-0">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                            {user.name}
                          </p>
                          <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1 truncate">
                            <Mail className="h-2.5 w-2.5 flex-shrink-0" />
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {getRoleBadge(user.role)}
                    </td>
                    <td className="px-5 py-3.5">
                      {getStatusBadge(user.account_status)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 flex-shrink-0 text-[#A1A1AA]" />
                        {formatDate(user.created_at)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {user.account_status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(user.id)}
                              className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-lg transition-colors"
                              title="Approve user"
                            >
                              <UserCheck className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => openRejectModal(user)}
                              className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors"
                              title="Reject user"
                            >
                              <UserX className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {user.role !== 'admin' && (
                          <div className="relative">
                            <button
                              onClick={() => setActionsMenuUser(actionsMenuUser === user.id ? null : user.id)}
                              className="p-1.5 text-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] rounded-lg transition-colors"
                              title="More options"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            <AnimatePresence>
                              {actionsMenuUser === user.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setActionsMenuUser(null)}
                                  />
                                  <motion.div
                                    initial={{ opacity: 0, y: -4, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -4, scale: 0.96 }}
                                    transition={{ duration: 0.12 }}
                                    className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#18181B] shadow-xl z-20 overflow-hidden py-1"
                                  >
                                    <button
                                      onClick={() => handleViewDetail(user)}
                                      className="w-full px-3 py-2 text-xs text-left flex items-center gap-2 text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                                    >
                                      <Users className="h-3.5 w-3.5" />
                                      View Credentials
                                    </button>
                                    <button
                                      onClick={() => handleToggleActive(user.id)}
                                      className="w-full px-3 py-2 text-xs text-left flex items-center gap-2 text-[#18181B] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                                    >
                                      <Power className="h-3.5 w-3.5" />
                                      {user.is_active ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button
                                      onClick={() => openDeleteModal(user)}
                                      className="w-full px-3 py-2 text-xs text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Delete Account
                                    </button>
                                  </motion.div>
                                </>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Footer */}
      <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
        <span>Total: {users.length}</span>
        <span>&middot;</span>
        <span>Pending: {users.filter(u => u.account_status === 'pending').length}</span>
        <span>&middot;</span>
        <span>Approved: {users.filter(u => u.account_status === 'approved').length}</span>
        <span>&middot;</span>
        <span>Active Filters: {filteredUsers.length}</span>
      </div>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={() => setShowRejectModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#18181B] rounded-2xl p-6 w-full max-w-sm border border-[#E5E7EB] dark:border-[#27272A] shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/50 dark:border-rose-900/30 rounded-xl flex items-center justify-center">
                  <UserX className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                    Reject User Application
                  </h3>
                  <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                    {selectedUser.name}
                  </p>
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  Rejection Reason (Optional)
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Specify reason for application denial..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs bg-[#F8F9FD] dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] rounded-xl text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white resize-none"
                />
              </div>
              
              <div className="flex gap-2.5">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="flex-1 px-3 py-2 text-xs font-semibold border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 px-3 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors shadow-xs"
                >
                  Reject Account
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={() => setShowDeleteModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#18181B] rounded-2xl p-6 w-full max-w-sm border border-[#E5E7EB] dark:border-[#27272A] shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/50 dark:border-rose-900/30 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                    Delete User Identity
                  </h3>
                  <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                    {selectedUser.name}
                  </p>
                </div>
              </div>
              
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-5 leading-relaxed">
                Are you sure you want to permanently delete this user? This action cannot be reversed and removes all associated profiles.
              </p>
              
              <div className="flex gap-2.5">
                <button
                  onClick={() => { setShowDeleteModal(false); setSelectedUser(null); }}
                  className="flex-1 px-3 py-2 text-xs font-semibold border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteUser}
                  className="flex-1 px-3 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors shadow-xs"
                >
                  Delete Identity
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User Detail Modal */}
      <AnimatePresence>
        {showDetailModal && detailUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={() => setShowDetailModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#18181B] rounded-2xl p-6 w-full max-w-md border border-[#E5E7EB] dark:border-[#27272A] shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-[#F8F9FD] dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center font-bold text-sm text-[#18181B] dark:text-white">
                  {detailUser.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-white">
                    {detailUser.name}
                  </h3>
                  <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA]">{detailUser.email}</p>
                </div>
              </div>
              
              <div className="space-y-3 py-2 border-y border-[#E5E7EB] dark:border-[#27272A]">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A] dark:text-[#A1A1AA] mb-1">Role</p>
                    {getRoleBadge(detailUser.role)}
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A] dark:text-[#A1A1AA] mb-1">Status</p>
                    {getStatusBadge(detailUser.account_status)}
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A] dark:text-[#A1A1AA] mb-1">Account Active</p>
                    <span className={`font-mono font-semibold ${detailUser.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {detailUser.is_active ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-[#71717A] dark:text-[#A1A1AA] mb-1">Registration Date</p>
                    <span className="font-mono text-[#18181B] dark:text-white">{formatDate(detailUser.created_at)}</span>
                  </div>
                </div>
                
                {detailUser.rejection_reason && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/30 rounded-xl mt-3">
                    <p className="text-[10px] font-mono uppercase text-rose-600 dark:text-rose-400 mb-0.5">Rejection Reason</p>
                    <p className="text-xs text-rose-700 dark:text-rose-300">{detailUser.rejection_reason}</p>
                  </div>
                )}
              </div>
              
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E7EB] dark:border-[#27272A] text-[#18181B] dark:text-white rounded-xl hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
