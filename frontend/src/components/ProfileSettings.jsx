import { useState } from 'react';
import { KeyRound, MapPin, Save, UserCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { formatDate, isValidMobile } from '../utils/formatters';

const ProfileSettings = () => {
  const { user, workerProfile, updateUserState } = useAuth();
  const [tab, setTab] = useState('profile');

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [address, setAddress] = useState(user?.address || '');
  const [availability, setAvailability] = useState(workerProfile?.availability || 'Available');
  const [specialization, setSpecialization] = useState(workerProfile?.specialization || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error('Full name is required.');
    if (!isValidMobile(mobile)) return toast.error('Enter a valid 10-digit mobile number.');

    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        fullName,
        mobile,
        address,
        ...(user?.role === 'worker' ? { availability, specialization } : {})
      });
      updateUserState(res.data.user, res.data.workerProfile);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      return toast.error('New password must be at least 6 characters.');
    }
    if (newPassword !== confirmPassword) {
      return toast.error('New passwords do not match.');
    }

    setSavingPwd(true);
    try {
      await authService.changePassword({ currentPassword, newPassword, confirmPassword });
      toast.success('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="cc-surface cc-border flex flex-wrap items-center gap-5 rounded-2xl border p-6 shadow-xs">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-sky-400 font-display text-3xl font-extrabold text-white">
          {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">{user?.fullName}</h2>
          <p className="cc-text-muted text-sm capitalize">
            {user?.role} • Member since {formatDate(user?.createdAt)}
          </p>
        </div>
      </div>

      <div className="cc-surface cc-border rounded-2xl border p-6 shadow-xs">
        <div className="cc-border mb-6 flex flex-wrap gap-6 border-b">
          {[
            { id: 'profile', label: 'Edit Profile', icon: UserCheck },
            { id: 'password', label: 'Change Password', icon: KeyRound },
            { id: 'address', label: 'Saved Address', icon: MapPin }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${
                  tab === item.id ? 'border-blue-600 text-blue-600' : 'cc-text-muted border-transparent'
                }`}
              >
                <Icon className="h-4 w-4" /> {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'profile' && (
          <form onSubmit={handleProfileSubmit} className="max-w-lg space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input className="cc-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Mobile Number</label>
              <input className="cc-input" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email Address (read-only)</label>
              <input className="cc-input" value={user?.email || ''} disabled />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Address</label>
              <textarea rows="2" className="cc-input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            {user?.role === 'worker' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Availability</label>
                  <select className="cc-input" value={availability} onChange={(e) => setAvailability(e.target.value)}>
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Specialization</label>
                  <input className="cc-input" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
                </div>
              </div>
            )}
            <button type="submit" disabled={savingProfile} className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
              <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="max-w-md space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Current Password</label>
              <input
                type="password"
                className="cc-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">New Password</label>
              <input
                type="password"
                className="cc-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Confirm New Password</label>
              <input
                type="password"
                className="cc-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={savingPwd} className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
              <KeyRound className="h-4 w-4" /> {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {tab === 'address' && (
          <div className="cc-surface-2 cc-border flex items-start gap-3 rounded-xl border p-4 text-sm">
            <MapPin className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <p className="font-semibold">Registered Service Address</p>
              <p className="cc-text-muted mt-1">{user?.address || 'No address saved yet.'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileSettings;
