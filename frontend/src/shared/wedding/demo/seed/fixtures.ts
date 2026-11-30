// Demo seed content (data only). Relative times are minutes before the bootstrap ("now");
// mediaCreationTime values are fixed local times on the wedding day (Australia/Brisbane).
// Hashtags and prizes mirror the former backend's seed scripts.

export const ALL_FLAGS = [
  'canDownloadGuestbookPhotos',
  'canDeleteGuestbookMessage',
  'canAddStories',
  'canEditPost',
  'canDeletePost',
  'canAnnouncePrize',
];

const DEMO_AVATAR = 'wedding-event-app/user-pics/demo.png';
const DEMO1_AVATAR = 'wedding-event-app/user-pics/demo1.png';
const DEMO2_AVATAR = 'wedding-event-app/user-pics/demo2.png';

export const seedUsers = [
  { id: 'demo', name: 'Demo', avatarUrl: DEMO_AVATAR, relatedUserIDs: ['demo1', 'demo2'], permissions: ALL_FLAGS },
  { id: 'demo1', name: 'Demo1', avatarUrl: DEMO1_AVATAR, relatedUserIDs: ['demo', 'demo2'], permissions: ALL_FLAGS },
  { id: 'demo2', name: 'Demo2', avatarUrl: DEMO2_AVATAR, relatedUserIDs: ['demo', 'demo1'], permissions: ALL_FLAGS },
];

export const seedHashTags = [
  { key: 'guestarrival', name: 'Guest Arrival 💕' },
  { key: 'preceremony', name: 'Pre-Ceremony 💐' },
  { key: 'bridesmaids', name: 'Bridesmaids 👰' },
  { key: 'groomsmen', name: 'Groomsmen 🤵' },
  { key: 'ceremony', name: 'Ceremony 💍' },
  { key: 'cocktailhour', name: 'Cocktail Hour 🥂' },
  { key: 'reception', name: 'Reception 🌴' },
  { key: 'icecream', name: 'Ice Cream 🍦' },
  { key: 'afterceremony', name: 'After Ceremony ✨' },
  { key: 'weddingcrew', name: 'Wedding Crew 🤝' },
];

export const seedPrizes = [
  {
    id: 'album-cover',
    name: 'Album Cover Award',
    header: 'This one belongs on the cover!',
    description: 'For the photo so good that Demo & Demo1 might actually have to put it on their wedding album cover. ✨',
  },
  {
    id: 'the-awww',
    name: 'The Awww Award',
    header: 'Sweetest moment',
    description: 'For the photo that makes everyone say “Awww…” — a little moment of love, friendship, or pure happiness. 💖',
  },
  {
    id: 'paradise',
    name: 'Paradise Award',
    header: 'Best tropical / Palm Cove photo',
    description: 'For the photo that makes us think: “Yep, this is exactly why we got married in paradise.” 🌴✨',
  },
  {
    id: 'too-hot-to-handle',
    name: 'Too Hot to Handle Award',
    header: 'Best-looking / hottest photo',
    description: 'For a photo that is simply too fabulous, too glamorous, or too hot to scroll past. 🔥',
  },
  {
    id: 'most-likely-to-need-another-drink',
    name: 'Most Likely to Need Another Drink Award',
    header: 'Best party photo',
    description: 'For the photo that perfectly captures the celebration, good friends, and questionable decisions. 🍹😂',
  },
  {
    id: 'we-were-definitely-not-ready',
    name: 'We Were Definitely Not Ready Award',
    header: 'Best unplanned photo',
    description: 'For the most wonderfully chaotic, awkward, or perfectly timed photo. No posing required.',
  },
];

// p8 (the video post) is intentionally absent.
export const seedPhotoPosts = [
  { id: 'p1', asset: 'p1.jpg', uploadedBy: 'demo', hashTags: ['icecream'], mentions: ['demo1'], likeCount: 8, commentCount: 2, uploadedMinutesAgo: 10, mediaCreationTime: '2026-09-06T14:20:00+10:00' },
  { id: 'p2', asset: 'p2.jpg', uploadedBy: 'demo', hashTags: ['ceremony'], mentions: [], likeCount: 14, commentCount: 2, uploadedMinutesAgo: 25, mediaCreationTime: '2026-09-06T10:05:00+10:00' },
  { id: 'p3', asset: 'p3.jpg', uploadedBy: 'demo1', hashTags: ['guestarrival'], mentions: ['demo'], likeCount: 5, commentCount: 0, uploadedMinutesAgo: 40, mediaCreationTime: '2026-09-06T09:20:00+10:00' },
  { id: 'p4', asset: 'p4.jpg', uploadedBy: 'demo', hashTags: ['reception', 'weddingcrew'], mentions: ['demo1', 'demo2'], likeCount: 3, commentCount: 0, uploadedMinutesAgo: 55, mediaCreationTime: '2026-09-06T13:10:00+10:00' },
  { id: 'p5', asset: 'p5.jpg', uploadedBy: 'demo', hashTags: ['preceremony'], mentions: [], likeCount: 2, commentCount: 0, uploadedMinutesAgo: 70, mediaCreationTime: '2026-09-06T08:45:00+10:00' },
  { id: 'p6', asset: 'p6.jpg', uploadedBy: 'demo1', hashTags: ['afterceremony'], mentions: [], likeCount: 11, commentCount: 0, uploadedMinutesAgo: 85, mediaCreationTime: '2026-09-06T14:50:00+10:00' },
  { id: 'p7', asset: 'p7.jpg', uploadedBy: 'demo2', hashTags: ['reception'], mentions: ['demo'], likeCount: 4, commentCount: 0, uploadedMinutesAgo: 100, mediaCreationTime: '2026-09-06T12:30:00+10:00' },
  { id: 'p9', asset: 'p9.jpg', uploadedBy: 'demo', hashTags: ['cocktailhour'], mentions: [], likeCount: 1, commentCount: 0, uploadedMinutesAgo: 130, mediaCreationTime: '2026-09-06T11:40:00+10:00' },
];

