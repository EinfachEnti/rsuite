export interface Email {
  id: string;
  sender: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  date: string;
  isRead: boolean;
  category: 'primary' | 'promotions' | 'social' | 'updates';
  hasBadge?: boolean;
  badgeType?: 'new' | 'update' | 'promotion' | 'social';
  content?: string;
  isStarred?: boolean;
  isTrash?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  photoUrl: string;
}
