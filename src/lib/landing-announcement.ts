import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';

export function landingAnnouncementRef() {
  return doc(db, 'systemSettings', 'landingAnnouncement');
}

export function watchLandingAnnouncement(onChange: (enabled: boolean) => void, onError: () => void) {
  return onSnapshot(landingAnnouncementRef(), { includeMetadataChanges: true }, snapshot => {
    if (!snapshot.metadata.fromCache) onChange(snapshot.data()?.enabled !== false);
  }, onError);
}
