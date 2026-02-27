
import { useState, useEffect, useCallback } from 'react';
import { Account } from '../../../types/user';
import {
  getAllAccounts,
  updateAccount,
  deleteAccount,
} from '../../../utils/accountStorage';

const UsersTab = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState('');
  const [roleDropdown, setRoleDropdown] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadAccounts = useCallback(() => {
    setAccounts(getAllAccounts());
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggleRestrict = (account: Account) => {
    const newRestricted = !account.restricted;
    updateAccount(account.id, { restricted: newRestricted });
    loadAccounts();
    showToast(
      newRestricted
        ? `@${account.username} has been restricted`
        : `@${account.username} restriction lifted`,
      newRestricted ? 'error' : 'success'
    );
  };

  const handleChangeRole = (account: Account, role: 'admin' | 'guest') => {
    updateAccount(account.id, { role });
    setRoleDropdown(null);
    loadAccounts();
    showToast(`@${account.username} is now ${role}`);
  };

  const handleDelete = (accountId: string) => {
    deleteAccount(accountId);
    setDeleteConfirm(null);
    loadAccounts();
    showToast('Account deleted');
  };

  const filtered = accounts.filter(acc => {
    const q = search.toLowerCase();
    return (
      acc.username.toLowerCase().includes(q) ||
      acc.displayName.toLowerCase().includes(q)
    );
  });

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  return (
    <div className="relative">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-24 right-8 z-50 px-5 py-3 rounded-lg shadow-xl text-white text-sm font-medium flex items-center gap-2 transition-all duration-300 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          <i className={`ri-${toast.type === 'success' ? 'check' : 'error-warning'}-line text-base`}></i>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-gray-400 text-sm mt-1">
            {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'} registered
          </p>
        </div>
        <div className="relative">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm"></i>
          <input
            type="text"
            placeholder="Search by name or username..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-[#1a1a1a] border border-gray-700 text-white text-sm rounded-lg pl-9 pr-4 py-2.5 w-72 focus:outline-none focus:border-gray-500 placeholder-gray-600"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800 bg-[#0d0d0d]">
              <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined</th>
              <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-16 text-gray-600">
                  <i className="ri-user-search-line text-4xl mb-3 block"></i>
                  <p className="text-sm">No accounts found</p>
                </td>
              </tr>
            ) : (
              filtered.map((acc, idx) => {
                const isOwner = acc.username.toLowerCase() === 'kevin';
                const isLast = idx === filtered.length - 1;

                return (
                  <tr
                    key={acc.id}
                    className={`${!isLast ? 'border-b border-gray-800/60' : ''} hover:bg-white/[0.02] transition-colors`}
                  >
                    {/* User */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-700 to-gray-600 flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-sm font-bold">
                            {acc.displayName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-white text-sm font-semibold">{acc.displayName}</p>
                          <p className="text-gray-500 text-xs">@{acc.username}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-6 py-4">
                      {isOwner ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
                          <i className="ri-shield-star-line text-xs"></i>
                          Owner
                        </span>
                      ) : acc.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                          <i className="ri-shield-check-line text-xs"></i>
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-700/50 text-gray-400 border border-gray-700">
                          <i className="ri-user-line text-xs"></i>
                          Guest
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      {acc.restricted ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30">
                          <i className="ri-forbid-line text-xs"></i>
                          Restricted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-500/15 text-green-400 border border-green-500/30">
                          <i className="ri-checkbox-circle-line text-xs"></i>
                          Active
                        </span>
                      )}
                    </td>

                    {/* Joined */}
                    <td className="px-6 py-4">
                      <span className="text-gray-500 text-sm">{formatDate(acc.createdAt)}</span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      {isOwner ? (
                        <span className="text-gray-700 text-xs italic">Protected</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          {/* Role dropdown */}
                          <div className="relative">
                            <button
                              onClick={() =>
                                setRoleDropdown(roleDropdown === acc.id ? null : acc.id)
                              }
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e1e1e] border border-gray-700 text-gray-300 text-xs rounded-lg hover:border-gray-500 hover:text-white transition-all cursor-pointer whitespace-nowrap"
                            >
                              <i className="ri-shield-line text-xs"></i>
                              Role
                              <i className="ri-arrow-down-s-line text-xs"></i>
                            </button>
                            {roleDropdown === acc.id && (
                              <div className="absolute right-0 top-full mt-1 bg-[#1a1a1a] border border-gray-700 rounded-lg shadow-2xl z-20 overflow-hidden min-w-[130px]">
                                <button
                                  onClick={() => handleChangeRole(acc, 'guest')}
                                  className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap ${
                                    acc.role === 'guest' ? 'text-white font-semibold' : 'text-gray-400'
                                  }`}
                                >
                                  <i className="ri-user-line text-xs"></i>
                                  Guest
                                  {acc.role === 'guest' && <i className="ri-check-line ml-auto text-xs text-green-400"></i>}
                                </button>
                                <button
                                  onClick={() => handleChangeRole(acc, 'admin')}
                                  className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap ${
                                    acc.role === 'admin' ? 'text-white font-semibold' : 'text-gray-400'
                                  }`}
                                >
                                  <i className="ri-shield-check-line text-xs"></i>
                                  Admin
                                  {acc.role === 'admin' && <i className="ri-check-line ml-auto text-xs text-green-400"></i>}
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Restrict toggle */}
                          <button
                            onClick={() => handleToggleRestrict(acc)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                              acc.restricted
                                ? 'bg-green-500/10 border-green-500/40 text-green-400 hover:bg-green-500/20'
                                : 'bg-red-500/10 border-red-500/40 text-red-400 hover:bg-red-500/20'
                            }`}
                          >
                            <i className={`ri-${acc.restricted ? 'lock-unlock' : 'forbid'}-line text-xs`}></i>
                            {acc.restricted ? 'Unrestrict' : 'Restrict'}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeleteConfirm(acc.id)}
                            className="flex items-center justify-center w-8 h-8 bg-[#1e1e1e] border border-gray-700 text-gray-500 rounded-lg hover:border-red-500/50 hover:text-red-400 transition-all cursor-pointer"
                          >
                            <i className="ri-delete-bin-line text-xs"></i>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Close dropdown on outside click */}
      {roleDropdown && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setRoleDropdown(null)}
        />
      )}

      {/* Delete confirm modal */}
      {deleteConfirm && (() => {
        const target = accounts.find(a => a.id === deleteConfirm);
        return (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 px-4">
            <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl p-6 max-w-md w-full">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-red-600/20 flex items-center justify-center flex-shrink-0">
                  <i className="ri-user-unfollow-line text-2xl text-red-500"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Delete Account?</h3>
                  <p className="text-gray-400 text-sm mt-1">
                    This will permanently delete{' '}
                    <span className="text-white font-semibold">@{target?.username}</span>.
                    This cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-[#333] text-white py-2.5 rounded-lg font-semibold hover:bg-[#444] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="flex-1 bg-red-600 text-white py-2.5 rounded-lg font-semibold hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default UsersTab;
