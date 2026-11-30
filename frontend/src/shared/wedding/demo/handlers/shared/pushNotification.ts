// Ported from the former Cloud Functions backend (utils/pushNotification.ts).
import { get, NotificationRecord, PhotoPostRecord, tx } from '../../db';
import { nowIso } from '../../ids';
import { ResolvedUser } from './socialUsers';

export type NotificationEvent =
  | { kind: 'like'; photoPostId: string; actor: ResolvedUser }
  | { kind: 'comment'; photoPostId: string; commentId: string; commentText: string; actor: ResolvedUser }
  | {
      kind: 'mention';
      photoPostId: string;
      mentionedUserIDs: string[];
      previouslyMentionedUserIDs?: string[];
      actor: ResolvedUser;
    }
  | { kind: 'vote'; photoPostId: string; prizeId: string; prizeName: string; actor: ResolvedUser }
  | { kind: 'prizeWin'; photoPostId: string; prizeId: string; prizeName: string; actor: ResolvedUser };

const COMMENT_TEXT_MAX_LENGTH = 140;

// Never throws - a notification hiccup must not break the request that triggered it.
export async function pushNotification(event: NotificationEvent): Promise<void> {
  try {
    const post = await get<PhotoPostRecord>('photoPosts', event.photoPostId);
    if (!post) {
      console.error(`pushNotification: photoPosts/${event.photoPostId} not found; skipping.`);
      return;
    }
    const postMediaItemId = post.mediaItemId ?? null;

    let recipients: string[];
    if (event.kind === 'mention') {
      const previous = new Set(event.previouslyMentionedUserIDs ?? []);
      recipients = [...new Set(event.mentionedUserIDs)].filter((id) => !previous.has(id));
    } else {
      recipients = post.uploadedByUserID ? [post.uploadedByUserID] : [];
    }

    // Self-action suppression: never notify the actor about their own action.
    recipients = recipients.filter((id) => id && id !== event.actor.id);
    if (recipients.length === 0) {
      return;
    }

    const records: NotificationRecord[] = recipients.map((recipientUserID) => ({
      id:
        event.kind === 'like'
          ? `like_${event.photoPostId}_${event.actor.id}`
          : event.kind === 'comment'
            ? `comment_${event.commentId}`
            : event.kind === 'vote'
              ? `vote_${event.photoPostId}_${event.actor.id}_${event.prizeId}`
              : event.kind === 'prizeWin'
                ? `prizeWin_${event.photoPostId}_${event.prizeId}`
                : `mention_${event.photoPostId}_${recipientUserID}`,
      recipientUserID,
      type: event.kind,
      photoPostId: event.photoPostId,
      postMediaItemId,
      actorUserID: event.actor.id,
      actorName: event.actor.name,
      actorAvatarUrl: event.actor.avatarUrl,
      commentText: event.kind === 'comment' ? event.commentText.slice(0, COMMENT_TEXT_MAX_LENGTH) : null,
      prizeId: event.kind === 'vote' || event.kind === 'prizeWin' ? event.prizeId : null,
      prizeName: event.kind === 'vote' || event.kind === 'prizeWin' ? event.prizeName : null,
      read: false,
      createdAt: nowIso(),
    }));

    await tx(['notifications'], 'readwrite', async (t) => {
      for (const record of records) {
        await t.put('notifications', record);
      }
    });
  } catch (error) {
    console.error('pushNotification failed:', error);
  }
}
