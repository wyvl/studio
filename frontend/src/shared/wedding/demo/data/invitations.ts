// In-code invitation table for the demo (data only), mirroring the former backend's usersData.ts.
// Message strings are copied from fixedUsersMessage there.
import type { GuestPayload } from '../../../../wedding-invitation/utils/invitation';

export const demoInvitations: GuestPayload[] = [
  {
    invite: 'demo',
    messageTopFirst: 'We’re getting married in paradise! Tiny beach chapel 💍 → palm-tree reception 🍹💃🕺',
    messageTopSecond: 'We would love you to come and celebrate with us:',
    messageMiddle: 'Love, laughter, and maybe a little beachside magic 🌊✨',
    messageEnding: 'Can’t wait to celebrate together!',
    guests: [
      { name: 'Demo', id: 'demo', type: 'adult' },
      { name: 'Demo1', id: 'demo1', type: 'adult' },
      { name: 'Demo2', id: 'demo2', type: 'adult' },
    ],
  },
];
