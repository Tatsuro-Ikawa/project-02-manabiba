'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useViewMode } from '@/context/ViewModeContext';
import { useClientBoardUnread, useCoachBoardUnread } from '@/hooks/useBoardUnread';
import { isKizukiNoteNavEnabled } from '@/lib/enrollmentCourse';

type SidebarVariant = 'home' | 'trial';

interface LeftSidebarProps {
  variant: SidebarVariant;
  /** トライアル時のみ: 現在のタブ（affirmation | morning_evening | weekly | monthly） */
  trialTab?: string;
  /** モバイル時: サイドバーを開いているか（開いているときのみ表示） */
  isOpen?: boolean;
  /** モバイル時: サイドバーを閉じるコールバック（リンククリックやオーバーレイ用） */
  onClose?: () => void;
}

const KIZUKI_NOTE_DISABLED_HINT =
  '7日間スタートプログラム利用中は、気づきノートはご利用いただけません。';

export default function LeftSidebar({
  variant,
  trialTab,
  isOpen = false,
  onClose,
}: LeftSidebarProps) {
  const pathname = usePathname();
  const { user, userProfile, loading } = useAuth();
  const { mode } = useViewMode();
  const loggedIn = !loading && !!user;
  const kizukiNoteEnabled = loggedIn && isKizukiNoteNavEnabled(userProfile);
  const showAdminAssignments =
    loggedIn && userProfile?.role === 'admin' && mode === 'admin';
  const isCoachRole = userProfile?.role === 'coach' || userProfile?.role === 'senior_coach';
  const isCoachView = loggedIn && mode === 'coach' && !!userProfile && isCoachRole;
  const isClientView = loggedIn && mode === 'client';

  const coachUnread = useCoachBoardUnread(user?.uid, isCoachView);
  const clientUnread = useClientBoardUnread(user?.uid, isClientView && !isCoachRole);
  const showCommNew = isCoachView ? coachUnread.anyUnread : clientUnread.hasUnread;

  const isHome = pathname === '/';
  /** 気づきノート（旧トライアル本編）: `/trial_4w`。コース選択ランディングは含めない */
  const isKizukiNote =
    pathname === '/trial_4w' ||
    (pathname.startsWith('/trial_4w/') &&
      !pathname.startsWith('/trial_4w/landing') &&
      !pathname.startsWith('/trial_4w/settings'));
  const isAppSettings = pathname === '/settings' || pathname.startsWith('/settings/');
  const isStartProgram = pathname.startsWith('/start-program');
  const isCommunication = pathname === '/communication';
  const isAdminAssignments = pathname.startsWith('/admin/assignments');
  const isAdminAiUsage = pathname.startsWith('/admin/ai-usage');

  const handleNav = () => onClose?.();

  return (
    <aside className={`left-sidebar ${isOpen ? 'active' : ''}`}>
      <Link
        href="/"
        className={`sidebar-btn ${isHome ? 'active' : ''}`}
        aria-label="ホーム"
        onClick={handleNav}
      >
        <span className="material-symbols-outlined" aria-hidden>home</span>
        <span>ホーム</span>
      </Link>
      {loggedIn ? (
        <Link
          href="/start-program"
          className={`sidebar-btn ${isStartProgram ? 'active' : ''}`}
          aria-label="7日間スタートプログラム"
          onClick={handleNav}
        >
          <span className="material-symbols-outlined" aria-hidden>play_circle</span>
          <span>スタート</span>
        </Link>
      ) : (
        <span
          className={`sidebar-btn sidebar-btn--disabled${isStartProgram ? ' active' : ''}`}
          aria-label="スタート（利用不可）"
          aria-disabled="true"
          title="ログイン後に利用できます。"
        >
          <span className="material-symbols-outlined" aria-hidden>play_circle</span>
          <span>スタート</span>
        </span>
      )}
      {kizukiNoteEnabled ? (
        <Link
          href="/trial_4w"
          className={`sidebar-btn ${isKizukiNote ? 'active' : ''}`}
          aria-label="気づきノート"
          onClick={handleNav}
        >
          <span className="material-symbols-outlined" aria-hidden>edit_note</span>
          <span>ノート</span>
        </Link>
      ) : (
        <span
          className={`sidebar-btn sidebar-btn--disabled${isKizukiNote ? ' active' : ''}`}
          aria-label="気づきノート（利用不可）"
          aria-disabled="true"
          title={loggedIn ? KIZUKI_NOTE_DISABLED_HINT : 'ログイン後に利用できます。'}
        >
          <span className="material-symbols-outlined" aria-hidden>edit_note</span>
          <span>ノート</span>
        </span>
      )}
      <Link
        href="/communication"
        className={`sidebar-btn ${isCommunication ? 'active' : ''}`}
        aria-label={showCommNew ? 'コミュニケーション（未読あり）' : 'コミュニケーション'}
        onClick={handleNav}
      >
        <span className="sidebar-btn-icon-wrap">
          <span className="material-symbols-outlined" aria-hidden>forum</span>
          {showCommNew ? (
            <span className="board-unread-new board-unread-new--sidebar-dot" aria-hidden>
              New
            </span>
          ) : null}
        </span>
        <span>コミュニケーション</span>
      </Link>
      {showAdminAssignments ? (
        <Link
          href="/admin/assignments"
          className={`sidebar-btn ${isAdminAssignments ? 'active' : ''}`}
          aria-label="コーチ割当"
          onClick={handleNav}
        >
          <span className="material-symbols-outlined" aria-hidden>group</span>
          <span>コーチ割当</span>
        </Link>
      ) : null}
      {showAdminAssignments ? (
        <Link
          href="/admin/ai-usage"
          className={`sidebar-btn ${isAdminAiUsage ? 'active' : ''}`}
          aria-label="AI利用状況"
          onClick={handleNav}
        >
          <span className="material-symbols-outlined" aria-hidden>monitoring</span>
          <span>AI利用</span>
        </Link>
      ) : null}
      {loggedIn ? (
        <Link
          href="/settings"
          className={`sidebar-btn ${isAppSettings ? 'active' : ''}`}
          aria-label="設定"
          onClick={handleNav}
        >
          <span className="material-symbols-outlined" aria-hidden>tune</span>
          <span>設定</span>
        </Link>
      ) : null}
    </aside>
  );
}
