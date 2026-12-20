import type { Me } from '@/api/types';

import { myAchievements, ref } from './community';

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const DAY = 86_400_000;

// The signed-in member in the design (screens 01, 06, 25). Sample data only.
export const meFixture: Me = {
  id: 1,
  universityId: '443100000',
  name: 'عبدالله القحطاني',
  gender: 'male',
  email: 'abdullah@student.ksu.edu.sa',
  committee: ref('التقنية'),
  role: 'member',
  bio: 'أطوّر تطبيقات الجوال، وأحب الهاكاثونات.',
  photoUrl: null,
  league: 'silver',
  termHours: 14,
  pendingHours: 2,
  tasksDone: 6,
  achievements: myAchievements,
  recentActivity: [
    // No `text`: the app writes the sentence. No league history on the portal.
    {
      type: 'task_approved',
      at: ago(DAY),
      task: { id: 201, title: 'تصميم بطاقة FTC Talks' },
      hours: 3,
    },
    { type: 'task_joined', at: ago(2 * DAY), task: { id: 101, title: 'توثيق مسارات الواجهة' } },
  ],
};

/** Mock credentials: any email + this password signs in (it's the value shown on screen 01). */
export const MOCK_PASSWORD = 'ftc-portal';
