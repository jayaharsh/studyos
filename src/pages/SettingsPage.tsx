import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Icon } from '../components/ui/Icon';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../contexts/AuthContext';
import { signOut } from '../lib/auth';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <span className="text-[13px] text-ink4">{label}</span>
      <span className="text-[13px] text-ink font-medium">{value}</span>
    </div>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <PageWrapper max="max-w-[640px]">
      <h1 className="text-[24px] font-semibold tracking-tighter2 mb-6">Settings</h1>

      {/* Profile card */}
      <Card padded className="mb-6">
        <div className="flex items-center gap-4 mb-5">
          <Avatar name={profile?.name ?? 'Student'} size={52} />
          <div>
            <p className="text-[16px] font-semibold text-ink">{profile?.name ?? 'Student'}</p>
            <p className="text-[13px] text-ink4">{user?.email ?? ''}</p>
          </div>
        </div>

        <Row label="Grade" value={profile?.grade ? `Grade ${profile.grade}` : 'Not set'} />
        <Row label="Board" value={profile?.board ?? 'Not set'} />
        <Row
          label="Subjects"
          value={profile?.subjects?.length ? profile.subjects.join(', ') : 'Not set'}
        />
      </Card>

      {/* AI-managed note */}
      <Card padded className="mb-6 bg-brandSoft border-brand/20">
        <div className="flex items-start gap-3">
          <Icon name="sparkles" size={16} className="text-brand flex-shrink-0 mt-0.5" />
          <p className="text-[13px] text-ink2 leading-relaxed">
            Your profile is managed by the AI. To change your grade, board, or subjects,
            just tell the AI on the home screen — e.g. "I dropped Biology this term."
          </p>
        </div>
      </Card>

      {/* Account actions */}
      <Card padded>
        <p className="text-[13px] font-medium text-ink2 mb-3">Account</p>
        <Button variant="danger" size="md" className="w-full" onClick={() => void handleSignOut()}>
          <Icon name="log-out" size={15} /> Sign out
        </Button>
      </Card>
    </PageWrapper>
  );
}
