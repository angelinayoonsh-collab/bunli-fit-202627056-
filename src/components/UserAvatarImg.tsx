import React, { useEffect, useState } from 'react';
import { getUserAvatar, getUserAvatarFallback } from '../utils/userAvatars';

interface UserAvatarImgProps {
  nickname: string;
  src?: string | null;
  alt?: string;
  className?: string;
  draggable?: boolean;
}

export const UserAvatarImg: React.FC<UserAvatarImgProps> = ({
  nickname,
  src,
  alt,
  className = '',
  draggable = false,
}) => {
  const resolvedPrimary = src || getUserAvatar(nickname);
  const [imgSrc, setImgSrc] = useState(resolvedPrimary);
  const [didFallback, setDidFallback] = useState(false);

  useEffect(() => {
    setImgSrc(src || getUserAvatar(nickname));
    setDidFallback(false);
  }, [nickname, src]);

  return (
    <img
      src={imgSrc}
      alt={alt || nickname}
      referrerPolicy="no-referrer"
      draggable={draggable}
      onError={() => {
        if (!didFallback) {
          setDidFallback(true);
          setImgSrc(getUserAvatarFallback(nickname));
        }
      }}
      className={className}
    />
  );
};
