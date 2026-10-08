'use client';

import { useState } from 'react';

interface UserAvatarProps {
  avatarUrl: string;
  displayName: string;
  size?: 'sm' | 'md';
}

const SIZE_CLASS = {
  sm: 'size-8 text-sm',
  md: 'size-16 text-xl',
} as const;

export default function UserAvatar({ avatarUrl, displayName, size = 'md' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = displayName.charAt(0) || '?';

  if (!avatarUrl || failed) {
    return (
      <div className={`flex items-center justify-center rounded-full bg-muted text-muted-foreground ${SIZE_CLASS[size]}`}>
        {initial}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={displayName}
      referrerPolicy="no-referrer"
      className={`rounded-full object-cover ${SIZE_CLASS[size]}`}
      onError={() => setFailed(true)}
    />
  );
}
