'use client';

import { useEffect, useState } from 'react';
import { readReactions, subscribeReactions, type ReactionMap } from '@/lib/reactions';

/** localStorage 의 반응 기록을 읽고, 바뀌면(다른 탭 포함) 다시 읽습니다. */
export function useReactionMap(): ReactionMap {
  const [map, setMap] = useState<ReactionMap>({});
  useEffect(() => {
    const sync = () => setMap(readReactions());
    sync();
    return subscribeReactions(sync);
  }, []);
  return map;
}