// Seeded likes are already counted in seedPhotoPosts.likeCount.
export const seedPhotoLikes = [
  { photoPostId: 'p1', userID: 'demo1', minutesAgo: 8 },
  { photoPostId: 'p2', userID: 'demo1', minutesAgo: 22 },
  { photoPostId: 'p2', userID: 'demo2', minutesAgo: 21 },
  { photoPostId: 'p6', userID: 'demo2', minutesAgo: 70 },
];

export const seedPhotoComments = [
  { id: 'seed-c-p1-1', photoPostId: 'p1', userID: 'demo1', authorName: 'Demo1', text: 'Best ice cream bar ever 🍦', minutesAgo: 9.5 },
  { id: 'seed-c-p1-2', photoPostId: 'p1', userID: 'demo2', authorName: 'Demo2', text: 'Going back for seconds!', minutesAgo: 9 },
  { id: 'seed-c-p2-1', photoPostId: 'p2', userID: 'demo', authorName: 'Demo', text: "Still can't believe this view 💍", minutesAgo: 22 },
  { id: 'seed-c-p2-2', photoPostId: 'p2', userID: 'demo', authorName: 'Demo', text: "Not crying, you're crying", minutesAgo: 20 },
];

// `from` for writer cards is built with buildFromDisplayName at seed time.
export const seedGuestbookMessages = [
  { id: 'seed-gb-1', asset: 'gb1.jpg', fromUserIDs: ['demo'], from: null, text: 'Congratulations Demo & Demo1! Wishing you a lifetime of beach sunsets 🌅', minutesAgo: 5 },
  { id: 'seed-gb-2', asset: 'gb2.jpg', fromUserIDs: [], from: 'Demo & Demo1', text: 'Thank you for celebrating with us! Leave us a message too 💌', minutesAgo: 180 },
  { id: 'seed-gb-3', asset: 'gb3.jpg', fromUserIDs: [], from: 'The Demo Family', text: 'So happy for you both. Welcome to the family!', minutesAgo: 120 },
  { id: 'seed-gb-4', asset: 'gb4.jpg', fromUserIDs: ['demo1', 'demo2'], from: null, text: 'Best wedding ever. See you on the dance floor 💃', minutesAgo: 45 },
];

export const seedStories = [
  { id: 'seed-story-demo', photoPostId: 'p2', person: 'demo', minutesAgo: 24 },
  { id: 'seed-story-vow', photoPostId: 'p2', person: 'vow', minutesAgo: 23 },
  { id: 'seed-story-demo1', photoPostId: 'p1', person: 'demo1', minutesAgo: 9 },
];

export const seedPrizeVoteTallies = [
  { prizeId: 'album-cover', photoPostId: 'p2', voteCount: 5, firstMinutesAgo: 60, lastMinutesAgo: 20 },
  { prizeId: 'album-cover', photoPostId: 'p6', voteCount: 3, firstMinutesAgo: 80, lastMinutesAgo: 30 },
  { prizeId: 'the-awww', photoPostId: 'p1', voteCount: 4, firstMinutesAgo: 9, lastMinutesAgo: 6 },
  { prizeId: 'the-awww', photoPostId: 'p2', voteCount: 2, firstMinutesAgo: 24, lastMinutesAgo: 18 },
  { prizeId: 'paradise', photoPostId: 'p3', voteCount: 2, firstMinutesAgo: 35, lastMinutesAgo: 15 },
];

// Seeded votes are already counted in seedPrizeVoteTallies.voteCount.
export const seedPhotoVotes = [
  { prizeId: 'album-cover', photoPostId: 'p2', userID: 'demo1', minutesAgo: 20 },
  { prizeId: 'the-awww', photoPostId: 'p1', userID: 'demo2', minutesAgo: 6 },
];

// All for recipient "demo"; ids follow the former backend's pushNotification.ts.
export const seedNotifications = [
  { id: 'like_p1_demo1', type: 'like', photoPostId: 'p1', actor: 'demo1', read: false, minutesAgo: 8, commentText: null, prizeId: null, prizeName: null },
  { id: 'comment_seed-c-p1-2', type: 'comment', photoPostId: 'p1', actor: 'demo2', read: false, minutesAgo: 9, commentText: 'Going back for seconds!', prizeId: null, prizeName: null },
  { id: 'mention_p3_demo', type: 'mention', photoPostId: 'p3', actor: 'demo1', read: false, minutesAgo: 40, commentText: null, prizeId: null, prizeName: null },
  { id: 'vote_p2_demo1_album-cover', type: 'vote', photoPostId: 'p2', actor: 'demo1', read: true, minutesAgo: 20, commentText: null, prizeId: 'album-cover', prizeName: 'Album Cover Award' },
] as const;
